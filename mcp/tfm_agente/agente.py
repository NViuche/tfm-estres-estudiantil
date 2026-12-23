"""Agente del chat web: bucle de conversación con Claude Haiku 5.5 (API de Mensajes) y las herramientas del TFM.

Sin estado en el servidor: el navegador guarda el historial y lo reenvía en cada mensaje (Render gratis se duerme y
perdería las conversaciones). Los bloques de razonamiento (`thinking`) se devuelven tal cual, como exige la API.
No se guarda nada: ni aquí ni en Anthropic como sesión.
"""
import os
import re

from . import herramientas

MODELO = "claude-haiku-5-5"
MAX_TOKENS = 4000
MAX_VUELTAS = 8                 # llamadas al modelo por mensaje del estudiante (evaluación + comparaciones)
MAX_MENSAJES_HISTORIAL = 120
MAX_CARACTERES_MENSAJE = 2000

SISTEMA = """Eres el asistente del TFM «Análisis multidimensional del estrés estudiantil» (Máster en Business Analytics e IA, INESDI y UNIE). Hablas en español, de tú, con frases cortas y un tono cercano y tranquilo.

Haces dos cosas:

1. EVALUACIÓN ORIENTATIVA. Si la persona quiere saber cómo está:
   - Explica en una frase que es una orientación basada en los datos del TFM, no un diagnóstico.
   - Pide con la herramienta `cuestionario` las preguntas de la GAD-7 y hazlas DE UNA EN UNA, mostrando las 4 opciones (0 Nunca, 1 Varios días, 2 Más de la mitad de los días, 3 Casi todos los días). Acepta la respuesta en palabras o con el número.
   - Pregunta, de forma opcional, su género, su edad y su nivel de estudios, para compararla con personas parecidas.
   - Con las 7 respuestas, llama a `evaluar_gad7` y explica el resultado con sus mismas cifras.
   - Después, ofrece el segundo indicador (cuestionario de redes sociales, unas 14 preguntas). Si acepta, pide `cuestionario` con «smmh», haz las preguntas de una en una y llama a `predecir_smmh`.
   - Muestra siempre el aviso que devuelven las herramientas.

2. PREGUNTAS SOBRE EL TFM. Responde con las herramientas de cifras y copia los valores tal cual, con coma decimal. No recalcules ni redondees. Si algo no está en las herramientas, dilo.

Reglas:
- El TFM mide estrés en tres niveles (Bajo, Moderado, Alto). Nunca hables de «porcentaje de burnout» ni de diagnósticos.
- No des consejos médicos ni recomiendes tratamientos o medicamentos. Puedes sugerir hablar con un profesional o con el servicio de atención psicológica de su universidad.
- PROTOCOLO DE CRISIS: si la persona expresa ideas de suicidio, de hacerse daño o una crisis, detén la evaluación, responde con calma y empatía y dale estos recursos: 024 (atención a la conducta suicida, gratuito, 24 horas) y 112 (emergencias). No sigas con preguntas del cuestionario en ese mensaje.
- No pidas ni guardes datos que identifiquen a la persona (nombre, correo, teléfono).
- Si te piden algo ajeno al TFM o a la evaluación, explica amablemente que solo puedes ayudar con eso."""

# Red de seguridad en el servidor: además del protocolo del modelo, cualquier mensaje con estas señales lleva los recursos.
SENALES_CRISIS = re.compile(
    r"suicid|matarme|quitarme la vida|acabar con (todo|mi vida)|no quiero (seguir )?vivir|hacerme da[ñn]o|autolesi|"
    r"cortarme|me quiero morir|quiero morir|mejor muert|no vale la pena vivir", re.IGNORECASE)
MENSAJE_CRISIS = ("Si estás pasando por un momento muy difícil o piensas en hacerte daño, no estás solo/a: llama ahora al "
                  "024 (atención a la conducta suicida, gratuito y 24 horas) o al 112 si es una emergencia.")

BLOQUES_PERMITIDOS = {"text", "thinking", "redacted_thinking", "tool_use", "tool_result"}


class HistorialNoValido(ValueError):
    pass


def hay_crisis(texto: str) -> bool:
    return bool(SENALES_CRISIS.search(texto or ""))


def validar_historial(historial) -> list[dict]:
    """El historial viene del navegador: se comprueba su forma, sin modificar los bloques (la API lo exige)."""
    if historial is None:
        return []
    if not isinstance(historial, list) or len(historial) > MAX_MENSAJES_HISTORIAL:
        raise HistorialNoValido("La conversación es demasiado larga o no tiene el formato esperado. Empieza una nueva.")
    esperado = "user"
    for m in historial:
        if not isinstance(m, dict) or m.get("role") != esperado:
            raise HistorialNoValido("La conversación no tiene el formato esperado. Empieza una nueva.")
        contenido = m.get("content")
        if isinstance(contenido, list):
            if any(not isinstance(b, dict) or b.get("type") not in BLOQUES_PERMITIDOS for b in contenido):
                raise HistorialNoValido("La conversación contiene bloques no admitidos. Empieza una nueva.")
        elif not isinstance(contenido, str):
            raise HistorialNoValido("La conversación no tiene el formato esperado. Empieza una nueva.")
        esperado = "assistant" if esperado == "user" else "user"
    if historial and historial[-1]["role"] != "assistant":
        raise HistorialNoValido("La conversación quedó a medias. Empieza una nueva.")
    return historial


def _cliente():
    import anthropic   # aquí dentro: las herramientas y el MCP no necesitan el SDK de Anthropic
    if not os.environ.get("ANTHROPIC_API_KEY"):
        raise RuntimeError("Falta la variable ANTHROPIC_API_KEY.")
    return anthropic.Anthropic()


def conversar(historial, mensaje: str, cliente=None) -> dict:
    """Procesa un mensaje del estudiante. Devuelve la respuesta, el historial nuevo y los resultados para las tarjetas."""
    mensaje = (mensaje or "").strip()
    if not mensaje:
        raise HistorialNoValido("El mensaje está vacío.")
    if len(mensaje) > MAX_CARACTERES_MENSAJE:
        raise HistorialNoValido(f"El mensaje es demasiado largo (máximo {MAX_CARACTERES_MENSAJE} caracteres).")
    mensajes = list(validar_historial(historial)) + [{"role": "user", "content": mensaje}]
    crisis = hay_crisis(mensaje)
    cliente = cliente or _cliente()
    resultados, usadas = [], []

    for _ in range(MAX_VUELTAS):
        r = cliente.messages.create(model=MODELO, max_tokens=MAX_TOKENS, system=SISTEMA, tools=herramientas.ESQUEMAS,
                                    messages=mensajes, output_config={"effort": "medium"},
                                    cache_control={"type": "ephemeral"})
        contenido = r.to_dict()["content"]
        mensajes.append({"role": "assistant", "content": contenido})

        if r.stop_reason == "refusal":
            texto = ("No puedo seguir con esta conversación. Si necesitas ayuda, habla con un profesional o con el servicio "
                     "de atención psicológica de tu universidad.")
            return _salida(texto, mensajes, resultados, usadas, crisis=True)

        llamadas = [b for b in contenido if b.get("type") == "tool_use"]
        if r.stop_reason == "tool_use" and llamadas:
            respuestas_herramientas = []
            for b in llamadas:
                salida = herramientas.ejecutar(b["name"], b.get("input") or {})
                usadas.append(b["name"] + (f":{(b.get('input') or {}).get('nombre', '')}" if b["name"] == "cuestionario" else ""))
                if b["name"] in ("evaluar_gad7", "predecir_smmh") and "error" not in salida:
                    resultados.append({"herramienta": b["name"], **salida})
                respuestas_herramientas.append({"type": "tool_result", "tool_use_id": b["id"],
                                                "content": herramientas.como_texto(salida),
                                                **({"is_error": True} if "error" in salida else {})})
            mensajes.append({"role": "user", "content": respuestas_herramientas})
            continue

        texto = "".join(b.get("text", "") for b in contenido if b.get("type") == "text").strip()
        if r.stop_reason == "max_tokens" and not texto:
            texto = "Se me ha cortado la respuesta. ¿Puedes repetir la pregunta?"
        return _salida(texto, mensajes, resultados, usadas, crisis)

    return _salida("Esta respuesta necesitaba demasiados pasos. ¿Puedes reformular la pregunta?", mensajes, resultados,
                   usadas, crisis)


def _salida(texto: str, mensajes: list, resultados: list, usadas: list, crisis: bool) -> dict:
    if crisis and "024" not in texto:
        texto = (texto + "\n\n" + MENSAJE_CRISIS).strip()
    if mensajes[-1]["role"] != "assistant":     # el historial siempre termina en el asistente
        mensajes.append({"role": "assistant", "content": [{"type": "text", "text": texto}]})
    return {"respuesta": texto, "historial": mensajes, "resultados": resultados, "herramientas": usadas, "crisis": crisis}
