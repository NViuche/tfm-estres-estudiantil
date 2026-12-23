"""Formato de cifras igual que cifras.md: coma decimal, punto de miles y redondeo «medio hacia arriba».

El redondeo usa Decimal: con float, round(0.7645, 3) da 0.764 y cifras.md dice 0,765.
"""
import unicodedata
from decimal import Decimal, ROUND_HALF_UP


def redondear(valor, decimales: int) -> Decimal:
    return Decimal(str(valor)).quantize(Decimal(1).scaleb(-decimales), rounding=ROUND_HALF_UP)


def num(valor, decimales: int = 0) -> str:
    """319318 -> «319.318»; 33.6812 con 2 -> «33,68»."""
    d = redondear(valor, decimales)
    entero, _, dec = f"{abs(d):f}".partition(".")
    entero = f"{int(entero):,}".replace(",", ".")
    return ("-" if d < 0 else "") + entero + ("," + dec if decimales else "")


def pct(valor, decimales: int = 2) -> str:
    return num(valor, decimales) + " %"


def normalizar(texto: str) -> str:
    """Minúsculas, sin tildes ni espacios sobrantes: para comparar lo que escribe el usuario."""
    t = unicodedata.normalize("NFKD", str(texto)).encode("ascii", "ignore").decode()
    return " ".join(t.lower().replace("-", " ").replace("_", " ").split())
