"""Coherencia entre el perfil (GAD-7) y el cuestionario de redes (SMMH).

Las reglas están solo aquí: la página las consulta (POST /coherencia) antes de empezar y antes de calcular, y el agente
las vuelve a aplicar antes de llamar al modelo SMMH. Si algo no cuadra, no se calcula.

Reglas (decididas con Nicolas el 24/12/2026, tras las pruebas tfmp5-tfmp9):
  Perfil por sí solo
    P1. Menor de 18 con Posgrado.
  Perfil frente al cuestionario de redes
    C1. La edad no está en el rango de edad del perfil.
    C2. El género no coincide con el del perfil (si los dos se dieron; la página lo copia del perfil y lo bloquea).
    C3. «Estudiante de secundaria» con estudios de Grado universitario o Posgrado en el perfil.
    C4. «Estudiante universitario» con estudios de Secundaria o menos en el perfil.
  Cuestionario de redes por sí solo (edad frente a ocupación, relación y estudios)
    R1. Jubilado/a con menos de 40 años.
    R2. Estudiante universitario o trabajador/a asalariado/a con menos de 16 años.
    R3. Estudiante de secundaria con más de 25 años.
    R4. Casado/a o divorciado/a con menos de 18 años.
    R5. Posgrado (perfil) con menos de 21 años, o Grado universitario con menos de 17.
Los umbrales son de plausibilidad, no legales: el cuestionario es orientativo y solo busca cazar contradicciones claras.
"""
from .formato import normalizar

BANDAS_EDAD = {"<18": (13, 17), "18-25": (18, 25), "26-35": (26, 35), "36-50": (36, 50), ">50": (51, 90)}

# Valores de la página (y sinónimos) -> valor canónico
_OCUPACION = {"estudiante universitario": "universitario", "estudiante universitaria": "universitario",
              "estudiante de secundaria": "secundaria", "trabajador/a asalariado/a": "trabajador",
              "trabajador asalariado": "trabajador", "trabajadora asalariada": "trabajador",
              "jubilado/a": "jubilado", "jubilado": "jubilado", "jubilada": "jubilado"}
_RELACION = {"soltero/a": "soltero", "soltero": "soltero", "soltera": "soltero", "en pareja": "pareja",
             "casado/a": "casado", "casado": "casado", "casada": "casado",
             "divorciado/a": "divorciado", "divorciado": "divorciado", "divorciada": "divorciado"}
_ESTUDIOS = {"secundaria o menos": "secundaria", "secundaria": "secundaria", "grado universitario": "grado",
             "grado": "grado", "posgrado": "posgrado"}


def _canon(valor, tabla: dict):
    return tabla.get(normalizar(valor)) if valor else None


def incoherencias(perfil: dict | None, smmh: dict | None = None) -> list[dict]:
    """Lista de contradicciones [{"campo", "regla", "mensaje"}]; vacía si todo cuadra."""
    p, s = perfil or {}, smmh or {}
    rango, genero_p = p.get("rango_edad") or None, p.get("genero") or None
    estudios = _canon(p.get("nivel_educativo"), _ESTUDIOS)
    edad = s.get("edad") if isinstance(s.get("edad"), int) and not isinstance(s.get("edad"), bool) else None
    genero_s = s.get("genero") or None
    ocupacion, relacion = _canon(s.get("ocupacion"), _OCUPACION), _canon(s.get("relacion"), _RELACION)
    fallos = []

    def fallo(campo, regla, mensaje):
        fallos.append({"campo": campo, "regla": regla, "mensaje": mensaje})

    if rango == "<18" and estudios == "posgrado":
        fallo("nivel_educativo", "P1", "en el perfil, con menos de 18 años no se puede estar en un posgrado")
    if not s:
        return fallos

    banda = BANDAS_EDAD.get(rango or "")
    if banda and edad is not None and not banda[0] <= edad <= banda[1]:
        fallo("edad", "C1", f"la edad ({edad}) no está en el rango de edad del perfil ({rango})")
    if genero_p and genero_s and genero_p != genero_s:
        fallo("genero", "C2", f"el género ({genero_s}) no coincide con el del perfil ({genero_p})")
    if ocupacion == "secundaria" and estudios in ("grado", "posgrado"):
        fallo("ocupacion", "C3", f"«estudiante de secundaria» no encaja con los estudios del perfil ({p['nivel_educativo']})")
    if ocupacion == "universitario" and estudios == "secundaria":
        fallo("ocupacion", "C4", "«estudiante universitario» no encaja con los estudios del perfil (Secundaria o menos)")
    if edad is not None:
        if ocupacion == "jubilado" and edad < 40:
            fallo("ocupacion", "R1", f"«jubilado/a» no encaja con la edad ({edad})")
        if ocupacion in ("universitario", "trabajador") and edad < 16:
            fallo("ocupacion", "R2", f"esa ocupación no encaja con la edad ({edad})")
        if ocupacion == "secundaria" and edad > 25:
            fallo("ocupacion", "R3", f"«estudiante de secundaria» no encaja con la edad ({edad})")
        if relacion in ("casado", "divorciado") and edad < 18:
            fallo("relacion", "R4", f"esa situación sentimental no encaja con la edad ({edad})")
        if (estudios == "posgrado" and edad < 21) or (estudios == "grado" and edad < 17):
            fallo("edad", "R5", f"la edad ({edad}) no encaja con los estudios del perfil ({p['nivel_educativo']})")
    return fallos


def mensaje(fallos: list[dict]) -> str | None:
    if not fallos:
        return None
    return ("No coincide con tu perfil: " + "; ".join(f["mensaje"] for f in fallos)
            + ". Corrígelo o empieza una evaluación nueva.")
