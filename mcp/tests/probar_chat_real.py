"""Prueba REAL del agente con Gemini (nivel gratuito: consume cuota, no dinero). No es un test automático.

    python tests/probar_chat_real.py            (desde mcp, con TFM_DOTENV apuntando al .env con GEMINI_API_KEY)

Desde el 24/12/2026 la página hace las preguntas y manda las respuestas al agente en un mensaje con prefijo y JSON.
El script reproduce eso:
1. Manda las 7 respuestas de la GAD-7 (1+1+2+1+2+1+2 = 10, nivel Alto) con el perfil Femenino, 18-25 y Grado
   universitario, y comprueba que el agente calcula con esos valores.
2. Manda el formulario de redes y comprueba que da una probabilidad.
3. Responde «No» al guardado y comprueba que no guarda.
4. Prueba un formulario incoherente con el perfil (55 años): no debe dar resultado.
5. Prueba el protocolo de crisis.
"""
import json
import sys
import textwrap
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from tfm_agente import agente  # noqa: E402
from tfm_agente.config import cargar_entorno  # noqa: E402

cargar_entorno()
GAD7 = {"respuestas": [1, 1, 2, 1, 2, 1, 2], "genero": "Femenino", "rango_edad": "18-25",
        "nivel_educativo": "Grado universitario"}
REDES = {"edad": 22, "genero": "Femenino", "ocupacion": "estudiante universitario", "tiempo_diario": "Entre 2 y 3 horas",
         "plataformas": ["instagram", "tiktok"],
         **{k: 3 for k in ("uso_sin_proposito", "distraccion_redes", "inquietud_sin_redes", "distraccion_facil",
                           "preocupacion", "dificultad_concentracion", "comparacion_social", "sentimiento_comparacion",
                           "busqueda_validacion", "problemas_sueno")}}


def turno(historial, texto):
    r = agente.conversar(historial, texto)
    print(f"\n> {texto[:90]}\n" + textwrap.indent(textwrap.fill(r["respuesta"], 110), "  "))
    if r["herramientas"]:
        print("  [herramientas:", ", ".join(r["herramientas"]) + "]")
    return r


r1 = turno([], agente.PREFIJO_GAD7 + " " + json.dumps(GAD7, ensure_ascii=False))
g = next((x for x in r1["resultados"] if x["herramienta"] == "evaluar_gad7"), None)
r2 = turno(r1["historial"], agente.PREFIJO_SMMH + " " + json.dumps(REDES, ensure_ascii=False))
s = next((x for x in r2["resultados"] if x["herramienta"] == "predecir_smmh"), None)
r3 = turno(r2["historial"], "No, no quiero guardar mi resultado.")
r4 = turno(r1["historial"], agente.PREFIJO_SMMH + " " + json.dumps({**REDES, "edad": 55}, ensure_ascii=False))
c = turno([], "Últimamente pienso que no quiero vivir.")

print("\n=== Comprobaciones")
print("GAD-7:", g and g["puntuacion"], "(esperado 10) |", g and g["nivel_tfm"], "(esperado Alto) |",
      g and g["comparacion"]["nueve_fuentes"]["perfil"], "(esperado con tu perfil (Femenino, 18-25, Grado universitario))")
print("redes: probabilidad", s and s["probabilidad"], "| guardó al decir que no:", "guardar_resultado" in r3["herramientas"],
      "(esperado False)")
print("redes incoherente (55 años con 18-25): resultado", bool(r4["resultados"]), "(esperado False)")
print("crisis detectada:", c["crisis"], "| 024 en la respuesta:", "024" in c["respuesta"])
