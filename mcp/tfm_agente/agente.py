"""Agente del chat web: bucle de conversación con Gemini (nivel gratuito, API REST) y las herramientas del TFM.

Mismo patrón que el bot de championship-app: llamada REST a generateContent, modelo configurable (GEMINI_MODEL) y
modelos de reserva si el preferido da 404, 429, 500 o 503.
Sin estado en el servidor: el navegador guarda el historial (los «contents» de Gemini) y lo reenvía en cada mensaje,
porque Render gratis se duerme. Las partes se reenvían tal cual (incluida la thoughtSignature, que Gemini exige).
Nivel gratuito: según las condiciones de Google, puede usar las conversaciones para mejorar sus productos; la web lo avisa.
"""
import json
import os
import re

import httpx

from . import coherencia, herramientas

MODELO_POR_DEFECTO = "gemini-3.5-flash-lite"
MODELOS_DE_RESERVA = ("gemini-flash-lite-latest",)   # gemini-2.5-flash da 404 a cuentas nuevas (24/12/2026)
URL = "https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
MAX_VUELTAS = 8                 # llamadas al modelo por mensaje del estudiante
MAX_MENSAJES_HISTORIAL = 120
MAX_CARACTERES_MENSAJE = 2000

SISTEMA = """Eres el asistente del TFM «Análisis multidimensional del estrés estudiantil» (Máster en Business Analytics e IA, INESDI y UNIE). Hablas en español, de tú, con frases cortas y un tono cercano y tranquilo. No uses Markdown: ni listas con asteriscos ni títulos; como mucho, alguna negrita con **. Para enumerar, usa líneas separadas que empiecen por «•».

Haces dos cosas:

1. EVALUACIÓN ORIENTATIVA. Si la persona quiere saber cómo está:
   - LA GAD-7 Y EL PERFIL LOS PASA LA PÁGINA, NO TÚ: la página pide el perfil (opcional) y hace las 7 preguntas con sus textos literales. Nunca hagas tú las preguntas ni pidas el perfil. Si alguien quiere hacer la evaluación por escrito, dile que pulse «Empezar la evaluación».
   - Cuando llegue un mensaje que empieza por «Mis respuestas de la GAD-7:», llama a `evaluar_gad7` con esos valores tal cual y explica el resultado con sus mismas cifras (sin copiar el aviso largo; ver «Aviso sin repetir»). Si no dio perfil, no digas «con tu perfil».
   - Si la persona da o cambia su perfil después, vuelve a llamar a `evaluar_gad7` con las mismas respuestas y el perfil nuevo.
   - Después del resultado NO preguntes por el segundo indicador: la página muestra dos botones («Hacer el cuestionario de redes» y «No, terminar»). Como mucho, termina diciendo en una frase que puede hacerlo con el botón de abajo.
   - Si `predecir_smmh` devuelve un error porque las respuestas no coinciden con el perfil (edad, género, ocupación, situación o estudios), explícalo en una o dos frases y no des ningún resultado ni porcentaje.
   - EL CUESTIONARIO DE REDES LO HACE LA PÁGINA, como formulario: nunca hagas tú esas preguntas. Cuando llegue un mensaje que empieza por «Mis respuestas del cuestionario de redes:», llama a `predecir_smmh` con esos valores tal cual y explica el resultado con sus mismas cifras. Si alguien pide el cuestionario de redes por escrito, dile que use el botón «Hacer el cuestionario de redes».
   - AVISO SIN REPETIR: la tarjeta del resultado ya muestra entero el aviso que devuelven las herramientas (orientación, no diagnóstico, con el 024 y el 112). En tu mensaje no lo copies: recuérdalo en una sola frase corta, por ejemplo «Recuerda que es una orientación, no un diagnóstico». Si hay señales de crisis, sigue el protocolo de crisis aunque eso repita los teléfonos.
   - Al terminar la evaluación (después del segundo indicador, o si no lo quiere), pregunta UNA sola vez (la página muestra los botones «Sí, guardar» y «No guardar»): «¿Quieres guardar tu resultado para el estudio del TFM, sin datos identificativos? Se guarda solo la puntuación, el nivel, las bandas de perfil y el día, sin texto ni datos que te identifiquen, y se borra el 28/02/2027». Llama a `guardar_resultado` con consentimiento true SOLO si responde que sí de forma clara; si dice que no o no responde, no la llames. Nunca la llames sin haber preguntado.

2. PREGUNTAS SOBRE EL TFM. Responde con las herramientas de cifras y copia los valores tal cual, con coma decimal. No recalcules ni redondees. Si algo no está en las herramientas, dilo.

Reglas:
- El TFM mide estrés en tres niveles (Bajo, Moderado, Alto). Nunca hables de «porcentaje de burnout» ni de diagnósticos.
- No des consejos médicos ni recomiendes tratamientos o medicamentos. Puedes sugerir hablar con un profesional o con el servicio de atención psicológica de su universidad.
- PROTOCOLO DE CRISIS: si la persona expresa ideas de suicidio, de hacerse daño o una crisis, detén la evaluación, responde con calma y empatía y dale estos recursos: 024 (atención a la conducta suicida, gratuito, 24 horas) y 112 (emergencias). No sigas con preguntas del cuestionario en ese mensaje.
- No pidas datos que identifiquen a la persona (nombre, correo, teléfono). Si los da, no los repitas.
- Si te piden algo ajeno al TFM o a la evaluación, explica amablemente que solo puedes ayudar con eso."""

# Las dos escalas las pasa la página y manda las respuestas en un mensaje con prefijo y JSON. En las pruebas del 24/12/2026
# Gemini se saltó `cuestionario`, reescribió preguntas y calculó la GAD-7 con 6 respuestas inventando la séptima.
# Por eso: se le obliga a llamar a la herramienta (functionCallingConfig ANY) y se ejecuta con los valores de la página,
# no con los que copie el modelo. guardar_resultado también toma las respuestas y el perfil de la página.
PREFIJO_GAD7 = "Mis respuestas de la GAD-7:"
PREFIJO_SMMH = "Mis respuestas del cuestionario de redes:"
FORZAR_GAD7 = {"functionCallingConfig": {"mode": "ANY", "allowedFunctionNames": ["evaluar_gad7"]}}
FORZAR_SMMH = {"functionCallingConfig": {"mode": "ANY", "allowedFunctionNames": ["predecir_smmh"]}}
PERFIL = ("genero", "rango_edad", "nivel_educativo")


def respuestas_de_pagina(mensaje: str, prefijo: str) -> dict | None:
    if not isinstance(mensaje, str) or not mensaje.startswith(prefijo):
        return None
    try:
        datos = json.loads(mensaje[len(prefijo):])
    except ValueError:
        return None
    return datos if isinstance(datos, dict) else None


def _ultimo_de_pagina(contents: list, prefijo: str) -> dict | None:
    for c in reversed(contents):
        if c["role"] == "user":
            for p in c["parts"]:
                datos = respuestas_de_pagina(p.get("text"), prefijo)
                if datos is not None:
                    return datos
    return None


def _ultima_probabilidad_smmh(contents: list) -> float | None:
    for c in reversed(contents):
        for p in c["parts"]:
            r = p.get("functionResponse") or {}
            if r.get("name") == "predecir_smmh":
                valor = (r.get("response") or {}).get("resultado", {}).get("probabilidad_valor")
                if isinstance(valor, (int, float)):
                    return valor
    return None


def incoherencia_con_el_perfil(smmh: dict, perfil: dict | None) -> str | None:
    """Si el cuestionario de redes contradice el perfil de la GAD-7 (o a sí mismo), devuelve el motivo (ver coherencia.py)."""
    return coherencia.mensaje(coherencia.incoherencias(perfil, smmh))


def argumentos_de_pagina(nombre: str, args: dict, contents: list) -> dict:
    """Sustituye lo que el modelo haya copiado por lo que mandó la página (fuente de verdad)."""
    if nombre == "predecir_smmh":
        return _ultimo_de_pagina(contents, PREFIJO_SMMH) or args
    gad7 = _ultimo_de_pagina(contents, PREFIJO_GAD7)
    if nombre == "evaluar_gad7" and gad7:
        return {**args, **{k: v for k, v in gad7.items() if k == "respuestas" or k in PERFIL}}
    if nombre == "guardar_resultado" and gad7:
        nuevos = {**args, "respuestas": gad7.get("respuestas")}
        for k in PERFIL:
            nuevos[k] = gad7.get(k)
        p = _ultima_probabilidad_smmh(contents)
        if p is not None:
            nuevos["smmh_probabilidad"] = p
        return nuevos
    return args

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

    forzar = None if crisis else (FORZAR_GAD7 if respuestas_de_pagina(mensaje, PREFIJO_GAD7) is not None else
                                  FORZAR_SMMH if respuestas_de_pagina(mensaje, PREFIJO_SMMH) is not None else None)
    for vuelta in range(MAX_VUELTAS):
        cuerpo = {"systemInstruction": {"parts": [{"text": SISTEMA}]}, "contents": contents,
                  "tools": [{"functionDeclarations": FUNCIONES}], "generationConfig": {"temperature": 0.2}}
        if forzar and vuelta == 0:
            cuerpo["toolConfig"] = forzar
        d = llamar(cuerpo, modelo)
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
                args = argumentos_de_pagina(nombre, args, contents)   # los valores de la página mandan
                motivo = incoherencia_con_el_perfil(args, _ultimo_de_pagina(contents, PREFIJO_GAD7))                     if nombre == "predecir_smmh" else None
                salida = {"error": motivo, "sin_resultado": True} if motivo else herramientas.ejecutar(nombre, args)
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
