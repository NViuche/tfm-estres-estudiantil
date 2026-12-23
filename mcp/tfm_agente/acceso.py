"""Acceso con un token por persona y límite de peticiones (en memoria).

TFM_TOKENS = "nicolas:<token>;obed:<token>;tribunal:<token>"   (secreto de Render; nunca en el repositorio)
Para revocar a alguien basta con quitar su par de la variable y reiniciar el servicio.
"""
import os
import secrets
import threading
import time
from collections import defaultdict, deque

LIMITE_CHAT = 40            # mensajes de chat por persona y ventana
LIMITE_MCP = 200            # llamadas al MCP por persona y ventana
VENTANA_SEGUNDOS = 3600
_lock = threading.Lock()
_uso: dict[tuple[str, str], deque] = defaultdict(deque)


def _tokens() -> dict[str, str]:
    pares = {}
    for trozo in os.environ.get("TFM_TOKENS", "").split(";"):
        nombre, _, token = trozo.strip().partition(":")
        if nombre and len(token) >= 16:
            pares[token.strip()] = nombre.strip()
    return pares


def quien(cabecera: str | None) -> tuple[str | None, str | None]:
    """(persona, None) si el token es válido; (None, mensaje de error) si no."""
    tokens = _tokens()
    if not tokens:
        return None, "El servidor no tiene tokens configurados (variable TFM_TOKENS)."
    if not cabecera or not cabecera.startswith("Bearer "):
        return None, "Falta el código de acceso."
    dado = cabecera[len("Bearer "):].strip().encode()
    for token, persona in tokens.items():
        if secrets.compare_digest(dado, token.encode()):
            return persona, None
    return None, "El código de acceso no es correcto."


def dentro_del_limite(persona: str, tipo: str) -> bool:
    limite = LIMITE_CHAT if tipo == "chat" else LIMITE_MCP
    ahora = time.monotonic()
    with _lock:
        cola = _uso[(persona, tipo)]
        while cola and ahora - cola[0] > VENTANA_SEGUNDOS:
            cola.popleft()
        if len(cola) >= limite:
            return False
        cola.append(ahora)
        return True
