"""Evaluación orientativa del estudiante: GAD-7 (indicador principal) y modelo SMMH (segundo indicador).

ES UNA ORIENTACIÓN, NO UN DIAGNÓSTICO. El TFM mide estrés en tres niveles; la GAD-7 mide ansiedad
y el TFM la convierte a su constructo común con los cortes 0-4 Bajo, 5-9 Moderado, 10-21 Alto.
"""
from .cifras import FiltroNoValido, _resolver, prevalencia_estres
from .db import consultar
from .formato import normalizar, num, pct

AVISO = ("Esto es una orientación basada en los datos del TFM, no un diagnóstico. Si te preocupa cómo te sientes, "
         "habla con un profesional de la salud o con el servicio de atención psicológica de tu universidad. "
         "Si estás en crisis o piensas en hacerte daño, llama al 024 (atención a la conducta suicida) o al 112.")

# ---------------------------------------------------------------- GAD-7

GAD7_ENUNCIADO = ("Durante las últimas 2 semanas, ¿con qué frecuencia te han molestado los siguientes problemas?")
GAD7_PREGUNTAS = (
    "Sentirte nervioso/a, ansioso/a o con los nervios de punta.",
    "No poder dejar de preocuparte o no poder controlar la preocupación.",
    "Preocuparte demasiado por diferentes cosas.",
    "Tener dificultad para relajarte.",
    "Estar tan inquieto/a que te cuesta quedarte quieto/a.",
    "Molestarte o irritarte con facilidad.",
    "Sentir miedo, como si algo terrible fuera a pasar.",
)
GAD7_OPCIONES = {0: "Nunca", 1: "Varios días", 2: "Más de la mitad de los días", 3: "Casi todos los días"}
GAD7_FUENTE = "Student Anxiety GAD-7"


def cuestionario(nombre: str) -> dict:
    """Preguntas y opciones de respuesta de la GAD-7 («gad7») o del cuestionario de redes sociales («smmh»)."""
    n = normalizar(nombre).replace(" ", "").replace("-", "")
    if n in {"gad7", "gad"}:
        return {"cuestionario": "GAD-7", "enunciado": GAD7_ENUNCIADO,
                "preguntas": [{"numero": i + 1, "texto": t} for i, t in enumerate(GAD7_PREGUNTAS)],
                "opciones": [{"valor": v, "texto": t} for v, t in GAD7_OPCIONES.items()],
                "como_responder": "Una respuesta de 0 a 3 por pregunta, en este orden; después, evaluar_gad7.",
                "aviso": AVISO}
    if n in {"smmh", "redes", "redessociales"}:
        from . import smmh   # importación diferida: smmh importa AVISO de este módulo
        return {"cuestionario": "Redes sociales (SMMH)",
                "datos_basicos": {"edad": "número entero de 13 a 90",
                                  "genero": "Femenino, Masculino u Otro (opcional)",
                                  "relacion": "soltero/a, en pareja, casado/a o divorciado/a (opcional)",
                                  "ocupacion": "estudiante universitario, estudiante de secundaria, "
                                               "trabajador/a asalariado/a o jubilado/a (opcional)"},
                "tiempo_diario": {"pregunta": "¿Cuánto tiempo pasas de media al día en redes sociales?",
                                  "opciones": list(smmh.TIEMPO_DIARIO)},
                "preguntas_1_a_5": [{"clave": k, "texto": t} for k, t in smmh.PREGUNTAS_LIKERT.items()],
                "plataformas": {"pregunta": "¿Qué redes sociales usas habitualmente?", "opciones": list(smmh.PLATAFORMAS)},
                "como_responder": "Las 10 preguntas con un número entero de 1 a 5; después, predecir_smmh.",
                "aviso": AVISO}
    raise FiltroNoValido("Cuestionarios disponibles: «gad7» y «smmh».")


def nivel_gad7(puntuacion: int) -> tuple[str, str]:
    """(nivel del TFM, gravedad clínica de la escala) con los cortes del TFM y de la GAD-7."""
    nivel = "Bajo" if puntuacion <= 4 else "Moderado" if puntuacion <= 9 else "Alto"
    gravedad = ("mínima" if puntuacion <= 4 else "leve" if puntuacion <= 9 else
                "moderada" if puntuacion <= 14 else "grave")
    return nivel, gravedad


def _percentil_gad7(puntuacion: int, genero_id: int | None, edad_id: int | None) -> dict:
    """Qué parte de la fuente GAD-7 del TFM tiene una puntuación menor que la del estudiante."""
    cond, params = ["d.dataset = %s", "h.objetivo_nativo ~ '^[0-9]+$'"], [GAD7_FUENTE]
    if genero_id is not None:
        cond.append("h.id_genero = %s"); params.append(genero_id)
    if edad_id is not None:
        cond.append("h.id_rango_edad = %s"); params.append(edad_id)
    f = consultar(f"""SELECT count(*) AS n, sum((h.objetivo_nativo::int < %s)::int) AS menores
                      FROM tfm.vw_hechos_estres h JOIN tfm.vw_dim_dataset d USING (id_dataset)
                      WHERE {' AND '.join(cond)}""", (puntuacion, *params))[0]
    n = f["n"] or 0
    return {"n_puntuaciones": n, "pct_con_puntuacion_menor": pct(100 * (f["menores"] or 0) / n, 1) if n else None}


def evaluar_gad7(respuestas: list[int], genero: str | None = None, rango_edad: str | None = None,
                 nivel_educativo: str | None = None) -> dict:
    """Puntúa la GAD-7 y la compara con el TFM. respuestas: 7 valores de 0 a 3, en el orden de GAD7_PREGUNTAS."""
    if not isinstance(respuestas, (list, tuple)) or len(respuestas) != 7 or \
            any(not isinstance(r, int) or isinstance(r, bool) or not 0 <= r <= 3 for r in respuestas):
        raise FiltroNoValido("La GAD-7 necesita exactamente 7 respuestas, cada una un número entero de 0 a 3 "
                             "(0 Nunca, 1 Varios días, 2 Más de la mitad de los días, 3 Casi todos los días).")
    puntuacion = sum(respuestas)
    nivel, gravedad = nivel_gad7(puntuacion)
    g = _resolver("genero", genero)
    e = _resolver("rango_edad", rango_edad)
    ed = _resolver("nivel_educativo", nivel_educativo)   # valida el valor antes de consultar

    misma = prevalencia_estres(dataset=GAD7_FUENTE, genero=genero, rango_edad=rango_edad)
    comun = prevalencia_estres(genero=genero, rango_edad=rango_edad, nivel_educativo=nivel_educativo)
    percentil = _percentil_gad7(puntuacion, g[0] if g else None, e[0] if e else None)
    perfil = ", ".join(x[1] for x in (g, e) if x) or "todos los participantes"
    avisos = list(misma["avisos"])
    if (g or e) and not percentil["n_puntuaciones"]:
        # Sin ninguna respuesta con ese perfil en la fuente GAD-7 no hay percentil: se compara con toda la fuente
        sin_datos = perfil
        misma = prevalencia_estres(dataset=GAD7_FUENTE)
        percentil = _percentil_gad7(puntuacion, None, None)
        perfil = f"todos los participantes, porque no hay respuestas con tu perfil: {sin_datos}"
        avisos = [f"En la fuente GAD-7 no hay ninguna respuesta con tu perfil ({sin_datos}): te comparo con todos sus "
                  f"participantes."]
    perfil_nueve = ", ".join(x[1] for x in (g, e, ed) if x)
    nueve = f"con tu perfil ({perfil_nueve})" if perfil_nueve else "en conjunto, sin filtrar por perfil"

    if g and g[1] != "Masculino":
        n_perfil = _percentil_gad7(puntuacion, g[0], e[0] if e else None)["n_puntuaciones"]
        avisos.append(f"La fuente GAD-7 del TFM es sobre todo masculina (una encuesta a jugadores): con tu perfil "
                      f"hay {num(n_perfil)} respuestas de un total de 13.464.")
    texto = (f"Puntuación GAD-7: {puntuacion} de 21, ansiedad {gravedad}; en el constructo común del TFM equivale a "
             f"nivel {nivel}. ")
    if percentil["n_puntuaciones"]:
        texto += (f"En la fuente GAD-7 del TFM ({perfil}; {num(percentil['n_puntuaciones'])} respuestas), el "
                  f"{percentil['pct_con_puntuacion_menor']} tiene una puntuación menor que la tuya. ")
    texto += (f"En esa fuente, el {misma['pct_alto']} está en nivel Alto; en las 9 fuentes reales del TFM, {nueve}, "
              f"el {comun['pct_alto']} ({comun['n_total']} registros). " + AVISO)
    return {"puntuacion": puntuacion, "maximo": 21, "nivel_tfm": nivel, "gravedad_gad7": gravedad,
            "cortes_tfm": "0-4 Bajo, 5-9 Moderado, 10-21 Alto",
            "comparacion": {"perfil": perfil, "misma_fuente": {"dataset": GAD7_FUENTE, "n": misma["n_total"],
                                                               "pct_alto": misma["pct_alto"], **percentil},
                            "nueve_fuentes": {"n": comun["n_total"], "pct_alto": comun["pct_alto"], "perfil": nueve,
                                              "filtros": comun["filtros"]}},
            "avisos": avisos, "aviso": AVISO, "texto": texto}
