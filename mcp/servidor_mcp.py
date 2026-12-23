"""Servidor MCP del TFM con las 6 herramientas de cifras (solo lectura).

En local (Claude Code / Claude Desktop, por stdio):
    python servidor_mcp.py
Más adelante se montará en la API FastAPI de Render, en /mcp, con token.
"""
from mcp.server.mcpserver import MCPServer   # SDK oficial de MCP v2 (FastMCP pasó a llamarse MCPServer)
from mcp.types import ToolAnnotations

from tfm_agente import cifras
from tfm_agente.cifras import FiltroNoValido
from tfm_agente.db import SupabaseNoDisponible

SOLO_LECTURA = ToolAnnotations(readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False)

mcp = MCPServer(
    "tfm-estres-estudiantil",
    instructions=(
        "Cifras oficiales del TFM «Análisis multidimensional del estrés estudiantil» (INESDI y UNIE), leídas de Supabase "
        "en solo lectura. Usa siempre estas herramientas para dar cifras del proyecto y copia sus valores tal cual, con "
        "coma decimal: no recalcules ni redondees. El TFM mide estrés en tres niveles (Bajo, Moderado, Alto), no burnout."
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
                       nivel_educativo: str | None = None, incluir_sinteticos: bool = False) -> dict:
    """Porcentaje de estrés Bajo, Moderado y Alto en los registros del TFM, con filtros opcionales.

    bloque: «Factores internos», «Hábitos digitales», «Percepción emocional» o «Validación psicológica» (o 1-4).
    genero: «Femenino», «Masculino», «Otro» o «No reportado» (admite «mujer», «hombre»).
    rango_edad: «<18», «18-25», «26-35», «36-50», «>50» o «No reportado».
    nivel_educativo: «Secundaria o menos», «Grado universitario», «Posgrado» o «No reportado».
    incluir_sinteticos: por defecto solo las 9 fuentes reales; True añade los 3 datasets sintéticos.
    Devuelve n, porcentajes, las fuentes que aportan registros y avisos (muestra pequeña, una fuente dominante).
    """
    return _seguro(cifras.prevalencia_estres, bloque=bloque, genero=genero, rango_edad=rango_edad,
                   nivel_educativo=nivel_educativo, incluir_sinteticos=incluir_sinteticos)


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


if __name__ == "__main__":
    mcp.run()
