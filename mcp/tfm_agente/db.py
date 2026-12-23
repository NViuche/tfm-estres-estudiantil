"""Acceso de solo lectura a Supabase.

Cada consulta abre una transacción READ ONLY con tiempo máximo, siempre con
parámetros (nunca SQL construido con texto del usuario).
"""
import psycopg2
import psycopg2.extras

from .config import conexion


class SupabaseNoDisponible(RuntimeError):
    """No se pudo consultar Supabase (pausado, sin red o credenciales incorrectas)."""


MENSAJE_NO_DISPONIBLE = ("No se puede consultar Supabase en este momento. Si el proyecto está pausado, "
                         "se restaura desde el panel de Supabase (Restore project) sin perder datos.")


def consultar(sql: str, params: tuple | dict | None = None) -> list[dict]:
    c = conexion()
    try:
        con = psycopg2.connect(host=c.host, port=c.port, dbname=c.dbname, user=c.user, password=c.password,
                               sslmode="require", connect_timeout=20,
                               options="-c default_transaction_read_only=on -c statement_timeout=20000")
    except psycopg2.OperationalError as x:
        raise SupabaseNoDisponible(MENSAJE_NO_DISPONIBLE) from x
    try:
        with con, con.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(sql, params)
            return [dict(f) for f in cur.fetchall()]
    finally:
        con.close()
