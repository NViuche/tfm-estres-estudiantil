"""Guardar, con consentimiento, el resultado de la evaluación, sin datos identificativos, (solo el chat web; el MCP no lo expone).

Se guarda: puntuación GAD-7 (el nivel lo calcula la base de datos), probabilidad SMMH opcional y las bandas de
género, edad y estudios. Nada de texto libre, IP ni hora. La tabla está en el esquema tfm_agente de Supabase, fuera
de tfm; tfm_lector solo puede ejecutar la función de inserción y no puede leerla. Se borra el 28/02/2027 (pg_cron).
"""
from .cifras import FiltroNoValido, _resolver
from .db import SupabaseNoDisponible, llamar_funcion_escritura

FECHA_BORRADO = "28/02/2027"
PERMITIDOS = {
    "genero": {"Femenino", "Masculino", "Otro", "No reportado"},
    "rango_edad": {"<18", "18-25", "26-35", "36-50", ">50", "No reportado"},
    "nivel_educativo": {"Secundaria o menos", "Grado universitario", "Posgrado", "No reportado"},
}
SQL = "SELECT tfm_agente.guardar_respuesta(%s::smallint, %s::numeric, %s, %s, %s, %s)"


def _banda(dimension: str, valor) -> str:
    r = _resolver(dimension, valor)
    oficial = r[1] if r else "No reportado"
    if oficial not in PERMITIDOS[dimension]:
        raise FiltroNoValido(f"«{valor}» no es un valor válido para guardar.")
    return oficial


def guardar_resultado(respuestas, consentimiento, smmh_probabilidad=None, genero=None, rango_edad=None,
                      nivel_educativo=None, llamar=llamar_funcion_escritura) -> dict:
    if consentimiento is not True:
        return {"guardado": False, "motivo": "Sin consentimiento explícito no se guarda nada."}
    if not isinstance(respuestas, (list, tuple)) or len(respuestas) != 7 or \
            any(not isinstance(r, int) or isinstance(r, bool) or not 0 <= r <= 3 for r in respuestas):
        raise FiltroNoValido("Para guardar hacen falta las 7 respuestas de la GAD-7, cada una de 0 a 3.")
    if smmh_probabilidad is not None:
        if isinstance(smmh_probabilidad, bool) or not isinstance(smmh_probabilidad, (int, float)) \
                or not 0 <= smmh_probabilidad <= 1:
            raise FiltroNoValido("La probabilidad SMMH debe ser un número entre 0 y 1.")
        smmh_probabilidad = round(float(smmh_probabilidad), 4)
    bandas = (_banda("genero", genero), _banda("rango_edad", rango_edad), _banda("nivel_educativo", nivel_educativo))
    try:
        ok = llamar(SQL, (sum(respuestas), smmh_probabilidad, *bandas, True))
    except SupabaseNoDisponible:
        raise
    except Exception:   # nunca devolver detalles de la base de datos
        return {"guardado": False, "motivo": "No se ha podido guardar ahora mismo. Tu resultado no cambia."}
    if not ok:
        return {"guardado": False, "motivo": "Hoy ya se ha alcanzado el máximo de resultados guardados."}
    return {"guardado": True,
            "texto": f"Resultado guardado sin datos identificativos (sin texto, IP ni hora). Se borra el {FECHA_BORRADO}."}
