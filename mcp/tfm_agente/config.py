"""Configuración de la conexión a Supabase con el usuario de solo lectura `tfm_lector`.

Las credenciales se leen de variables de entorno (en Render, secretos del servicio).
En local se puede indicar un archivo .env con la variable TFM_DOTENV; ese archivo
vive fuera del repositorio y nunca se sube.

Variables (ver .env.ejemplo):
  SUPABASE_DB_HOST, SUPABASE_DB_PORT, SUPABASE_DB_NAME
  TFM_LECTOR_USER       usuario completo del pooler, «tfm_lector.<ref del proyecto>»
  TFM_LECTOR_PASSWORD
Compatibilidad con el .env del proyecto: si faltan las dos últimas, se usan
SUPABASE_LECTOR_PASSWORD y el <ref> que acompaña a SUPABASE_DB_USER.
"""
import os
from dataclasses import dataclass


class ConfiguracionIncompleta(RuntimeError):
    """Faltan variables de conexión. El mensaje nunca incluye valores."""


@dataclass(frozen=True)
class Conexion:
    host: str
    port: int
    dbname: str
    user: str
    password: str

    def __repr__(self) -> str:  # nunca mostrar la contraseña
        return f"Conexion(host=<oculto>, port={self.port}, dbname={self.dbname!r}, user=<oculto>)"


def cargar_entorno() -> None:
    """En local, carga el .env privado que indica TFM_DOTENV (en Render, las variables ya están en el entorno)."""
    ruta = os.environ.get("TFM_DOTENV")
    if ruta:
        from dotenv import load_dotenv
        load_dotenv(ruta, override=False)


def conexion() -> Conexion:
    cargar_entorno()
    e = os.environ.get
    user = e("TFM_LECTOR_USER")
    if not user and e("SUPABASE_DB_USER") and "." in e("SUPABASE_DB_USER"):
        user = "tfm_lector." + e("SUPABASE_DB_USER").split(".", 1)[1]
    password = e("TFM_LECTOR_PASSWORD") or e("SUPABASE_LECTOR_PASSWORD")
    faltan = [n for n, v in (("SUPABASE_DB_HOST", e("SUPABASE_DB_HOST")), ("TFM_LECTOR_USER", user),
                              ("TFM_LECTOR_PASSWORD", password)) if not v]
    if faltan:
        raise ConfiguracionIncompleta("Faltan variables de conexión: " + ", ".join(faltan))
    return Conexion(host=e("SUPABASE_DB_HOST"), port=int(e("SUPABASE_DB_PORT", "5432")),
                    dbname=e("SUPABASE_DB_NAME", "postgres"), user=user, password=password)
