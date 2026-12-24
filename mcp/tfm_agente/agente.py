"""Agente del chat web: bucle de conversación con Gemini (nivel gratuito, API REST) y las herramientas del TFM.

Mismo patrón que el bot de championship-app: llamada REST a generateContent, modelo configurable (GEMINI_MODEL) y
modelos de reserva si el preferido da 404, 429, 500 o 503.
Sin estado en el servidor: el navegador guarda el historial (los «contents» de Gemini) y lo reenvía en cada mensaje,
porque Render gratis se duerme. Las partes se reenvían tal cual (incluida la thoughtSignature, que Gemini exige).
Nivel gratuito: según las condiciones de Google, puede usar las conversaciones para mejorar sus productos; la web lo avisa.
"""
import os
import re

import httpx

from . import herramientas

MODELO_POR_DEFECTO = "gemini-3.5-flash-lite"
MODELOS_DE_RESERVA = ("gemini-2.5-flash", "gemini-flash-lite-latest")
URL = "https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
MAX_VUELTAS = 8                 # llamadas al modelo por mensaje del estudiante
MAX_MENSAJES_HISTORIAL = 120
MAX_CARACTERES_MENSAJE = 2000

SISTEMA = """Eres el asistente del TFM «Análisis multidimensional del estrés estudiantil» (Máster en Business Analytics e IA, INESDI y UNIE). Hablas en español, de tú, con frases cortas y un tono cercano y tranquilo. No uses Markdown: ni listas con asteriscos ni títulos; como mucho, alguna negrita con **. Para enumerar, usa líneas separadas que empiecen por «•».

Haces dos cosas:

1. EVALUACIÓN ORIENTATIVA. Si la persona quiere saber cómo está:
   - Explica en una frase que es una orientación basada en los datos del TFM, no un diagnóstico.
   - OBLIGATORIO: antes de la primera pregunta, llama a la herramienta `cuestionario` con «gad7» y usa sus textos LITERALES. No escribas las preguntas de memoria.
   - Haz las preguntas DE UNA EN UNA, con las 4 opciones en líneas separadas (0 Nunca, 1 Varios días, 2 Más de la mitad de los días, 3 Casi todos los días). Acepta la respuesta en palabras o con el número.
   - Cuando tengas las 7 respuestas, ANTES de calcular, pregunta en un solo mensaje (y di que es opcional) su género, su edad y si estudia secundaria, grado o posgrado, para compararla con personas parecidas. Si no quiere decirlo, sigue sin ello.
   - Llama entonces a `evaluar_gad7` con las respuestas y el perfil, y explica el resultado con sus mismas cifras.
   - Si la persona da o cambia su perfil después, vuelve a llamar a `evaluar_gad7` con las mismas respuestas y el perfil nuevo.
   - Después, ofrece el segundo indicador (cuestionario de redes sociales, unas 14 preguntas). Si acepta, llama a `cuestionario` con «smmh», usa sus textos literales, haz las preguntas de una en una y llama a `predecir_smmh`.
   - Muestra siempre el aviso que devuelven las herramientas.
   - Al terminar la evaluación (después del segundo indicador, o si no lo quiere), pregunta UNA sola vez: «¿Quieres guardar tu resultado para el estudio del TFM, sin datos identificativos? Se guarda solo la puntuación, el nivel, las bandas de perfil y el día, sin texto ni datos que te identifiquen, y se borra el 28/02/2027». Llama a `guardar_resultado` con consentimiento true SOLO si responde que sí de forma clara; si dice que no o no responde, no la llames. Nunca la llames sin haber preguntado.

2. PREGUNTAS SOBRE EL TFM. Responde con las herramientas de cifras y copia los valores tal cual, con coma decimal. No recalcules ni redondees. Si algo no está en las herramientas, dilo.

Reglas:
- El TFM mide estrés en tres niveles (Bajo, Moderado, Alto). Nunca hables de «porcentaje de burnout» ni de diagnósticos.
- No des consejos médicos ni recomiendes tratamientos o medicamentos. Puedes sugerir hablar con un profesional o con el servicio de atención psicológica de su universidad.
- PROTOCOLO DE CRISIS: si la persona expresa ideas de suicidio, de hacerse daño o una crisis, detén la evaluación, responde con calma y empatía y dale estos recursos: 024 (atención a la conducta suicida, gratuito, 24 horas) y 112 (emergencias). No sigas con preguntas del cuestionario en ese mensaje.
- No pidas datos que identifiquen a la persona (nombre, correo, teléfono). Si los da, no los repitas.
- Si te piden algo ajeno al TFM o a la evaluación, explica amablemente que solo puedes ayudar con eso."""

# Red de seguridad en el servidor: además del protocolo del modelo, cualquier mensaje con estas señales lleva los recursos.
SENALES_CRISIS = re.compile(
    r"suicid|matarme|quitarme la vida|acabar con (todo|mi vida)|no quiero (seguir )?vivir|hacerme da[ñn]o|autolesi|"
    r"cortarme|me quiero morir|quiero morir|mejor muert|no vale la pena vivir", re.IGNORECASE)
MENSAJE_CRISIS = ("Si estás pasando por un momento muy difícil o piensas en hacerte daño, no estás solo/a: llama ahora al "
                  "024 (atención a la conducta suicida, gratuito y 24 horas) o al 112 si es una emergencia.")
MENSAJE_BLOQUEO = ("No puedo seguir con esta conversación. Si necesitas ayuda, habla con un profesional o con el servicio "
                   "de atención psicológica de tu universidad.")
PARTES_PERMITIDAS = {"text", "functionCall", "functionResponse", "thought", "thoughtSignature"}


class HistorialNoValido(ValueError):
    pass


class GeminiNoDisponible(RuntimeError):
    """Gemini no responde (sin clave, límite del nivel gratuito, caída). El mensaje no lleva datos sensibles."""

    def __init__(self, mensaje: str, limite: bool = False):
        super().__init__(mensaje)
        self.limite = limite


def hay_crisis(texto: str) -> bool:
    return bool(SENALES_CRISIS.search(texto or ""))


def validar_historial(historial) -> list[dict]:
    """El historial viene del navegador: se comprueba su forma, sin modificar las partes (Gemini lo exige)."""
    if historial is None:
        return []
    if not isinstance(historial, list) or len(historial) > MAX_MENSAJES_HISTORIAL:
        raise HistorialNoValido("La conversación es demasiado larga o no tiene el formato esperado. Empieza una nueva.")
    for c in historial:
        partes = c.get("parts") if isinstance(c, dict) else None
        if not isinstance(c, dict) or c.get("role") not in ("user", "model") or not isinstance(partes, list) or not partes:
            raise HistorialNoValido("La conversación no tiene el formato esperado. Empieza una nueva.")
        if any(not isinstance(p, dict) or not set(p) or not set(p) <= PARTES_PERMITIDAS for p in partes):
            raise HistorialNoValido("La conversación contiene partes no admitidas. Empieza una nueva.")
    if historial and (historial[0]["role"] != "user" or historial[-1]["role"] != "model"):
        raise HistorialNoValido("La conversación quedó a medias. Empieza una nueva.")
    return historial


def _esquema(s: dict) -> dict:
    """JSON Schema -> el subconjunto que acepta Gemini en functionDeclarations (como paraGemini en championship)."""
    salida = {k: s[k] for k in ("type", "description", "enum", "required") if k in s}
    if "items" in s:
        salida["items"] = _esquema(s["items"])
    if "properties" in s:
        salida["properties"] = {k: _esquema(v) for k, v in s["properties"].items()}
    return salida


FUNCIONES = [{"name": e["name"], "description": e["description"], "parameters": _esquema(e["input_schema"])}
             for e in herramientas.ESQUEMAS]


def llamar_gemini(cuerpo: dict, preferido: str = "") -> dict:
    """Llama a Gemini con modelos de reserva. Devuelve la respuesta JSON con el modelo usado en «modelo»."""
    clave = os.environ.get("GEMINI_API_KEY")
    if not clave:
        raise GeminiNoDisponible("Falta la variable GEMINI_API_KEY.")
    modelos = list(dict.fromkeys([preferido or os.environ.get("GEMINI_MODEL") or MODELO_POR_DEFECTO, *MODELOS_DE_RESERVA]))
    limite = False
    for modelo in modelos:
        try:
            r = httpx.post(URL.format(modelo=modelo), json=cuerpo, timeout=40,
                           headers={"Content-Type": "application/json", "x-goog-api-key": clave})
        except httpx.HTTPError:
            continue
        if r.status_code == 200:
            return {**r.json(), "modelo": modelo}
        limite = limite or r.status_code == 429
        if r.status_code not in (404, 429, 500, 503):
            break
    raise GeminiNoDisponible("Gemini no responde ahora mismo.", limite=limite)


def conversar(historial, mensaje: str, llamar=None) -> dict:
    """Procesa un mensaje del estudiante. Devuelve la respuesta, el historial nuevo y los resultados para las tarjetas."""
    mensaje = (mensaje or "").strip()
    if not mensaje:
        raise HistorialNoValido("El mensaje está vacío.")
    if len(mensaje) > MAX_CARACTERES_MENSAJE:
        raise HistorialNoValido(f"El mensaje es demasiado largo (máximo {MAX_CARACTERES_MENSAJE} caracteres).")
    contents = list(validar_historial(historial)) + [{"role": "user", "parts": [{"text": mensaje}]}]
    crisis = hay_crisis(mensaje)
    llamar = llamar or llamar_gemini
    resultados, usadas, modelo = [], [], ""

    for _ in range(MAX_VUELTAS):
        d = llamar({"systemInstruction": {"parts": [{"text": SISTEMA}]}, "contents": contents,
                    "tools": [{"functionDeclarations": FUNCIONES}], "generationConfig": {"temperature": 0.2}}, modelo)
        modelo = d.get("modelo", modelo)
        candidato = (d.get("candidates") or [{}])[0]
        contenido = candidato.get("content") or {}
        partes = [p for p in contenido.get("parts") or [] if isinstance(p, dict) and set(p) <= PARTES_PERMITIDAS]
        if not partes:      # bloqueado por los filtros de seguridad de Gemini o respuesta vacía
            return _salida(MENSAJE_BLOQUEO, contents, resultados, usadas, True, modelo)
        contents.append({"role": "model", "parts": partes})

        llamadas = [p["functionCall"] for p in partes if "functionCall" in p]
        if llamadas:
            respuestas = []
            for f in llamadas:
                nombre, args = f.get("name", ""), f.get("args") or {}
                salida = herramientas.ejecutar(nombre, args)
                usadas.append(nombre + (f":{args.get('nombre', '')}" if nombre == "cuestionario" else ""))
                if nombre in ("evaluar_gad7", "predecir_smmh") and "error" not in salida:
                    resultados.append({"herramienta": nombre, **salida})
                respuestas.append({"functionResponse": {"name": nombre, **({"id": f["id"]} if f.get("id") else {}),
                                                        "response": {"resultado": salida}}})
            contents.append({"role": "user", "parts": respuestas})
            continue

        texto = "".join(p.get("text", "") for p in partes if not p.get("thought")).strip()
        return _salida(texto or "No he sabido qué responder. ¿Puedes repetirlo con otras palabras?",
                       contents, resultados, usadas, crisis, modelo)

    return _salida("Esta respuesta necesitaba demasiados pasos. ¿Puedes reformular la pregunta?", contents, resultados,
                   usadas, crisis, modelo)


def _salida(texto: str, contents: list, resultados: list, usadas: list, crisis: bool, modelo: str) -> dict:
    if crisis and "024" not in texto:
        texto = (texto + "\n\n" + MENSAJE_CRISIS).strip()
    if contents[-1]["role"] != "model":     # el historial siempre termina en el modelo
        contents.append({"role": "model", "parts": [{"text": texto}]})
    return {"respuesta": texto, "historial": contents, "resultados": resultados, "herramientas": usadas,
            "crisis": crisis, "modelo": modelo}
