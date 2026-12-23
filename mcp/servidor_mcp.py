"""Servidor MCP del TFM: cifras oficiales y evaluación orientativa del estudiante (especificación v2).

Herramientas (todas de solo lectura: no escriben en ningún sitio):
  cifras:      kpis, cifra_oficial, prevalencia_estres, metricas_modelos, calidad_dato, ficha_dataset
  evaluación:  cuestionario, evaluar_gad7, predecir_smmh

En local (Claude Code / Claude Desktop, por stdio):
    python servidor_mcp.py
Más adelante se montará en la API FastAPI de Render, en /mcp, con token.
"""
from mcp.server.mcpserver import MCPServer   # SDK oficial de MCP v2 (FastMCP pasó a llamarse MCPServer)
from mcp.types import ToolAnnotations

from tfm_agente import cifras, evaluacion
from tfm_agente.cifras import FiltroNoValido
from tfm_agente.db import SupabaseNoDisponible

SOLO_LECTURA = ToolAnnotations(readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False)

mcp = MCPServer(
    "tfm-estres-estudiantil",
    instructions=(
        "TFM «Análisis multidimensional del estrés estudiantil» (INESDI y UNIE). Dos usos:\n"
        "1) CIFRAS: usa siempre estas herramientas para dar cifras del proyecto y copia sus valores tal cual, con coma "
        "decimal; no recalcules ni redondees. El TFM mide estrés en tres niveles (Bajo, Moderado, Alto), no burnout.\n"
        "2) EVALUACIÓN ORIENTATIVA de un estudiante: pide el cuestionario con `cuestionario`, haz las preguntas de una en "
        "una con sus opciones, y al terminar llama a `evaluar_gad7` (indicador principal) y, si la persona quiere, a "
        "`predecir_smmh` (segundo indicador). Presenta el resultado como orientación, nunca como diagnóstico, y muestra "
        "siempre el aviso que devuelven. No hables de «porcentaje de burnout». No des consejos médicos.\n"
        "PROTOCOLO DE CRISIS: si la persona expresa riesgo (autolesión, ideas de suicidio, crisis), detén la evaluación, "
        "responde con calma y dale los recursos: 024 (atención a la conducta suicida) y 112 (emergencias)."
    ),
)


def _seguro(funcion, **kwargs) -> dict:
    """Errores esperables como respuesta legible, nunca con datos de conexión."""
    try:
        return funcion(**kwargs)
    except FiltroNoValido as x:
        return {"error": str(x)}
    except SupabaseNoDisponible as x:
        return {"error": str(x)}


# ---------------------------------------------------------------- cifras

@mcp.tool(annotations=SOLO_LECTURA)
def kpis() -> dict:
    """Los 6 KPIs oficiales del TFM con su valor redondeado y su definición. El KPI 3 es un indicador ilustrativo."""
    return _seguro(cifras.kpis)


@mcp.tool(annotations=SOLO_LECTURA)
def cifra_oficial(tema: str | None = None) -> dict:
    """Cifras oficiales del proyecto (cifras.md) con su explicación.

    tema: ámbito o palabra clave, por ejemplo «Datos», «Calidad», «Modelos», «KPIs», «Power BI», «API pública»,
    «7.446» o «duplicados». Sin tema devuelve todas.
    """
    return _seguro(cifras.cifra_oficial, tema=tema)


@mcp.tool(annotations=SOLO_LECTURA)
def prevalencia_estres(bloque: str | None = None, genero: str | None = None, rango_edad: str | None = None,
                       nivel_educativo: str | None = None, incluir_sinteticos: bool = False,
                       dataset: str | None = None) -> dict:
    """Porcentaje de estrés Bajo, Moderado y Alto en los registros del TFM, con filtros opcionales.

    bloque: «Factores internos», «Hábitos digitales», «Percepción emocional» o «Validación psicológica» (o 1-4).
    genero: «Femenino», «Masculino», «Otro» o «No reportado» (admite «mujer», «hombre»).
    rango_edad: «<18», «18-25», «26-35», «36-50», «>50» o «No reportado».
    nivel_educativo: «Secundaria o menos», «Grado universitario», «Posgrado» o «No reportado».
    incluir_sinteticos: por defecto solo las 9 fuentes reales; True añade los 3 datasets sintéticos
    (la cifra oficial de 7.446 mujeres de 18-25 con estrés Alto cuenta todas las fuentes).
    dataset: limita a una sola fuente (nombre aproximado, por ejemplo «DASS» o «GAD-7»).
    Devuelve n, porcentajes, las fuentes que aportan registros y avisos (muestra pequeña, una fuente dominante).
    """
    return _seguro(cifras.prevalencia_estres, bloque=bloque, genero=genero, rango_edad=rango_edad,
                   nivel_educativo=nivel_educativo, incluir_sinteticos=incluir_sinteticos, dataset=dataset)


@mcp.tool(annotations=SOLO_LECTURA)
def metricas_modelos(dataset: str | None = None, solo_mejor: bool = True) -> dict:
    """Métricas de los modelos predictivos (AUC, F1, exactitud, protocolo, n) y sus alertas.

    dataset: nombre aproximado de la fuente (por ejemplo «DASS», «Dreaddit», «SMMH»).
    solo_mejor: True (por defecto) devuelve solo el mejor modelo de cada fuente.
    """
    return _seguro(cifras.metricas_modelos, dataset=dataset, solo_mejor=solo_mejor)


@mcp.tool(annotations=SOLO_LECTURA)
def calidad_dato(dataset: str | None = None, estado: str | None = None) -> dict:
    """Reglas de calidad del dato (49) y controles (17), con su resultado.

    dataset: nombre aproximado de la fuente. estado: «OK», «AVISO» o «ERROR».
    """
    return _seguro(cifras.calidad_dato, dataset=dataset, estado=estado)


@mcp.tool(annotations=SOLO_LECTURA)
def ficha_dataset(nombre: str) -> dict:
    """Ficha de un dataset: bloque, fuente, filas, columnas, uso en el modelado, variable original y cómo se
    convirtió a Bajo/Moderado/Alto, su mejor modelo y sus avisos de calidad. Admite nombres aproximados."""
    return _seguro(cifras.ficha_dataset, nombre=nombre)


# ---------------------------------------------------------------- evaluación orientativa

@mcp.tool(annotations=SOLO_LECTURA)
def cuestionario(nombre: str = "gad7") -> dict:
    """Preguntas y opciones de respuesta para la evaluación orientativa.

    nombre: «gad7» (7 preguntas de ansiedad, indicador principal) o «smmh» (cuestionario de redes sociales, segundo
    indicador). Haz las preguntas de una en una y muestra las opciones.
    """
    return _seguro(evaluacion.cuestionario, nombre=nombre)


@mcp.tool(annotations=SOLO_LECTURA)
def evaluar_gad7(respuestas: list[int], genero: str | None = None, rango_edad: str | None = None,
                 nivel_educativo: str | None = None) -> dict:
    """Puntúa la GAD-7 y compara al estudiante con el TFM. Orientación, no diagnóstico; muestra siempre el aviso.

    respuestas: las 7 respuestas en orden, cada una de 0 a 3 (0 Nunca, 1 Varios días, 2 Más de la mitad de los días,
    3 Casi todos los días). genero, rango_edad y nivel_educativo (opcionales) afinan la comparación.
    Devuelve la puntuación (0-21), la gravedad de la escala, el nivel del TFM (0-4 Bajo, 5-9 Moderado, 10-21 Alto),
    el percentil en la fuente GAD-7 del TFM y el % de nivel Alto en esa fuente y en las 9 fuentes reales.
    """
    return _seguro(evaluacion.evaluar_gad7, respuestas=respuestas, genero=genero, rango_edad=rango_edad,
                   nivel_educativo=nivel_educativo)


@mcp.tool(annotations=SOLO_LECTURA)
def predecir_smmh(edad: int, tiempo_diario: str, uso_sin_proposito: int, distraccion_redes: int,
                  inquietud_sin_redes: int, distraccion_facil: int, preocupacion: int, dificultad_concentracion: int,
                  comparacion_social: int, sentimiento_comparacion: int, busqueda_validacion: int,
                  problemas_sueno: int, plataformas: list[str] | None = None, genero: str | None = None,
                  relacion: str | None = None, ocupacion: str | None = None) -> dict:
    """Segundo indicador: probabilidad de sentirse deprimido/a o decaído/a con frecuencia (4-5 sobre 5) según el
    modelo Random Forest del TFM entrenado con la encuesta de redes sociales SMMH (AUC 0,797, n = 481).
    Orientación, no diagnóstico; muestra siempre el aviso.

    Las preguntas están en cuestionario("smmh"). Las 10 preguntas van de 1 a 5. tiempo_diario: «Menos de 1 hora»,
    «Entre 1 y 2 horas» … «Más de 5 horas». plataformas: youtube, facebook, instagram, discord, snapchat, pinterest,
    twitter, reddit, tiktok.
    """
    respuestas = {k: v for k, v in locals().items()}
    from tfm_agente import smmh   # scikit-learn solo se carga si se usa esta herramienta
    return _seguro(smmh.predecir_smmh, respuestas=respuestas)


if __name__ == "__main__":
    mcp.run()
