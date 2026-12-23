"""Segundo indicador: modelo SMMH del Objetivo 2 (Random Forest, AUC 0,797, n = 481).

Predice la probabilidad de responder 4 o 5 a «¿con qué frecuencia te sientes deprimido/a o decaído/a?»
a partir de un cuestionario sobre uso de redes sociales. Orientativo, no diagnóstico.
Las variables se construyen igual que en el notebook 09 (celda B2_SMMH); lo comprueba tests/test_smmh.py.
"""
import json
from functools import lru_cache
from pathlib import Path

from .cifras import FiltroNoValido, _resolver, prevalencia_estres
from .evaluacion import AVISO
from .formato import normalizar, num, pct

MODELOS = Path(__file__).resolve().parents[2] / "modelos"     # carpeta modelos/ del repositorio
FUENTE = "Social Media and Mental Health"

# Preguntas del cuestionario original (smmh.csv), traducidas. Escala 1-5.
PREGUNTAS_LIKERT = {
    "uso_sin_proposito": "¿Con qué frecuencia usas las redes sociales sin un propósito concreto?",
    "distraccion_redes": "¿Con qué frecuencia te distraen las redes cuando estás ocupado/a con algo?",
    "inquietud_sin_redes": "¿Te sientes inquieto/a si llevas un rato sin usar redes sociales?",
    "distraccion_facil": "Del 1 al 5, ¿con qué facilidad te distraes?",
    "preocupacion": "Del 1 al 5, ¿cuánto te molestan las preocupaciones?",
    "dificultad_concentracion": "¿Te cuesta concentrarte en las cosas?",
    "comparacion_social": "Del 1 al 5, ¿con qué frecuencia te comparas con personas de éxito a través de las redes?",
    # Supuesto (decisión de Nicolas, 23/12/2026): la encuesta original no documenta la escala de esta pregunta.
    # En los datos apenas se relaciona con el objetivo (r = 0,035) y mueve la probabilidad entre 4 y 6 puntos.
    "sentimiento_comparacion": "Siguiendo con la anterior, en general, ¿cómo te sientes con esas comparaciones? "
                               "(1 muy mal - 5 muy bien)",
    "busqueda_validacion": "¿Con qué frecuencia buscas validación en las funciones de las redes (likes, comentarios)?",
    "problemas_sueno": "Del 1 al 5, ¿con qué frecuencia tienes problemas de sueño?",
}
TIEMPO_DIARIO = ("Menos de 1 hora", "Entre 1 y 2 horas", "Entre 2 y 3 horas", "Entre 3 y 4 horas",
                 "Entre 4 y 5 horas", "Más de 5 horas")
ETIQUETAS = {"preocupacion": "preocupaciones", "uso_ansioso": "uso ansioso de las redes",
             "dificultad_concentracion": "dificultad para concentrarte", "problemas_sueno": "problemas de sueño",
             "comparacion_social": "comparación con otros en redes"}
PLATAFORMAS = ("youtube", "facebook", "instagram", "discord", "snapchat", "pinterest", "twitter", "reddit", "tiktok")

# Valores en español -> valores con que se entrenó el modelo (inglés, como en smmh.csv)
GENERO = {"Femenino": "Female", "Masculino": "Male", "Otro": "Non-binary"}
RELACION = {"soltero": "Single", "soltera": "Single", "soltero/a": "Single", "en pareja": "In a relationship",
            "en una relacion": "In a relationship", "casado": "Married", "casada": "Married", "casado/a": "Married",
            "divorciado": "Divorced", "divorciada": "Divorced", "divorciado/a": "Divorced"}
OCUPACION = {"estudiante universitario": "University Student", "estudiante universitaria": "University Student",
             "universitario": "University Student", "universitaria": "University Student",
             "estudiante de secundaria": "School Student", "estudiante de colegio": "School Student",
             "secundaria": "School Student", "colegio": "School Student",
             "trabajador asalariado": "Salaried Worker", "trabajadora asalariada": "Salaried Worker",
             "trabajador/a asalariado/a": "Salaried Worker", "trabajador": "Salaried Worker",
             "trabajadora": "Salaried Worker", "jubilado": "Retired", "jubilada": "Retired", "jubilado/a": "Retired"}


@lru_cache(maxsize=1)
def _modelo():
    import joblib   # aquí dentro: las herramientas de cifras no necesitan scikit-learn
    meta = json.loads((MODELOS / "modelo_B2_SMMH.json").read_text(encoding="utf-8"))
    return joblib.load(MODELOS / "modelo_B2_SMMH.pkl"), meta


def _opcion(valor, tabla: dict, nombre: str, opciones: str):
    if valor is None or str(valor).strip() == "":
        return None                      # el pipeline imputa con la moda, como en el entrenamiento
    v = normalizar(valor)
    for k, ingles in tabla.items():
        if normalizar(k) == v:
            return ingles
    raise FiltroNoValido(f"«{valor}» no es un valor válido de {nombre}. Valores posibles: {opciones}.")


def _entero(valor, minimo: int, maximo: int, nombre: str) -> int:
    if not isinstance(valor, int) or isinstance(valor, bool) or not minimo <= valor <= maximo:
        raise FiltroNoValido(f"{nombre}: un número entero de {minimo} a {maximo}.")
    return valor


def construir_variables(r: dict) -> dict:
    """Respuestas del cuestionario -> las 26 variables del modelo."""
    faltan = [k for k in ("edad", "tiempo_diario", *PREGUNTAS_LIKERT) if r.get(k) is None]
    if faltan:
        raise FiltroNoValido("Faltan respuestas del cuestionario de redes: " + ", ".join(faltan) + ".")
    x = {"edad": float(_entero(r["edad"], 13, 90, "edad"))}
    t = r["tiempo_diario"]
    if isinstance(t, str):
        t = {normalizar(o): i for i, o in enumerate(TIEMPO_DIARIO)}.get(normalizar(t), t)
    if not isinstance(t, int):
        raise FiltroNoValido("tiempo_diario: un número de 0 a 5 o uno de: " + ", ".join(TIEMPO_DIARIO) + ".")
    x["tiempo_diario"] = _entero(t, 0, 5, "tiempo_diario")
    for k in PREGUNTAS_LIKERT:
        x[k] = _entero(r[k], 1, 5, k)
    x["uso_ansioso"] = (x["inquietud_sin_redes"] + x["distraccion_facil"] + x["preocupacion"]) / 3
    x["impacto_social"] = (x["comparacion_social"] + x["busqueda_validacion"]) / 2
    elegidas = {normalizar(p).replace(" ", "") for p in (r.get("plataformas") or [])}
    elegidas = {"twitter" if p == "x" else p for p in elegidas}
    desconocidas = elegidas - set(PLATAFORMAS)
    if desconocidas:
        raise FiltroNoValido("Plataformas válidas: " + ", ".join(PLATAFORMAS)
                             + ". No reconozco: " + ", ".join(sorted(desconocidas)) + ".")
    for p in PLATAFORMAS:
        x[f"usa_{p}"] = int(p in elegidas)
    g = _resolver("genero", r.get("genero")) if r.get("genero") else None
    x["genero"] = GENERO.get(g[1]) if g else None
    x["relacion"] = _opcion(r.get("relacion"), RELACION, "relación", "soltero/a, en pareja, casado/a, divorciado/a")
    x["ocupacion"] = _opcion(r.get("ocupacion"), OCUPACION, "ocupación",
                             "estudiante universitario, estudiante de secundaria, trabajador/a asalariado/a, jubilado/a")
    return x


def probabilidad(variables: dict) -> float:
    import pandas as pd
    modelo, meta = _modelo()
    columnas = meta["features_numericas"] + meta["features_categoricas"]
    X = pd.DataFrame([[variables[c] for c in columnas]], columns=columnas)
    for c in meta["features_categoricas"]:
        X[c] = X[c].astype(object)
    return float(modelo.predict_proba(X)[0, 1])


def predecir_smmh(respuestas: dict) -> dict:
    """Probabilidad de sentirse deprimido/a o decaído/a con frecuencia (4-5 sobre 5) según el modelo SMMH."""
    _, meta = _modelo()
    x = construir_variables(respuestas)
    p = probabilidad(x)
    influyentes = [v.split(" ")[0] for v in meta.get("variables_influyentes", [])]
    altas = [k for k in influyentes if k != "edad" and isinstance(x.get(k), (int, float)) and x[k] >= 4]
    fuente = prevalencia_estres(dataset=FUENTE)
    texto = (f"Según el modelo del TFM entrenado con {num(meta['n'])} personas ({meta['modelo']}, AUC {num(meta['auc'], 3)}), "
             f"la probabilidad de que te sientas deprimido/a o decaído/a con frecuencia (4 o 5 sobre 5) es del {pct(100 * p, 0)}. "
             f"En esa encuesta, el {fuente['pct_alto']} de las personas estaba en ese nivel. "
             + (f"En tu caso pesan respuestas altas en: {', '.join(ETIQUETAS.get(k, k) for k in altas)}. " if altas else "")
             + "Es un segundo indicador, de una encuesta pequeña sobre redes sociales, y mide algo distinto de la GAD-7. "
             + AVISO)
    return {"probabilidad": pct(100 * p, 0), "probabilidad_valor": round(p, 4),
            "clase": "Alto (≥ 4)" if p >= 0.5 else "Bajo (< 4)",
            "modelo": {"nombre": meta["modelo"], "auc": num(meta["auc"], 3), "n": num(meta["n"]), "objetivo": meta["target"]},
            "variables_mas_influyentes_del_modelo": meta.get("variables_influyentes", []),
            "respuestas_altas_en_variables_influyentes": altas,
            "comparacion": {"dataset": FUENTE, "pct_alto": fuente["pct_alto"], "n": fuente["n_total"]},
            "aviso": AVISO, "texto": texto}
