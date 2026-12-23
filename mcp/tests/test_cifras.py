"""Tests de referencia: las herramientas tienen que reproducir las cifras oficiales de cifras.md.

    python -m unittest discover -s tests -v      (desde la carpeta mcp)

Los tests que consultan Supabase se saltan si no hay credenciales (TFM_DOTENV o variables de entorno).
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from tfm_agente import cifras  # noqa: E402
from tfm_agente.config import ConfiguracionIncompleta, conexion  # noqa: E402
from tfm_agente.formato import num, pct  # noqa: E402

try:
    conexion()
    HAY_SUPABASE = True
except ConfiguracionIncompleta:
    HAY_SUPABASE = False


class Formato(unittest.TestCase):
    def test_redondeo_medio_hacia_arriba(self):
        self.assertEqual(num(0.7645, 3), "0,765")   # con float daría 0,764
        self.assertEqual(num(0.7628, 3), "0,763")
        self.assertEqual(num(33.6812, 2), "33,68")

    def test_miles_y_porcentaje(self):
        self.assertEqual(num(319318), "319.318")
        self.assertEqual(pct(72.6923), "72,69 %")


class CifraOficial(unittest.TestCase):
    def test_lee_cifras_md(self):
        r = cifras.cifra_oficial("KPIs")
        self.assertIn("33,68 %", r["texto"])
        self.assertIn("Datos", r["ambitos"])

    def test_busqueda_por_palabra(self):
        self.assertIn("7.446", cifras.cifra_oficial("7.446")["texto"])


@unittest.skipUnless(HAY_SUPABASE, "sin credenciales de Supabase")
class Referencia(unittest.TestCase):
    def test_prevalencia_global(self):
        r = cifras.prevalencia_estres()
        self.assertEqual(r["n_total"], "319.318")
        self.assertEqual(r["pct_alto"], "33,68 %")
        self.assertEqual(len(r["fuentes"]), 9)

    def test_mujeres_18_25_alto(self):
        # cifras.md: 7.446 mujeres de 18-25 años con estrés Alto, en 7 fuentes (cuenta también las sintéticas)
        r = cifras.prevalencia_estres(genero="mujer", rango_edad="18-25", incluir_sinteticos=True)
        self.assertEqual(r["niveles"]["Alto"]["n"], "7.446")
        self.assertEqual(len(r["fuentes"]), 7)

    def test_filtro_no_valido(self):
        with self.assertRaises(cifras.FiltroNoValido):
            cifras.prevalencia_estres(genero="xyz")

    def test_kpis(self):
        valores = [k["valor"] for k in cifras.kpis()["kpis"]]
        self.assertEqual(valores, ["33,68 %", "2,89", "72,69 %", "49,41 %", "2,58", "17,01 %"])

    def test_auc_por_fuente(self):
        auc = {m["dataset"]: m["auc"] for m in cifras.metricas_modelos()["modelos"]}
        esperado = {"Dreaddit train": "0,838", "Social Media and Mental Health": "0,797",
                    "Student Mental Health Survey": "0,785", "Mental Health Dataset": "0,770",
                    "Student Anxiety GAD-7": "0,765", "DASS-42": "0,763", "Academic Stress": "0,729",
                    "Depression Student Dataset": "0,998"}
        self.assertEqual(auc, esperado)

    def test_resumen_modelos(self):
        r = cifras.metricas_modelos()["resumen"]
        self.assertEqual((r["tareas"], r["rango_auc_7_fuentes"], r["media_auc_sin_alertas"]), (8, "0,73-0,84", "0,786"))

    def test_calidad(self):
        r = cifras.calidad_dato()["resumen"]
        self.assertEqual((r["reglas"], r["reglas_ok"], r["reglas_aviso"], r["reglas_error"]), (49, 39, 10, 0))
        self.assertEqual((r["controles"], r["controles_ok"], r["controles_aviso"]), (17, 14, 3))

    def test_ficha_nombre_aproximado(self):
        f = cifras.ficha_dataset("dass")
        self.assertEqual(f["dataset"], "DASS-42")
        self.assertEqual(f["mejor_modelo"]["auc"], "0,763")
        self.assertIn("nota", cifras.ficha_dataset("dreaddit test"))


if __name__ == "__main__":
    unittest.main()
