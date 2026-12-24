"""API del agente interactivo y MCP del TFM (FastAPI, para Render).

    /         página del chat (web/index.html)
    /salud    comprobación para Render y para la tarea que lo mantiene despierto (abierta; ?completo=1 consulta
              Supabase y carga el modelo, y por eso pide código de acceso)
    /chat     agente con Gemini, nivel gratuito (POST, con código de acceso)
    /mcp      servidor MCP remoto (con código de acceso)

En local:  uvicorn api:app --port 8011     (desde la carpeta mcp, con TFM_DOTENV apuntando al .env privado)
Tres detalles aprendidos en championship-app: MCPServer y no FastMCP; el gestor del MCP arranca en el lifespan; y en
Render hay que permitir RENDER_EXTERNAL_HOSTNAME o el MCP responde 421.
"""
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse
from mcp.server.transport_security import TransportSecuritySettings
from pydantic import BaseModel, Field
from starlette.middleware.base import BaseHTTPMiddleware

from servidor_mcp import mcp
from tfm_agente import acceso
from tfm_agente.config import ConfiguracionIncompleta, cargar_entorno, conexion

cargar_entorno()
VERSION = "fase 3"
WEB = Path(__file__).parent / "web"


class PideToken(BaseHTTPMiddleware):
    """Protege /mcp: sin código de acceso válido, 401."""

    async def dispatch(self, request, call_next):
        if request.url.path.startswith("/mcp"):
            persona, error = acceso.quien(request.headers.get("authorization"))
            if error:
                return JSONResponse(status_code=401, content={"error": error})
            if not acceso.dentro_del_limite(persona, "mcp"):
                return JSONResponse(status_code=429, content={"error": "Demasiadas peticiones. Prueba dentro de un rato."})
        return await call_next(request)


app_mcp = mcp.streamable_http_app(
    stateless_http=True,   # sin sesiones en memoria: Render gratis se duerme y las perdería
    json_response=True,
    transport_security=TransportSecuritySettings(
        allowed_hosts=["localhost:*", "127.0.0.1:*", "testserver", os.environ.get("RENDER_EXTERNAL_HOSTNAME", "localhost")]),
)
app_mcp.add_middleware(PideToken)


@asynccontextmanager
async def arranque(app):
    async with mcp.session_manager.run():    # sin esto, el MCP falla con «Task group is not initialized»
        yield


app = FastAPI(title="TFM · estrés estudiantil: agente y MCP", version=VERSION, lifespan=arranque,
              docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/salud")
def salud(request: Request, completo: bool = False):
    from tfm_agente import agente
    if completo:
        # La comprobación completa consulta Supabase: con código, para que nadie la llame en bucle y gaste el plan gratuito
        persona, error = acceso.quien(request.headers.get("authorization"))
        if error:
            return JSONResponse(status_code=401, content={"error": error})
        if not acceso.dentro_del_limite(persona, "mcp"):
            return JSONResponse(status_code=429, content={"error": "Demasiadas comprobaciones seguidas. Prueba dentro de un rato."})
    estado = {"estado": "ok", "version": VERSION,
              "modelo_chat": os.environ.get("GEMINI_MODEL") or agente.MODELO_POR_DEFECTO,
              "chat_configurado": bool(os.environ.get("GEMINI_API_KEY")), "tokens_configurados": len(acceso._tokens())}
    if completo:
        try:
            conexion()
            from tfm_agente import cifras
            estado["supabase"] = cifras.prevalencia_estres()["n_total"]
            from tfm_agente import smmh
            smmh._modelo()
            estado["modelo_smmh"] = "cargado"
        except ConfiguracionIncompleta as x:
            estado.update(estado="incompleto", detalle=str(x))
        except Exception as x:  # noqa: BLE001 - /salud informa, nunca rompe
            estado.update(estado="error", detalle=type(x).__name__)
    return estado


class PeticionChat(BaseModel):
    mensaje: str = Field(max_length=2000)
    historial: list | None = None


@app.post("/chat")
def chat(peticion: PeticionChat, request: Request):
    persona, error = acceso.quien(request.headers.get("authorization"))
    if error:
        return JSONResponse(status_code=401, content={"error": error})
    if not acceso.dentro_del_limite(persona, "chat"):
        return JSONResponse(status_code=429, content={"error": "Has enviado muchos mensajes seguidos. Prueba dentro de un rato."})
    from tfm_agente import agente
    try:
        return agente.conversar(peticion.historial, peticion.mensaje)
    except agente.HistorialNoValido as x:
        return JSONResponse(status_code=400, content={"error": str(x)})
    except agente.GeminiNoDisponible as x:
        mensaje = ("El asistente ha llegado al límite de uso gratuito por ahora. Prueba en un minuto." if x.limite else
                   "El asistente no está disponible en este momento. Prueba en un rato.")
        return JSONResponse(status_code=503, content={"error": mensaje})
    except Exception as x:  # noqa: BLE001 - nunca se devuelven detalles internos ni credenciales
        return JSONResponse(status_code=503, content={"error": "El asistente no está disponible en este momento. "
                                                               "Prueba en un rato.", "tipo": type(x).__name__})


class PeticionCoherencia(BaseModel):
    perfil: dict | None = None
    smmh: dict | None = None


@app.post("/coherencia")
def comprobar_coherencia(peticion: PeticionCoherencia, request: Request):
    """Contradicciones entre el perfil y el cuestionario de redes (reglas en tfm_agente/coherencia.py)."""
    _, error = acceso.quien(request.headers.get("authorization"))
    if error:
        return JSONResponse(status_code=401, content={"error": error})
    from tfm_agente import coherencia
    return {"incoherencias": coherencia.incoherencias(peticion.perfil, peticion.smmh)}


@app.get("/cuestionario/{nombre}")
def ver_cuestionario(nombre: str):
    """Textos de un cuestionario (públicos, sin datos): la página arma con ellos el formulario de redes."""
    from tfm_agente import evaluacion
    from tfm_agente.cifras import FiltroNoValido
    try:
        return evaluacion.cuestionario(nombre)
    except FiltroNoValido as x:
        return JSONResponse(status_code=404, content={"error": str(x)})


@app.get("/")
def portada():
    return FileResponse(WEB / "index.html", media_type="text/html; charset=utf-8")


app.mount("/", app_mcp)   # la ÚLTIMA línea: si va antes, /salud y /chat dan 404
