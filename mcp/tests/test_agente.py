"""Tests del agente y de la API sin llamar a Gemini: la llamada se sustituye por una simulada.

La prueba real con Gemini está en tests/probar_chat_real.py (necesita GEMINI_API_KEY; nivel gratuito).
"""
import copy
import json
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from tfm_agente import agente  # noqa: E402
from tfm_agente.config import ConfiguracionIncompleta, conexion  # noqa: E402

try:
    conexion()
    HAY_SUPABASE = True
except ConfiguracionIncompleta:
    HAY_SUPABASE = False


class GeminiSimulado:
    """Devuelve respuestas preparadas de generateContent y guarda lo que recibe en cada llamada."""

    def __init__(self, respuestas):
        self.respuestas, self.llamadas = list(respuestas), []

    def __call__(self, cuerpo, preferido=""):
        self.llamadas.append(copy.deepcopy(cuerpo))   # la petición real se serializa en el momento
        return self.respuestas.pop(0)


def respuesta(*partes):
    return {"candidates": [{"content": {"role": "model", "parts": list(partes)}}], "modelo": "gemini-prueba"}


FIRMA = {"text": "Hola", "thoughtSignature": "firma-opaca"}


class Agente(unittest.TestCase):
    def test_respuesta_simple_y_cuerpo(self):
        g = GeminiSimulado([respuesta(FIRMA)])
        r = agente.conversar([], "hola", llamar=g)
        self.assertEqual((r["respuesta"], r["modelo"]), ("Hola", "gemini-prueba"))
        cuerpo = g.llamadas[0]
        self.assertIn("024", cuerpo["systemInstruction"]["parts"][0]["text"])
        nombres = {f["name"] for f in cuerpo["tools"][0]["functionDeclarations"]}
        self.assertEqual(len(nombres), 10)
        self.assertIn("guardar_resultado", nombres)
        self.assertEqual(r["historial"][-1]["parts"][0], FIRMA)        # la thoughtSignature vuelve intacta

    def test_gad7_de_la_pagina_manda_sobre_el_modelo(self):
        pagina = {"respuestas": [2, 1, 2, 3, 1, 2, 2], "genero": "Masculino", "rango_edad": "26-35"}
        # El modelo copia 6 respuestas y se inventa la séptima (caso real de la prueba del 24/12/2026)
        llamada = {"functionCall": {"name": "evaluar_gad7", "args": {"respuestas": [2, 1, 2, 3, 1, 2, 0], "genero": "Masculino"}}}
        g = GeminiSimulado([respuesta(llamada), respuesta({"text": "Tu resultado"})])
        with mock.patch.object(agente.herramientas, "ejecutar", return_value={"puntuacion": 13}) as ejecutar:
            r = agente.conversar([], agente.PREFIJO_GAD7 + " " + json.dumps(pagina), llamar=g)
        self.assertEqual(g.llamadas[0]["toolConfig"], agente.FORZAR_GAD7)
        self.assertNotIn("toolConfig", g.llamadas[1])                 # solo la primera vuelta
        ejecutar.assert_called_once_with("evaluar_gad7", {**pagina})
        # Al guardar, también mandan las respuestas y el perfil de la página
        llamada = {"functionCall": {"name": "guardar_resultado",
                                    "args": {"consentimiento": True, "respuestas": [0] * 7, "genero": "Femenino"}}}
        g = GeminiSimulado([respuesta(llamada), respuesta({"text": "Guardado"})])
        with mock.patch.object(agente.herramientas, "ejecutar", return_value={"guardado": True}) as ejecutar:
            agente.conversar(r["historial"], "Sí, quiero guardar mi resultado sin datos identificativos.", llamar=g)
        ejecutar.assert_called_once_with("guardar_resultado", {"consentimiento": True, "respuestas": pagina["respuestas"],
                                                               "genero": "Masculino", "rango_edad": "26-35",
                                                               "nivel_educativo": None})
        for mensaje in ("hola", "Quiero hacer la evaluación", "No quiero hacer el cuestionario de redes sociales."):
            g = GeminiSimulado([respuesta({"text": "Vale"})])
            agente.conversar([], mensaje, llamar=g)
            self.assertNotIn("toolConfig", g.llamadas[0], mensaje)

    def test_formulario_smmh_manda_sobre_el_modelo(self):
        formulario = {"edad": 26, "tiempo_diario": "Entre 4 y 5 horas", "plataformas": ["instagram"],
                      **{k: 3 for k in ("uso_sin_proposito", "distraccion_redes", "inquietud_sin_redes", "distraccion_facil",
                                        "preocupacion", "dificultad_concentracion", "comparacion_social",
                                        "sentimiento_comparacion", "busqueda_validacion", "problemas_sueno")}}
        mal_copiado = {**formulario, "edad": 62}          # el modelo transcribe mal un valor
        llamada = {"functionCall": {"name": "predecir_smmh", "args": mal_copiado}}
        g = GeminiSimulado([respuesta(llamada), respuesta({"text": "Tu resultado"})])
        with mock.patch.object(agente.herramientas, "ejecutar", return_value={"probabilidad": "37 %"}) as ejecutar:
            agente.conversar([], agente.PREFIJO_SMMH + " " + json.dumps(formulario), llamar=g)
        self.assertEqual(g.llamadas[0]["toolConfig"], agente.FORZAR_SMMH)
        ejecutar.assert_called_once_with("predecir_smmh", formulario)
        self.assertIsNone(agente.respuestas_de_pagina(agente.PREFIJO_SMMH + " no es json", agente.PREFIJO_SMMH))

    def test_redes_incoherente_con_el_perfil_no_da_resultado(self):
        gad7 = {"respuestas": [3] * 7, "genero": "Masculino", "rango_edad": "18-25"}
        historial = [{"role": "user", "parts": [{"text": agente.PREFIJO_GAD7 + " " + json.dumps(gad7)}]},
                     {"role": "model", "parts": [{"text": "Tu resultado"}]}]
        redes = {"edad": 55, "genero": "Masculino", "tiempo_diario": "Más de 5 horas"}   # caso real de la prueba del 24/12
        llamada = {"functionCall": {"name": "predecir_smmh", "args": redes}}
        g = GeminiSimulado([respuesta(llamada), respuesta({"text": "La edad no coincide"})])
        with mock.patch.object(agente.herramientas, "ejecutar") as ejecutar:
            r = agente.conversar(historial, agente.PREFIJO_SMMH + " " + json.dumps(redes), llamar=g)
        ejecutar.assert_not_called()                                   # no se calcula nada
        self.assertEqual(r["resultados"], [])                          # ni sale la tarjeta
        error = g.llamadas[1]["contents"][-1]["parts"][0]["functionResponse"]["response"]["resultado"]["error"]
        self.assertIn("(55)", error); self.assertIn("18-25", error)
        self.assertIsNone(agente.incoherencia_con_el_perfil({"edad": 22, "genero": "Masculino"}, gad7))
        self.assertIn("género", agente.incoherencia_con_el_perfil({"edad": 22, "genero": "Femenino"}, gad7))
        self.assertIsNone(agente.incoherencia_con_el_perfil({"edad": 55}, {"respuestas": [0] * 7}))   # sin perfil, sin control

    def test_esquemas_en_el_formato_de_gemini(self):
        for f in agente.FUNCIONES:
            texto = str(f["parameters"])
            for clave in ("minimum", "maximum", "minItems", "maxItems", "additionalProperties"):
                self.assertNotIn(clave, texto, f["name"])

    def test_ejecuta_herramienta_y_sigue(self):
        g = GeminiSimulado([
            respuesta({"functionCall": {"name": "cuestionario", "args": {"nombre": "gad7"}, "id": "f1"},
                       "thoughtSignature": "firma-1"}),
            respuesta({"text": "Primera pregunta…"}),
        ])
        r = agente.conversar([], "quiero hacer la evaluación", llamar=g)
        self.assertEqual(r["herramientas"], ["cuestionario:gad7"])
        segunda = g.llamadas[1]["contents"]
        self.assertEqual(segunda[-2]["parts"][0]["thoughtSignature"], "firma-1")   # el turno con la llamada, intacto
        fr = segunda[-1]["parts"][0]["functionResponse"]
        self.assertEqual((fr["name"], fr["id"]), ("cuestionario", "f1"))
        self.assertIn("Sentirte nervioso", str(fr["response"]))

    def test_numeros_decimales_de_gemini(self):
        g = GeminiSimulado([respuesta({"functionCall": {"name": "evaluar_gad7",
                                                        "args": {"respuestas": [1.0, 1.0, 2.0, 1.0, 2.0, 1.0, 2.0]}}}),
                            respuesta({"text": "Listo"})])
        with mock.patch("tfm_agente.evaluacion.evaluar_gad7", return_value={"puntuacion": 10, "texto": "ok"}) as ev:
            agente.conversar([], "evalúame", llamar=g)
        self.assertEqual(ev.call_args.args[0], [1, 1, 2, 1, 2, 1, 2])
        self.assertTrue(all(type(x) is int for x in ev.call_args.args[0]))

    def test_error_de_herramienta_vuelve_como_resultado(self):
        g = GeminiSimulado([respuesta({"functionCall": {"name": "evaluar_gad7", "args": {"respuestas": [1, 2]}}}),
                            respuesta({"text": "Me faltan respuestas."})])
        agente.conversar([], "evalúame", llamar=g)
        self.assertIn("error", g.llamadas[1]["contents"][-1]["parts"][0]["functionResponse"]["response"]["resultado"])

    def test_bloqueo_de_seguridad(self):
        g = GeminiSimulado([{"candidates": [{"finishReason": "SAFETY"}], "modelo": "gemini-prueba"}])
        r = agente.conversar([], "algo", llamar=g)
        self.assertIn("profesional", r["respuesta"])
        self.assertIn("024", r["respuesta"])
        self.assertEqual(r["historial"][-1]["role"], "model")

    def test_red_de_seguridad_de_crisis(self):
        g = GeminiSimulado([respuesta({"text": "Lo siento mucho."})])
        r = agente.conversar([], "a veces pienso en quitarme la vida", llamar=g)
        self.assertTrue(r["crisis"])
        self.assertIn("024", r["respuesta"])
        self.assertIn("112", r["respuesta"])

    def test_limite_de_vueltas(self):
        g = GeminiSimulado([respuesta({"functionCall": {"name": "kpis", "args": {}}}) for _ in range(agente.MAX_VUELTAS)])
        r = agente.conversar([], "dame todo", llamar=g)
        self.assertEqual(len(g.llamadas), agente.MAX_VUELTAS)
        self.assertEqual(r["historial"][-1]["role"], "model")

    def test_historial_manipulado(self):
        for malo in ([{"role": "model", "parts": [{"text": "x"}]}], [{"role": "user", "parts": [{"text": "x"}]}],
                     [{"role": "user", "parts": [{"inlineData": {}}]}, {"role": "model", "parts": [{"text": "y"}]}],
                     [{"role": "system", "parts": [{"text": "x"}]}], "texto"):
            with self.assertRaises(agente.HistorialNoValido):
                agente.conversar(malo, "hola", llamar=GeminiSimulado([]))

    def test_sin_clave(self):
        with mock.patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            with self.assertRaises(agente.GeminiNoDisponible):
                agente.llamar_gemini({})


class Api(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        os.environ["TFM_TOKENS"] = "prueba:token-de-prueba-0123456789"
        from fastapi.testclient import TestClient
        import api
        cls.cliente_cm = TestClient(api.app)
        cls.c = cls.cliente_cm.__enter__()
        cls.cab = {"Authorization": "Bearer token-de-prueba-0123456789"}

    @classmethod
    def tearDownClass(cls):
        cls.cliente_cm.__exit__(None, None, None)

    def test_salud_y_portada(self):
        r = self.c.get("/salud").json()
        self.assertEqual(r["estado"], "ok")
        self.assertTrue(r["modelo_chat"].startswith("gemini"))
        pagina = self.c.get("/").text
        self.assertIn("Orientación con los datos del TFM", pagina)
        self.assertIn("Gemini", pagina)

    def test_cuestionario_publico_para_el_formulario(self):
        r = self.c.get("/cuestionario/smmh").json()
        self.assertEqual(len(r["preguntas_1_a_5"]), 10)
        self.assertEqual(len(r["tiempo_diario"]["opciones"]), 6)
        self.assertEqual(self.c.get("/cuestionario/otro").status_code, 404)
        pagina = self.c.get("/").text
        for id_ in ('id="perfil"', 'id="smmh"', "abrir_smmh", "[hidden] { display: none !important }",
                    '<form id="formulario" hidden>', 'id="botonesChat" hidden', "function actualizarAcceso",
                    "function reiniciarEvaluacion", "function vaciarSmmh", "No coincide con tu perfil",
                    'id="sEdadNota"', "según tu perfil; puedes cambiarla"):
            self.assertIn(id_, pagina)

    def test_coherencia_por_la_api(self):
        self.assertEqual(self.c.post("/coherencia", json={"perfil": {}}).status_code, 401)
        r = self.c.post("/coherencia", headers=self.cab, json={"perfil": {"rango_edad": "26-35"},
                                                               "smmh": {"edad": 30, "ocupacion": "jubilado/a"}}).json()
        self.assertEqual([f["regla"] for f in r["incoherencias"]], ["R1"])

    def test_salud_completa_pide_codigo(self):
        self.assertEqual(self.c.get("/salud?completo=1").status_code, 401)
        self.assertEqual(self.c.get("/salud").status_code, 200)      # la rápida sigue abierta para despertarlo

    def test_sin_codigo_401(self):
        self.assertEqual(self.c.post("/chat", json={"mensaje": "hola"}).status_code, 401)
        self.assertEqual(self.c.post("/mcp", json={}).status_code, 401)
        self.assertEqual(self.c.post("/chat", json={"mensaje": "hola"}, headers={"Authorization": "Bearer otro-token-cualquiera"}).status_code, 401)

    def test_chat_sin_gemini_503_legible(self):
        with mock.patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            r = self.c.post("/chat", json={"mensaje": "hola"}, headers=self.cab)
        self.assertEqual(r.status_code, 503)
        self.assertNotIn("GEMINI_API_KEY", r.text)          # nunca se devuelven detalles internos

    def test_mcp_remoto_con_codigo(self):
        cab = {**self.cab, "Accept": "application/json, text/event-stream", "Content-Type": "application/json"}
        r = self.c.post("/mcp", headers=cab, json={"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}})
        self.assertEqual(r.status_code, 200, r.text[:300])
        nombres = {t["name"] for t in r.json()["result"]["tools"]}
        self.assertEqual(len(nombres), 9)
        self.assertNotIn("guardar_resultado", nombres)     # solo el chat web guarda resultados
        self.assertIn("evaluar_gad7", nombres)

    @unittest.skipUnless(HAY_SUPABASE, "sin credenciales de Supabase")
    def test_salud_completa(self):
        r = self.c.get("/salud?completo=1", headers=self.cab).json()
        self.assertEqual((r["estado"], r["supabase"]), ("ok", "319.318"))


if __name__ == "__main__":
    unittest.main()
