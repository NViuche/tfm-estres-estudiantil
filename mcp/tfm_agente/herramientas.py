"""Herramientas del agente del chat web (Gemini, function calling).

Son las funciones que expone el MCP (más guardar_resultado, que solo tiene el chat web), descritas aquí como esquemas JSON (agente.py las adapta al formato de Gemini).
Ejecutar una herramienta nunca lanza excepciones hacia el agente: los errores vuelven como {"error": ...}.
"""
import json

from . import cifras, evaluacion, guardado
from .cifras import FiltroNoValido
from .db import SupabaseNoDisponible

_TEXTO = {"type": "string"}
_OPC = lambda d: {"type": "string", "description": d}  # noqa: E731
_1A5 = {"type": "integer", "minimum": 1, "maximum": 5}

ESQUEMAS = [
    {"name": "kpis", "description": "Los 6 KPIs oficiales del TFM con su valor redondeado y su definición.",
     "input_schema": {"type": "object", "properties": {}}},
    {"name": "cifra_oficial", "description": "Cifras oficiales del proyecto (cifras.md) con su explicación, por tema o palabra clave.",
     "input_schema": {"type": "object", "properties": {"tema": _OPC("Ámbito o palabra clave: Datos, Calidad, Modelos, KPIs, Power BI, 7.446…")}}},
    {"name": "prevalencia_estres",
     "description": "Porcentaje de estrés Bajo, Moderado y Alto en los registros del TFM, con filtros opcionales.",
     "input_schema": {"type": "object", "properties": {
         "bloque": _OPC("Factores internos, Hábitos digitales, Percepción emocional o Validación psicológica"),
         "genero": _OPC("Femenino, Masculino, Otro o No reportado"),
         "rango_edad": _OPC("<18, 18-25, 26-35, 36-50, >50 o No reportado"),
         "nivel_educativo": _OPC("Secundaria o menos, Grado universitario, Posgrado o No reportado"),
         "dataset": _OPC("Una sola fuente, por nombre aproximado"),
         "incluir_sinteticos": {"type": "boolean", "description": "Añadir los 3 datasets sintéticos (por defecto no)"}}}},
    {"name": "metricas_modelos", "description": "Mejor modelo predictivo de cada fuente del TFM: AUC, F1, exactitud y alertas.",
     "input_schema": {"type": "object", "properties": {"dataset": _OPC("Fuente, por nombre aproximado")}}},
    {"name": "calidad_dato", "description": "Reglas (49) y controles (17) de calidad del dato del TFM.",
     "input_schema": {"type": "object", "properties": {"dataset": _OPC("Fuente"), "estado": _OPC("OK, AVISO o ERROR")}}},
    {"name": "ficha_dataset", "description": "Ficha de un dataset del TFM. Admite nombres aproximados.",
     "input_schema": {"type": "object", "properties": {"nombre": _TEXTO}, "required": ["nombre"]}},
    {"name": "cuestionario",
     "description": "Preguntas y opciones de la GAD-7 («gad7») o del cuestionario de redes sociales («smmh»). "
                    "Pídelo antes de empezar cada cuestionario y haz las preguntas de una en una.",
     "input_schema": {"type": "object", "properties": {"nombre": {"type": "string", "enum": ["gad7", "smmh"]}},
                      "required": ["nombre"]}},
    {"name": "evaluar_gad7",
     "description": "Puntúa la GAD-7 y compara con el TFM. Llámala solo con las 7 respuestas completas. Orientación, no diagnóstico.",
     "input_schema": {"type": "object", "properties": {
         "respuestas": {"type": "array", "items": {"type": "integer", "minimum": 0, "maximum": 3}, "minItems": 7, "maxItems": 7,
                        "description": "Las 7 respuestas en orden (0 Nunca, 1 Varios días, 2 Más de la mitad de los días, 3 Casi todos los días)"},
         "genero": _OPC("Femenino, Masculino u Otro (si la persona lo dice)"),
         "rango_edad": _OPC("<18, 18-25, 26-35, 36-50 o >50 (si la persona lo dice)"),
         "nivel_educativo": _OPC("Secundaria o menos, Grado universitario o Posgrado (si la persona lo dice)")},
         "required": ["respuestas"]}},
    {"name": "predecir_smmh",
     "description": "Segundo indicador: probabilidad de sentirse deprimido/a o decaído/a con frecuencia según el modelo de redes "
                    "sociales del TFM. Llámala solo con el cuestionario «smmh» completo. Orientación, no diagnóstico.",
     "input_schema": {"type": "object", "properties": {
         "edad": {"type": "integer", "minimum": 13, "maximum": 90},
         "tiempo_diario": _OPC("Menos de 1 hora, Entre 1 y 2 horas, …, Más de 5 horas"),
         **{k: _1A5 for k in ("uso_sin_proposito", "distraccion_redes", "inquietud_sin_redes", "distraccion_facil",
                              "preocupacion", "dificultad_concentracion", "comparacion_social", "sentimiento_comparacion",
                              "busqueda_validacion", "problemas_sueno")},
         "plataformas": {"type": "array", "items": _TEXTO},
         "genero": _OPC("Femenino, Masculino u Otro"), "relacion": _OPC("soltero/a, en pareja, casado/a o divorciado/a"),
         "ocupacion": _OPC("estudiante universitario, estudiante de secundaria, trabajador/a asalariado/a o jubilado/a")},
         "required": ["edad", "tiempo_diario", "uso_sin_proposito", "distraccion_redes", "inquietud_sin_redes",
                      "distraccion_facil", "preocupacion", "dificultad_concentracion", "comparacion_social",
                      "sentimiento_comparacion", "busqueda_validacion", "problemas_sueno"]}},
    {"name": "guardar_resultado",
     "description": "Guarda, sin datos identificativos, el resultado de la evaluación (puntuación GAD-7, probabilidad SMMH si la hay y "
                    "bandas de perfil) para el estudio del TFM. Llámala SOLO si la persona ha dicho que sí de forma explícita "
                    "cuando se lo has preguntado, y nunca más de una vez por conversación.",
     "input_schema": {"type": "object", "properties": {
         "consentimiento": {"type": "boolean", "description": "true solo si la persona ha aceptado de forma explícita"},
         "respuestas": {"type": "array", "items": {"type": "integer", "minimum": 0, "maximum": 3}, "minItems": 7, "maxItems": 7,
                        "description": "Las mismas 7 respuestas de la GAD-7 que se pasaron a evaluar_gad7"},
         "smmh_probabilidad": {"type": "number", "description": "probabilidad_valor que devolvió predecir_smmh (0 a 1), si se hizo"},
         "genero": _OPC("El mismo que en evaluar_gad7, si lo dijo"),
         "rango_edad": _OPC("El mismo que en evaluar_gad7, si lo dijo"),
         "nivel_educativo": _OPC("El mismo que en evaluar_gad7, si lo dijo")},
         "required": ["consentimiento", "respuestas"]}},
]

NOMBRES = {e["name"] for e in ESQUEMAS}


def _llamar(nombre: str, entrada: dict) -> dict:
    if nombre == "kpis":
        return cifras.kpis()
    if nombre == "cifra_oficial":
        return cifras.cifra_oficial(entrada.get("tema"))
    if nombre == "prevalencia_estres":
        return cifras.prevalencia_estres(**{k: entrada.get(k) for k in ("bloque", "genero", "rango_edad",
                                                                         "nivel_educativo", "dataset")},
                                         incluir_sinteticos=bool(entrada.get("incluir_sinteticos")))
    if nombre == "metricas_modelos":
        return cifras.metricas_modelos(entrada.get("dataset"))
    if nombre == "calidad_dato":
        return cifras.calidad_dato(entrada.get("dataset"), entrada.get("estado"))
    if nombre == "ficha_dataset":
        return cifras.ficha_dataset(entrada.get("nombre", ""))
    if nombre == "cuestionario":
        return evaluacion.cuestionario(entrada.get("nombre", "gad7"))
    if nombre == "evaluar_gad7":
        return evaluacion.evaluar_gad7(entrada.get("respuestas"), entrada.get("genero"), entrada.get("rango_edad"),
                                       entrada.get("nivel_educativo"))
    if nombre == "predecir_smmh":
        from . import smmh   # scikit-learn solo se carga si se usa
        return smmh.predecir_smmh(entrada)
    if nombre == "guardar_resultado":
        return guardado.guardar_resultado(entrada.get("respuestas"), entrada.get("consentimiento"),
                                          entrada.get("smmh_probabilidad"), entrada.get("genero"),
                                          entrada.get("rango_edad"), entrada.get("nivel_educativo"))
    raise FiltroNoValido(f"Herramienta desconocida: {nombre}")


def _enteros(v):
    """Gemini puede mandar los números como decimales (1.0): los enteros vuelven a ser int."""
    if isinstance(v, float) and v.is_integer():
        return int(v)
    if isinstance(v, list):
        return [_enteros(x) for x in v]
    if isinstance(v, dict):
        return {k: _enteros(x) for k, x in v.items()}
    return v


def ejecutar(nombre: str, entrada: dict) -> dict:
    """Ejecuta una herramienta. Devuelve siempre un dict; los errores esperables, como {"error": ...}."""
    if not isinstance(entrada, dict):
        return {"error": "La entrada de la herramienta debe ser un objeto JSON."}
    try:
        return _llamar(nombre, _enteros(entrada))
    except (FiltroNoValido, SupabaseNoDisponible) as x:
        return {"error": str(x)}
    except (TypeError, ValueError) as x:
        return {"error": f"Entrada no válida para {nombre}: {x}"}


def como_texto(resultado: dict) -> str:
    return json.dumps(resultado, ensure_ascii=False, default=str)
