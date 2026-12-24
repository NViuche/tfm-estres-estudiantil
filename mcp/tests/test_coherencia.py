"""Coherencia entre el perfil y el cuestionario de redes: todas las combinaciones de opciones de la página.

Recorre cada valor de los desplegables del perfil (género, edad, estudios) y del cuestionario de redes (género, situación
sentimental, ocupación), con edades en todos los límites de las reglas, y compara con una versión de referencia de las
reglas escrita aparte, de forma directa. Casos reales de las pruebas del 24/12/2026 al final.
"""
import itertools
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from tfm_agente.coherencia import incoherencias  # noqa: E402

# Exactamente las opciones de la página (None = «Prefiero no decirlo»)
GENEROS = (None, "Femenino", "Masculino", "Otro")
RANGOS = (None, "<18", "18-25", "26-35", "36-50", ">50")
ESTUDIOS = (None, "Secundaria o menos", "Grado universitario", "Posgrado")
RELACIONES = (None, "soltero/a", "en pareja", "casado/a", "divorciado/a")
OCUPACIONES = (None, "estudiante universitario", "estudiante de secundaria", "trabajador/a asalariado/a", "jubilado/a")
# Todos los límites de las reglas y de las bandas, por los dos lados
EDADES = (13, 15, 16, 17, 18, 20, 21, 25, 26, 30, 35, 36, 39, 40, 45, 50, 51, 60, 70, 90)
BANDAS = {"<18": (13, 17), "18-25": (18, 25), "26-35": (26, 35), "36-50": (36, 50), ">50": (51, 90)}


def referencia(gp, rango, est, edad, gs, rel, ocu) -> set[str]:
    """Las reglas escritas de nuevo, sin reutilizar nada de coherencia.py."""
    r = set()
    if rango == "<18" and est == "Posgrado": r.add("P1")
    if rango and not BANDAS[rango][0] <= edad <= BANDAS[rango][1]: r.add("C1")
    if gp and gs and gp != gs: r.add("C2")
    if ocu == "estudiante de secundaria" and est in ("Grado universitario", "Posgrado"): r.add("C3")
    if ocu == "estudiante universitario" and est == "Secundaria o menos": r.add("C4")
    if ocu == "jubilado/a" and edad < 40: r.add("R1")
    if ocu in ("estudiante universitario", "trabajador/a asalariado/a") and edad < 16: r.add("R2")
    if ocu == "estudiante de secundaria" and edad > 25: r.add("R3")
    if rel in ("casado/a", "divorciado/a") and edad < 18: r.add("R4")
    if (est == "Posgrado" and edad < 21) or (est == "Grado universitario" and edad < 17): r.add("R5")
    return r


class TodasLasCombinaciones(unittest.TestCase):
    def test_todas_coinciden_con_la_referencia(self):
        total, aceptadas, por_regla = 0, 0, {}
        for gp, rango, est, edad, gs, rel, ocu in itertools.product(GENEROS, RANGOS, ESTUDIOS, EDADES, GENEROS,
                                                                  RELACIONES, OCUPACIONES):
            perfil = {k: v for k, v in (("genero", gp), ("rango_edad", rango), ("nivel_educativo", est)) if v}
            smmh = {"edad": edad, **{k: v for k, v in (("genero", gs), ("relacion", rel), ("ocupacion", ocu)) if v}}
            obtenidas = {f["regla"] for f in incoherencias(perfil, smmh)}
            esperadas = referencia(gp, rango, est, edad, gs, rel, ocu)
            if obtenidas != esperadas:
                self.fail(f"{perfil} {smmh}: obtenidas {sorted(obtenidas)}, esperadas {sorted(esperadas)}")
            total += 1
            aceptadas += not obtenidas
            for regla in obtenidas:
                por_regla[regla] = por_regla.get(regla, 0) + 1
        self.assertEqual(total, 4 * 6 * 4 * len(EDADES) * 4 * 5 * 5)          # 192.000 combinaciones
        self.assertEqual(set(por_regla), {"P1", "C1", "C2", "C3", "C4", "R1", "R2", "R3", "R4", "R5"})   # todas saltan
        self.assertTrue(0 < aceptadas < total)

    def test_solo_perfil(self):
        for gp, rango, est in itertools.product(GENEROS, RANGOS, ESTUDIOS):
            perfil = {k: v for k, v in (("genero", gp), ("rango_edad", rango), ("nivel_educativo", est)) if v}
            reglas = {f["regla"] for f in incoherencias(perfil, None)}
            self.assertEqual(reglas, {"P1"} if (rango == "<18" and est == "Posgrado") else set(), perfil)


class RellenoDeLaPagina(unittest.TestCase):
    """Lo que la página rellena desde el perfil nunca deja el formulario de redes sin ninguna edad válida."""

    @staticmethod
    def relleno(perfil):   # igual que en web/index.html
        adulto = perfil.get("rango_edad") in ("26-35", "36-50", ">50")
        ocupacion = {"Secundaria o menos": None if adulto else "estudiante de secundaria",
                     "Grado universitario": "estudiante universitario",
                     "Posgrado": "estudiante universitario"}.get(perfil.get("nivel_educativo"))
        return {k: v for k, v in (("genero", perfil.get("genero")), ("ocupacion", ocupacion)) if v}

    def test_sin_callejones_sin_salida(self):
        for gp, rango, est in itertools.product(GENEROS, RANGOS, ESTUDIOS):
            perfil = {k: v for k, v in (("genero", gp), ("rango_edad", rango), ("nivel_educativo", est)) if v}
            if incoherencias(perfil, None):
                continue                                   # la página no deja empezar con ese perfil
            a, b = BANDAS.get(rango, (13, 90))
            validas = [e for e in range(a, b + 1) if not incoherencias(perfil, {"edad": e, **self.relleno(perfil)})]
            self.assertTrue(validas, f"{perfil}: ninguna edad válida con lo que rellena la página")

    def test_la_pagina_rellena_igual(self):
        html = (Path(__file__).resolve().parent.parent / "web" / "index.html").read_text(encoding="utf-8")
        self.assertIn('"Secundaria o menos": adulto ? null : "estudiante de secundaria"', html)
        self.assertIn('["26-35", "36-50", ">50"].includes(perfil.rango_edad)', html)


class CasosDeLasPruebas(unittest.TestCase):
    def test_tfmp8_edad_55_con_perfil_18_25(self):
        f = incoherencias({"genero": "Masculino", "rango_edad": "18-25"}, {"edad": 55, "genero": "Masculino"})
        self.assertEqual([x["regla"] for x in f], ["C1"])

    def test_tfmp9_jubilado_con_perfil_26_35(self):
        perfil = {"genero": "Masculino", "rango_edad": "26-35", "nivel_educativo": "Posgrado"}
        # con el género cambiado a «Prefiero no decirlo» y edad dentro del rango, «jubilado/a» ya no pasa
        f = incoherencias(perfil, {"edad": 30, "ocupacion": "jubilado/a", "relacion": "casado/a"})
        self.assertEqual([x["regla"] for x in f], ["R1"])
        # con el género distinto y 60 años (fuera de 26-35) salen C1 y C2; a los 60, «jubilado/a» ya encaja
        f = incoherencias(perfil, {"edad": 60, "genero": "Femenino", "ocupacion": "jubilado/a"})
        self.assertEqual(sorted(x["regla"] for x in f), ["C1", "C2"])

    def test_coherente_pasa(self):
        self.assertEqual(incoherencias({"genero": "Femenino", "rango_edad": "18-25", "nivel_educativo": "Grado universitario"},
                                       {"edad": 21, "genero": "Femenino", "relacion": "soltero/a",
                                        "ocupacion": "estudiante universitario"}), [])


if __name__ == "__main__":
    unittest.main()
