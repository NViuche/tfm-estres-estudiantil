"""Tests de la evaluación orientativa: GAD-7 y modelo SMMH.

El test de equivalencia del modelo SMMH necesita el CSV original (no se versiona): indica su ruta con
TFM_SMMH_CSV. Comprueba, fila a fila, que el cuestionario produce las mismas variables y la misma
probabilidad que el notebook 09 del Objetivo 2.
"""
import os
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from tfm_agente.cifras import FiltroNoValido  # noqa: E402
from tfm_agente.config import ConfiguracionIncompleta, conexion  # noqa: E402
from tfm_agente.evaluacion import evaluar_gad7, nivel_gad7  # noqa: E402

try:
    conexion()
    HAY_SUPABASE = True
except ConfiguracionIncompleta:
    HAY_SUPABASE = False
try:
    import sklearn  # noqa: F401
    HAY_SKLEARN = True
except ImportError:
    HAY_SKLEARN = False
CSV = os.environ.get("TFM_SMMH_CSV")


class Gad7(unittest.TestCase):
    def test_cortes_del_tfm(self):
        self.assertEqual([nivel_gad7(p)[0] for p in (0, 4, 5, 9, 10, 21)],
                         ["Bajo", "Bajo", "Moderado", "Moderado", "Alto", "Alto"])
        self.assertEqual([nivel_gad7(p)[1] for p in (4, 5, 10, 14, 15)], ["mínima", "leve", "moderada", "moderada", "grave"])

    def test_cuestionarios(self):
        from tfm_agente.evaluacion import cuestionario
        g = cuestionario("GAD-7")
        self.assertEqual((len(g["preguntas"]), [o["valor"] for o in g["opciones"]]), (7, [0, 1, 2, 3]))
        self.assertIn("024", g["aviso"])
        if HAY_SKLEARN:
            self.assertEqual(len(cuestionario("smmh")["preguntas_1_a_5"]), 10)
        with self.assertRaises(FiltroNoValido):
            cuestionario("dass")

    def test_respuestas_no_validas(self):
        for malas in ([1] * 6, [1] * 6 + [4], [1] * 6 + [True], "1111111", [1] * 6 + [1.5]):
            with self.assertRaises(FiltroNoValido):
                evaluar_gad7(malas)

    @unittest.skipUnless(HAY_SUPABASE, "sin credenciales de Supabase")
    def test_comparacion_con_la_fuente(self):
        r = evaluar_gad7([1] * 7)          # 7 puntos: ansiedad leve, nivel Moderado
        self.assertEqual((r["puntuacion"], r["nivel_tfm"], r["gravedad_gad7"]), (7, "Moderado", "leve"))
        misma = r["comparacion"]["misma_fuente"]
        self.assertEqual(misma["n"], "13.464")
        self.assertEqual(misma["pct_alto"], "17,47 %")                  # 2.352 de 13.464 con GAD-7 >= 10
        self.assertEqual(misma["pct_con_puntuacion_menor"], "69,2 %")   # 9.319 con 0-6 puntos
        self.assertEqual(r["comparacion"]["nueve_fuentes"]["pct_alto"], "33,68 %")
        # Sin perfil, el 33,68 % es el total de las 9 fuentes: el texto no puede decir «con tu perfil»
        self.assertEqual(r["comparacion"]["nueve_fuentes"]["perfil"], "en conjunto, sin filtrar por perfil")
        self.assertNotIn("con tu perfil", r["texto"])

    @unittest.skipUnless(HAY_SUPABASE, "sin credenciales de Supabase")
    def test_aviso_fuente_masculina(self):
        r = evaluar_gad7([0] * 7, genero="mujer", rango_edad="18-25")
        self.assertTrue(any("masculina" in a for a in r["avisos"]))
        self.assertEqual(r["comparacion"]["nueve_fuentes"]["perfil"], "con tu perfil (Femenino, 18-25)")

    @unittest.skipUnless(HAY_SUPABASE, "sin credenciales de Supabase")
    def test_perfil_sin_respuestas_en_la_fuente_gad7(self):
        # Simulación del 24/12/2026: con Masculino y <18 no hay ninguna respuesta en la fuente GAD-7
        r = evaluar_gad7([3] * 7, genero="Masculino", rango_edad="<18")
        misma = r["comparacion"]["misma_fuente"]
        self.assertEqual(misma["n_puntuaciones"], 13464)                       # se compara con toda la fuente
        self.assertIsNotNone(misma["pct_con_puntuacion_menor"])
        self.assertIn("no hay respuestas con tu perfil", r["comparacion"]["perfil"])
        self.assertTrue(any("no hay ninguna respuesta con tu perfil" in a for a in r["avisos"]))

    @unittest.skipUnless(HAY_SUPABASE, "sin credenciales de Supabase")
    def test_perfil_con_estudios(self):
        r = evaluar_gad7([2] * 7, nivel_educativo="Grado universitario")
        self.assertEqual(r["comparacion"]["nueve_fuentes"]["perfil"], "con tu perfil (Grado universitario)")
        self.assertEqual(r["comparacion"]["perfil"], "todos los participantes")   # la fuente GAD-7 no tiene estudios


@unittest.skipUnless(HAY_SKLEARN, "sin scikit-learn")
class Smmh(unittest.TestCase):
    BASE = {"edad": 21, "tiempo_diario": "Más de 5 horas", "uso_sin_proposito": 5, "distraccion_redes": 4,
            "inquietud_sin_redes": 4, "distraccion_facil": 4, "preocupacion": 5, "dificultad_concentracion": 4,
            "comparacion_social": 4, "sentimiento_comparacion": 2, "busqueda_validacion": 3, "problemas_sueno": 4,
            "plataformas": ["Instagram", "TikTok", "YouTube"], "genero": "mujer", "relacion": "soltera",
            "ocupacion": "estudiante universitaria"}

    def test_validacion(self):
        from tfm_agente.smmh import construir_variables
        with self.assertRaises(FiltroNoValido):
            construir_variables({**self.BASE, "preocupacion": None})
        with self.assertRaises(FiltroNoValido):
            construir_variables({**self.BASE, "plataformas": ["MySpace"]})
        with self.assertRaises(FiltroNoValido):
            construir_variables({**self.BASE, "preocupacion": 6})

    def test_probabilidad_en_rango(self):
        from tfm_agente.smmh import construir_variables, probabilidad
        alto = probabilidad(construir_variables(self.BASE))
        bajo = probabilidad(construir_variables({**self.BASE, **{k: 1 for k in (
            "uso_sin_proposito", "distraccion_redes", "inquietud_sin_redes", "distraccion_facil", "preocupacion",
            "dificultad_concentracion", "comparacion_social", "busqueda_validacion", "problemas_sueno")},
            "tiempo_diario": 0}))
        self.assertTrue(0 <= bajo < alto <= 1)

    @unittest.skipUnless(CSV and Path(CSV or "").exists(), "sin el CSV original de SMMH (TFM_SMMH_CSV)")
    def test_equivalencia_con_el_notebook(self):
        import numpy as np
        import pandas as pd
        from tfm_agente.smmh import _modelo, construir_variables

        modelo, meta = _modelo()
        columnas = meta["features_numericas"] + meta["features_categoricas"]
        # --- variables como en el notebook 09, celda B2_SMMH ---
        d = pd.read_csv(CSV)
        c = list(d.columns)
        num = lambda i: pd.to_numeric(d[c[i]], errors="coerce")  # noqa: E731
        d = d[num(18).notna()].copy()
        num = lambda i: pd.to_numeric(d[c[i]], errors="coerce")  # noqa: E731
        tiempos = ["Less than an Hour", "Between 1 and 2 hours", "Between 2 and 3 hours",
                   "Between 3 and 4 hours", "Between 4 and 5 hours", "More than 5 hours"]
        X = pd.DataFrame({"edad": num(1), "tiempo_diario": d[c[8]].map({t: i for i, t in enumerate(tiempos)}),
                          "uso_sin_proposito": num(9), "distraccion_redes": num(10), "inquietud_sin_redes": num(11),
                          "distraccion_facil": num(12), "preocupacion": num(13), "dificultad_concentracion": num(14),
                          "comparacion_social": num(15), "sentimiento_comparacion": num(16),
                          "busqueda_validacion": num(17), "problemas_sueno": num(20),
                          "genero": d[c[2]], "relacion": d[c[3]], "ocupacion": d[c[4]]})
        X["uso_ansioso"] = (X["inquietud_sin_redes"] + X["distraccion_facil"] + X["preocupacion"]) / 3
        X["impacto_social"] = (X["comparacion_social"] + X["busqueda_validacion"]) / 2
        plat = d[c[7]].fillna("").str.split(r",\s*")
        for p in [p for p in meta["features_numericas"] if p.startswith("usa_")]:
            nombre = {"usa_youtube": "YouTube", "usa_tiktok": "TikTok"}.get(p, p[4:].capitalize())
            X[p] = plat.apply(lambda l, n=nombre: int(n in l))
        X = X[columnas]
        for col in meta["features_categoricas"]:
            X[col] = X[col].astype(object)
        # --- las mismas respuestas, escritas como las daría un estudiante en el cuestionario ---
        genero = {"Female": "Femenino", "Male": "Masculino"}
        relacion = {"Single": "soltero", "In a relationship": "en pareja", "Married": "casado", "Divorced": "divorciado"}
        ocupacion = {"University Student": "estudiante universitario", "School Student": "estudiante de secundaria",
                     "Salaried Worker": "trabajador asalariado", "Retired": "jubilado"}
        conocidas = {"youtube", "facebook", "instagram", "discord", "snapchat", "pinterest", "twitter", "reddit", "tiktok"}
        filas, nuestras = [], []
        for i, (_, f) in enumerate(d.iterrows()):
            edad = X.iloc[i]["edad"]
            if f[c[2]] not in genero or pd.isna(edad) or float(edad) % 1 or not 13 <= edad <= 90:
                continue                     # el cuestionario solo admite edades enteras de 13 a 90 (quedan fuera 91 y 26,7)
            r = {"edad": int(X.iloc[i]["edad"]), "tiempo_diario": int(X.iloc[i]["tiempo_diario"]),
                 **{k: int(X.iloc[i][k]) for k in ("uso_sin_proposito", "distraccion_redes", "inquietud_sin_redes",
                                                    "distraccion_facil", "preocupacion", "dificultad_concentracion",
                                                    "comparacion_social", "sentimiento_comparacion",
                                                    "busqueda_validacion", "problemas_sueno")},
                 "plataformas": [p for p in re.split(r",\s*", str(f[c[7]] if pd.notna(f[c[7]]) else "")) if p.lower() in conocidas],
                 "genero": genero[f[c[2]]], "relacion": relacion[f[c[3]]], "ocupacion": ocupacion[f[c[4]]]}
            v = construir_variables(r)
            filas.append(i)
            nuestras.append([v[col] for col in columnas])
        self.assertGreater(len(filas), 450)          # 481 menos las 7 respuestas de género «otro»
        mias = pd.DataFrame(nuestras, columns=columnas)
        for col in meta["features_categoricas"]:
            mias[col] = mias[col].astype(object)
        ref = X.iloc[filas].reset_index(drop=True)
        pd.testing.assert_frame_equal(mias, ref, check_dtype=False)
        np.testing.assert_allclose(modelo.predict_proba(mias)[:, 1], modelo.predict_proba(ref)[:, 1], rtol=0, atol=1e-12)


if __name__ == "__main__":
    unittest.main()
