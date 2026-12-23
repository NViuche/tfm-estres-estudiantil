"""Tests de guardar_resultado sin tocar Supabase: la escritura se sustituye por una simulada."""
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from tfm_agente import guardado, herramientas  # noqa: E402
from tfm_agente.cifras import FiltroNoValido  # noqa: E402

DIMS = {"genero": {"Femenino": 1, "Masculino": 2, "Otro": 3, "No reportado": 4},
        "rango_edad": {"<18": 1, "18-25": 2, "26-35": 3, "36-50": 4, ">50": 5, "No reportado": 6},
        "nivel_educativo": {"Secundaria o menos": 1, "Grado universitario": 2, "Posgrado": 3, "No reportado": 4},
        "bloque": {}}
R7 = [1, 2, 0, 3, 1, 1, 2]


class Escritura:
    def __init__(self, devuelve=True):
        self.llamadas, self.devuelve = [], devuelve

    def __call__(self, sql, params):
        self.llamadas.append((sql, params))
        return self.devuelve


@mock.patch("tfm_agente.cifras._dimensiones", return_value=DIMS)
class Guardado(unittest.TestCase):
    def test_sin_consentimiento_no_escribe(self, _):
        for c in (False, None, "sí", 1):
            e = Escritura()
            r = guardado.guardar_resultado(R7, c, llamar=e)
            self.assertFalse(r["guardado"])
            self.assertEqual(e.llamadas, [])

    def test_guarda_con_consentimiento(self, _):
        e = Escritura()
        r = guardado.guardar_resultado(R7, True, 0.73456, "Femenino", "18-25", "Posgrado", llamar=e)
        self.assertTrue(r["guardado"])
        sql, params = e.llamadas[0]
        self.assertIn("tfm_agente.guardar_respuesta", sql)
        self.assertEqual(params, (10, 0.7346, "Femenino", "18-25", "Posgrado", True))

    def test_sin_perfil_queda_no_reportado(self, _):
        e = Escritura()
        guardado.guardar_resultado(R7, True, llamar=e)
        self.assertEqual(e.llamadas[0][1], (10, None, "No reportado", "No reportado", "No reportado", True))

    def test_rechaza_valores_fuera_de_rango(self, _):
        malos = [dict(respuestas=[1] * 6), dict(respuestas=[4, 0, 0, 0, 0, 0, 0]), dict(respuestas=[True] * 7),
                 dict(smmh_probabilidad=1.5), dict(smmh_probabilidad=-0.1), dict(smmh_probabilidad="0,5"),
                 dict(genero="Marciano"), dict(rango_edad="200")]
        for m in malos:
            e = Escritura()
            args = {"respuestas": R7, **m}
            with self.assertRaises(FiltroNoValido, msg=m):
                guardado.guardar_resultado(args.pop("respuestas"), True, llamar=e, **args)
            self.assertEqual(e.llamadas, [])

    def test_limite_diario(self, _):
        r = guardado.guardar_resultado(R7, True, llamar=Escritura(devuelve=False))
        self.assertFalse(r["guardado"])

    def test_error_de_base_de_datos_sin_detalles(self, _):
        def falla(sql, params):
            raise RuntimeError("permission denied for schema tfm_agente")
        r = guardado.guardar_resultado(R7, True, llamar=falla)
        self.assertFalse(r["guardado"])
        self.assertNotIn("tfm_agente", r["motivo"])

    def test_herramienta_del_chat_sin_consentimiento(self, _):
        with mock.patch.object(guardado, "llamar_funcion_escritura") as esc:
            r = herramientas.ejecutar("guardar_resultado", {"respuestas": R7, "consentimiento": False})
            self.assertFalse(r["guardado"])
            esc.assert_not_called()


class SoloChatWeb(unittest.TestCase):
    def test_el_mcp_no_expone_guardar(self):
        texto = (Path(__file__).resolve().parent.parent / "servidor_mcp.py").read_text(encoding="utf-8")
        self.assertNotIn("guardar", texto)
        self.assertNotIn("guardado", texto)


if __name__ == "__main__":
    unittest.main()
