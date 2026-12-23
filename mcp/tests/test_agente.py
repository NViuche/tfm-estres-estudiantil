"""Tests del agente y de la API sin gastar crédito: el cliente de Anthropic se sustituye por uno simulado.

La prueba real con Claude Haiku 5.5 está en tests/probar_chat_real.py (necesita ANTHROPIC_API_KEY y cuesta céntimos).
"""
import copy
import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from tfm_agente import agente  # noqa: E402
from tfm_agente.config import ConfiguracionIncompleta, conexion  # noqa: E402

try:
    conexion()
    HAY_SUPABASE = True
except ConfiguracionIncompleta:
    HAY_SUPABASE = False


class _Respuesta:
    def __init__(self, stop_reason, contenido):
        self.stop_reason, self._contenido = stop_reason, contenido

    def to_dict(self):
        return {"content": self._contenido}


class ClienteSimulado:
    """Devuelve respuestas preparadas y guarda lo que recibe en cada llamada."""

    def __init__(self, respuestas):
        self.respuestas, self.llamadas = list(respuestas), []
        self.messages = self

    def create(self, **kwargs):
        self.llamadas.append(copy.deepcopy(kwargs))   # el SDK real serializa la petición en el momento
        return self.respuestas.pop(0)


PENSAMIENTO = {"type": "thinking", "thinking": "", "signature": "firma-opaca"}


class Agente(unittest.TestCase):
    def test_respuesta_simple_y_parametros(self):
        c = ClienteSimulado([_Respuesta("end_turn", [PENSAMIENTO, {"type": "text", "text": "Hola"}])])
        r = agente.conversar([], "hola", cliente=c)
        self.assertEqual(r["respuesta"], "Hola")
        kw = c.llamadas[0]
        self.assertEqual(kw["model"], "claude-haiku-5-5")
        self.assertNotIn("temperature", kw)                       # Haiku 5.5 no admite parámetros de muestreo
        self.assertEqual(r["historial"][-1]["content"][0], PENSAMIENTO)   # el razonamiento vuelve intacto

    def test_ejecuta_herramienta_y_sigue(self):
        c = ClienteSimulado([
            _Respuesta("tool_use", [PENSAMIENTO, {"type": "tool_use", "id": "t1", "name": "cuestionario", "input": {"nombre": "gad7"}}]),
            _Respuesta("end_turn", [{"type": "text", "text": "Primera pregunta…"}]),
        ])
        r = agente.conversar([], "quiero hacer la evaluación", cliente=c)
        self.assertEqual(r["herramientas"], ["cuestionario:gad7"])
        segunda = c.llamadas[1]["messages"]
        self.assertEqual(segunda[-2]["content"][0], PENSAMIENTO)  # el turno con la llamada se reenvía sin tocar
        resultado = segunda[-1]["content"][0]
        self.assertEqual((resultado["type"], resultado["tool_use_id"]), ("tool_result", "t1"))
        self.assertIn("Sentirte nervioso", resultado["content"])

    def test_error_de_herramienta_se_marca(self):
        c = ClienteSimulado([
            _Respuesta("tool_use", [{"type": "tool_use", "id": "t1", "name": "evaluar_gad7", "input": {"respuestas": [1, 2]}}]),
            _Respuesta("end_turn", [{"type": "text", "text": "Me faltan respuestas."}]),
        ])
        agente.conversar([], "evalúame", cliente=c)
        self.assertTrue(c.llamadas[1]["messages"][-1]["content"][0]["is_error"])

    def test_rechazo(self):
        c = ClienteSimulado([_Respuesta("refusal", [])])
        r = agente.conversar([], "algo", cliente=c)
        self.assertIn("profesional", r["respuesta"])
        self.assertEqual(r["historial"][-1]["role"], "assistant")

    def test_red_de_seguridad_de_crisis(self):
        c = ClienteSimulado([_Respuesta("end_turn", [{"type": "text", "text": "Lo siento mucho."}])])
        r = agente.conversar([], "a veces pienso en quitarme la vida", cliente=c)
        self.assertTrue(r["crisis"])
        self.assertIn("024", r["respuesta"])
        self.assertIn("112", r["respuesta"])

    def test_limite_de_vueltas(self):
        llamada = {"type": "tool_use", "id": "t", "name": "kpis", "input": {}}
        c = ClienteSimulado([_Respuesta("tool_use", [dict(llamada, id=f"t{i}")]) for i in range(agente.MAX_VUELTAS)])
        r = agente.conversar([], "dame todo", cliente=c)
        self.assertEqual(len(c.llamadas), agente.MAX_VUELTAS)
        self.assertEqual(r["historial"][-1]["role"], "assistant")

    def test_historial_manipulado(self):
        for malo in ([{"role": "assistant", "content": "x"}], [{"role": "user", "content": "x"}],
                     [{"role": "user", "content": [{"type": "image"}]}, {"role": "assistant", "content": "y"}], "texto"):
            with self.assertRaises(agente.HistorialNoValido):
                agente.conversar(malo, "hola", cliente=ClienteSimulado([]))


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
        r = self.c.get("/salud")
        self.assertEqual((r.status_code, r.json()["estado"]), (200, "ok"))
        self.assertIn("Orientación con los datos del TFM", self.c.get("/").text)

    def test_sin_codigo_401(self):
        self.assertEqual(self.c.post("/chat", json={"mensaje": "hola"}).status_code, 401)
        self.assertEqual(self.c.post("/mcp", json={}).status_code, 401)
        self.assertEqual(self.c.post("/chat", json={"mensaje": "hola"}, headers={"Authorization": "Bearer otro-token-cualquiera"}).status_code, 401)

    def test_mcp_remoto_con_codigo(self):
        cab = {**self.cab, "Accept": "application/json, text/event-stream", "Content-Type": "application/json"}
        r = self.c.post("/mcp", headers=cab, json={"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}})
        self.assertEqual(r.status_code, 200, r.text[:300])
        nombres = {t["name"] for t in r.json()["result"]["tools"]}
        self.assertEqual(len(nombres), 9)
        self.assertIn("evaluar_gad7", nombres)

    @unittest.skipUnless(HAY_SUPABASE, "sin credenciales de Supabase")
    def test_salud_completa(self):
        r = self.c.get("/salud?completo=1").json()
        self.assertEqual((r["estado"], r["supabase"]), ("ok", "319.318"))


if __name__ == "__main__":
    unittest.main()
