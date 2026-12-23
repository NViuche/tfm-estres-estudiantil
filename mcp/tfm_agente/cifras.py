"""Las 6 herramientas de cifras del TFM (solo lectura).

Cada función devuelve un dict serializable a JSON con los datos y un campo «texto»
ya redactado con los redondeos de cifras.md, para que el agente no tenga que
recalcular ni redondear por su cuenta.
"""
import difflib
import re
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path

from .db import consultar
from .formato import normalizar, num, pct, redondear

CIFRAS_MD = Path(__file__).parent / "datos" / "cifras.md"
NIVELES = ("Bajo", "Moderado", "Alto")
MUESTRA_PEQUENA = 30          # por debajo, se avisa de que el porcentaje es poco estable
FUENTE_DOMINANTE = 80.0       # % de registros a partir del cual se avisa de que manda una sola fuente

# Sinónimos que puede escribir una persona -> valor de la dimensión en Supabase
SINONIMOS = {
    "genero": {"mujer": "Femenino", "mujeres": "Femenino", "femenino": "Femenino", "f": "Femenino",
               "hombre": "Masculino", "hombres": "Masculino", "masculino": "Masculino", "m": "Masculino",
               "otro": "Otro", "otros": "Otro", "no reportado": "No reportado", "nr": "No reportado"},
    "rango_edad": {"menor de 18": "<18", "menores de 18": "<18", "< 18": "<18", "18 25": "18-25",
                   "26 35": "26-35", "36 50": "36-50", "mayor de 50": ">50", "> 50": ">50",
                   "no reportado": "No reportado"},
    "nivel_educativo": {"secundaria": "Secundaria o menos", "secundaria o menos": "Secundaria o menos",
                        "grado": "Grado universitario", "universitario": "Grado universitario",
                        "universidad": "Grado universitario", "grado universitario": "Grado universitario",
                        "posgrado": "Posgrado", "postgrado": "Posgrado", "master": "Posgrado",
                        "doctorado": "Posgrado", "no reportado": "No reportado"},
}
NOTA_KPI3 = ("Indicador ilustrativo, no evidencia: sale de Depression Student, cuyo modelo tiene alerta "
             "(decisión del grupo del 05/12/2026).")
NOTA_12_DATASETS = ("El TFM integra 11 datasets en 12 ficheros: Dreaddit tiene un fichero de entrenamiento y otro "
                    "de prueba, por eso el catálogo muestra 12 entradas.")


ETIQUETAS = {"bloque": "bloque", "genero": "género", "rango_edad": "rango de edad", "nivel_educativo": "nivel de estudios",
             "dataset": "dataset"}


class FiltroNoValido(ValueError):
    """Valor de filtro que no existe; el mensaje lista los valores válidos."""


# ---------------------------------------------------------------- dimensiones

@lru_cache(maxsize=1)
def _dimensiones() -> dict:
    return {
        "genero": {f["nombre"]: f["id_genero"] for f in consultar("SELECT id_genero, nombre FROM tfm.vw_dim_genero")},
        "rango_edad": {f["rango"]: f["id_rango_edad"] for f in consultar("SELECT id_rango_edad, rango FROM tfm.vw_dim_rango_edad")},
        "nivel_educativo": {f["nivel"]: f["id_nivel_educativo"]
                            for f in consultar("SELECT id_nivel_educativo, nivel FROM tfm.vw_dim_nivel_educativo")},
        "bloque": {f["bloque"]: f["id_bloque"] for f in consultar("SELECT DISTINCT id_bloque, bloque FROM tfm.vw_dim_dataset")},
    }


@lru_cache(maxsize=1)
def _datasets() -> list[dict]:
    return consultar("""SELECT d.id_dataset, d.codigo, d.dataset, d.bloque, d.calidad, d.uso_modelado, d.n_filas,
                               f.fuente, f.n_columnas, f.variable_nativa, f.criterio
                        FROM tfm.vw_dim_dataset d LEFT JOIN tfm.vw_fuentes f USING (id_dataset)
                        ORDER BY d.id_dataset""")


def _resolver(dimension: str, valor: str | None) -> tuple[int, str] | None:
    """Convierte lo que escribe el usuario en (id, nombre oficial). Lista cerrada: nada fuera de la dimensión."""
    if valor is None or str(valor).strip() == "":
        return None
    opciones = _dimensiones()[dimension]
    v = normalizar(valor)
    por_nombre = {normalizar(k): k for k in opciones}
    oficial = por_nombre.get(v) or SINONIMOS.get(dimension, {}).get(v)
    if dimension == "bloque" and not oficial:
        if v.isdigit() and int(v) in opciones.values():
            oficial = next(k for k, i in opciones.items() if i == int(v))
        else:
            parecido = difflib.get_close_matches(v, por_nombre, n=1, cutoff=0.6)
            oficial = por_nombre[parecido[0]] if parecido else None
    if oficial not in opciones:
        raise FiltroNoValido(f"«{valor}» no es un valor válido de {ETIQUETAS[dimension]}. Valores posibles: "
                             + ", ".join(sorted(opciones)))
    return opciones[oficial], oficial


def _buscar_dataset(nombre: str) -> dict:
    """Encuentra un dataset por nombre o código, admitiendo nombres aproximados."""
    ds = _datasets()
    v = normalizar(nombre)
    claves = {}
    for d in ds:
        for k in (d["dataset"], d["codigo"], d["codigo"].split("_", 1)[-1]):
            claves.setdefault(normalizar(k), d)
    if v in claves:
        return claves[v]
    contiene = [d for k, d in claves.items() if v and v in k]
    if len({d["id_dataset"] for d in contiene}) == 1:
        return contiene[0]
    parecido = difflib.get_close_matches(v, claves, n=3, cutoff=0.5)
    if len({claves[p]["id_dataset"] for p in parecido}) == 1:
        return claves[parecido[0]]
    candidatos = sorted({d["dataset"] for d in contiene} | {claves[p]["dataset"] for p in parecido})
    raise FiltroNoValido(f"No encuentro un único dataset para «{nombre}»."
                         + (f" ¿Quizá: {', '.join(candidatos)}?" if candidatos else "")
                         + " Datasets: " + ", ".join(d["dataset"] for d in ds))


# ---------------------------------------------------------------- 1. KPIs

def kpis() -> dict:
    filas = consultar("""SELECT c.id_kpi, c.codigo, c.nombre, c.descripcion, c.unidad, r.valor, r.fecha_ejecucion
                         FROM tfm.dwh_kpi_catalogo c JOIN tfm.dwh_kpi_resultados r USING (id_kpi)
                         WHERE r.fecha_ejecucion = (SELECT max(fecha_ejecucion) FROM tfm.dwh_kpi_resultados)
                         ORDER BY c.id_kpi""")
    salida = []
    for f in filas:
        valor = pct(f["valor"]) if f["unidad"] == "%" else num(f["valor"], 2)
        k = {"numero": f["id_kpi"], "codigo": f["codigo"], "nombre": f["nombre"], "valor": valor,
             "unidad": f["unidad"], "definicion": f["descripcion"]}
        if f["codigo"] == "KPI_RIESGO_CRITICO":
            k["nota"] = NOTA_KPI3
        salida.append(k)
    texto = "; ".join(f"KPI {k['numero']} {k['nombre']}: {k['valor']}" for k in salida)
    return {"kpis": salida, "fecha_calculo": str(filas[0]["fecha_ejecucion"]) if filas else None,
            "texto": texto + ". Nota sobre el KPI 3: " + NOTA_KPI3}


# ---------------------------------------------------------------- 2. Cifra oficial

@lru_cache(maxsize=1)
def _filas_cifras() -> list[dict]:
    filas, seccion = [], "Cifras oficiales"
    for linea in CIFRAS_MD.read_text(encoding="utf-8").splitlines():
        if linea.startswith("## "):
            seccion = linea[3:].strip()
        elif linea.startswith("|") and not re.match(r"^\|\s*-", linea):
            celdas = [c.strip() for c in linea.strip().strip("|").split("|")]
            if len(celdas) == 3 and celdas[0] != "Ámbito":
                filas.append({"ambito": celdas[0], "cifra": celdas[1], "que_es": celdas[2]})
        elif linea.strip() and seccion != "Cifras oficiales" and not linea.startswith("#"):
            filas.append({"ambito": seccion, "cifra": linea.strip(), "que_es": ""})
    return filas


def cifra_oficial(tema: str | None = None) -> dict:
    filas = _filas_cifras()
    ambitos = sorted({f["ambito"] for f in filas})
    if tema:
        t = normalizar(tema).rstrip("s")
        elegidas = [f for f in filas if normalizar(f["ambito"]).rstrip("s") == t] or \
                   [f for f in filas if t in normalizar(" ".join(f.values()))]
    else:
        elegidas = filas
    return {"tema": tema, "ambitos": ambitos, "cifras": elegidas, "fuente": "cifras.md (memoria compartida del proyecto)",
            "texto": ("Sin coincidencias para «%s». Ámbitos: %s." % (tema, ", ".join(ambitos))) if not elegidas else
                     " | ".join(f"{f['ambito']}: {f['cifra']}" + (f" ({f['que_es']})" if f["que_es"] else "") for f in elegidas)}


# ---------------------------------------------------------------- 3. Prevalencia

def prevalencia_estres(bloque: str | None = None, genero: str | None = None, rango_edad: str | None = None,
                       nivel_educativo: str | None = None, incluir_sinteticos: bool = False,
                       dataset: str | None = None) -> dict:
    filtros, condiciones, params = {}, [], []
    if dataset:
        d = _buscar_dataset(dataset)
        condiciones.append("h.id_dataset = %s")
        params.append(d["id_dataset"])
        filtros["dataset"] = d["dataset"]
        incluir_sinteticos = incluir_sinteticos or d["uso_modelado"] != "incluido"
    for nombre, columna, valor in (("bloque", "d.id_bloque", bloque), ("genero", "h.id_genero", genero),
                                   ("rango_edad", "h.id_rango_edad", rango_edad),
                                   ("nivel_educativo", "h.id_nivel_educativo", nivel_educativo)):
        r = _resolver(nombre, valor)
        if r:
            condiciones.append(f"{columna} = %s")
            params.append(r[0])
            filtros[nombre] = r[1]
    if not incluir_sinteticos:
        condiciones.append("d.uso_modelado = 'incluido'")
    where = ("WHERE " + " AND ".join(condiciones)) if condiciones else ""
    filas = consultar(f"""SELECT d.dataset, n.nivel, count(*) AS n
                          FROM tfm.vw_hechos_estres h
                          JOIN tfm.vw_dim_dataset d USING (id_dataset)
                          JOIN tfm.vw_dim_nivel_estres n USING (id_nivel_estres)
                          {where}
                          GROUP BY d.dataset, n.nivel""", tuple(params))
    por_nivel, por_fuente = Counter(), Counter()
    for f in filas:
        por_nivel[f["nivel"]] += f["n"]
        por_fuente[f["dataset"]] += f["n"]
    total = sum(por_nivel.values())
    niveles = {nv: {"n": num(por_nivel.get(nv, 0)), "pct": pct(100 * por_nivel.get(nv, 0) / total) if total else None}
               for nv in NIVELES}
    if por_nivel.get("No aplica"):
        niveles["No aplica"] = {"n": num(por_nivel["No aplica"]), "pct": pct(100 * por_nivel["No aplica"] / total)}
    fuentes = [{"dataset": d, "n": num(n), "pct_del_total": pct(100 * n / total, 1)} for d, n in por_fuente.most_common()]
    avisos = []
    if total == 0:
        avisos.append("No hay registros con esos filtros: esa combinación no aparece en ninguna fuente.")
    elif total < MUESTRA_PEQUENA:
        avisos.append(f"Muestra pequeña (n = {total}): el porcentaje es poco estable.")
    if total and not dataset and 100 * por_fuente.most_common(1)[0][1] / total >= FUENTE_DOMINANTE:
        d, n = por_fuente.most_common(1)[0]
        avisos.append(f"El {num(100 * n / total, 1)} % de los registros sale de {d}: el resultado refleja sobre todo esa fuente.")
    alcance = ("una sola fuente" if dataset else
               "todas las fuentes, sintéticas incluidas" if incluir_sinteticos else "las 9 fuentes reales (incluidas en el modelado)")
    desc = ", ".join(f"{ETIQUETAS[k]} = {v}" for k, v in filtros.items()) or "sin filtros"
    texto = (f"Prevalencia de estrés ({desc}; {alcance}): {num(total)} registros. "
             + ", ".join(f"{nv} {niveles[nv]['pct']} ({niveles[nv]['n']})" for nv in NIVELES if total)
             + f". Fuentes que aportan: {len(fuentes)}." + (" " + " ".join(avisos) if avisos else ""))
    return {"filtros": filtros, "incluir_sinteticos": incluir_sinteticos, "n_total": num(total), "n_total_valor": total,
            "niveles": niveles, "pct_alto": niveles["Alto"]["pct"], "fuentes": fuentes, "avisos": avisos, "texto": texto}


# ---------------------------------------------------------------- 4. Modelos

def metricas_modelos(dataset: str | None = None, solo_mejor: bool = True) -> dict:
    filas = consultar("""SELECT v.dataset, v.bloque, v.modelo, v.protocolo, v.n_registros, v.accuracy, v.f1, v.auc,
                                v.es_mejor_modelo, v.alerta, v.target, r.tarea_modelado
                         FROM tfm.vw_modelo_resultados v JOIN tfm.dwh_modelo_resultados r USING (id_resultado_modelo)
                         ORDER BY v.auc DESC""")
    mejores = [f for f in filas if f["es_mejor_modelo"] == 1]
    sin_alerta = [f["auc"] for f in mejores if not f["alerta"]]
    sin_depstudent = [f["auc"] for f in mejores if f["tarea_modelado"] != "B3_DEPSTUDENT"]
    resumen = {"tareas": len(mejores),
               "rango_auc_7_fuentes": f"{num(min(sin_depstudent), 2)}-{num(max(sin_depstudent), 2)}" if sin_depstudent else None,
               "media_auc_sin_alertas": num(sum(sin_alerta) / len(sin_alerta), 3) if sin_alerta else None,
               "nota": "El rango es el del mejor modelo en las 7 fuentes con señal real (todas menos Depression Student). "
                       "La media excluye las 2 fuentes con alerta (Depression Student y Academic Stress)."}
    elegidas = mejores if solo_mejor else filas
    if dataset:
        d = _buscar_dataset(dataset)
        tarea = d["codigo"] if not d["codigo"].startswith("B3_DREADDIT") else "B3_DREADDIT"
        elegidas = [f for f in elegidas if f["tarea_modelado"] == tarea]
    modelos = [{"dataset": f["dataset"], "bloque": f["bloque"], "modelo": f["modelo"], "protocolo": f["protocolo"],
                "n": num(f["n_registros"]), "auc": num(f["auc"], 3), "f1": num(f["f1"], 3),
                "exactitud": num(f["accuracy"], 3), "objetivo": f["target"], "mejor_modelo": f["es_mejor_modelo"] == 1,
                "alerta": f["alerta"]} for f in elegidas]
    texto = "; ".join(f"{m['dataset']}: {m['modelo']}, AUC {m['auc']}" + (f" (ALERTA: {m['alerta']})" if m["alerta"] else "")
                      for m in modelos)
    if not dataset:
        texto += (f". Resumen: {resumen['tareas']} tareas; AUC {resumen['rango_auc_7_fuentes']} en las 7 fuentes con señal real; "
                  f"media {resumen['media_auc_sin_alertas']} sin las 2 fuentes con alerta.")
    return {"modelos": modelos, "resumen": resumen, "texto": texto}


# ---------------------------------------------------------------- 5. Calidad

def calidad_dato(dataset: str | None = None, estado: str | None = None) -> dict:
    reglas = consultar("""SELECT d.dataset, r.regla, r.dimension, r.evaluados, r.incumplen, r.pct_incumplen,
                                 r.estado, r.accion, r.fase
                          FROM tfm.dwh_calidad_reglas r JOIN tfm.vw_dim_dataset d USING (id_dataset)
                          ORDER BY r.id_regla""")
    controles = consultar("SELECT fase, control, resultado, estado, origen FROM tfm.dwh_calidad_controles ORDER BY id_control")
    resumen = {"reglas": len(reglas), **{f"reglas_{k.lower()}": v for k, v in Counter(r["estado"] for r in reglas).items()},
               "controles": len(controles),
               **{f"controles_{k.lower()}": v for k, v in Counter(c["estado"] for c in controles).items()}}
    resumen.setdefault("reglas_error", 0)
    elegidas = reglas
    if dataset:
        d = _buscar_dataset(dataset)
        elegidas = [r for r in elegidas if r["dataset"] == d["dataset"]]
    if estado:
        e = estado.strip().upper()
        if e not in {"OK", "AVISO", "ERROR"}:
            raise FiltroNoValido("El estado debe ser OK, AVISO o ERROR.")
        elegidas = [r for r in elegidas if r["estado"] == e]
    salida = [{"dataset": r["dataset"], "regla": r["regla"], "dimension": r["dimension"], "evaluados": num(r["evaluados"]),
               "incumplen": num(r["incumplen"]), "pct_incumplen": pct(r["pct_incumplen"]), "estado": r["estado"],
               "accion": r["accion"], "fase": r["fase"]} for r in elegidas]
    texto = (f"Calidad del dato: {resumen['reglas']} reglas ({resumen.get('reglas_ok', 0)} OK, "
             f"{resumen.get('reglas_aviso', 0)} avisos, {resumen['reglas_error']} errores) y {resumen['controles']} controles "
             f"({resumen.get('controles_ok', 0)} OK, {resumen.get('controles_aviso', 0)} avisos).")
    if dataset or estado:
        texto += f" Reglas seleccionadas: {len(salida)}."
    return {"resumen": resumen, "reglas": salida,
            "controles": [] if dataset else [dict(c) for c in controles], "texto": texto}


# ---------------------------------------------------------------- 6. Ficha de un dataset

def ficha_dataset(nombre: str) -> dict:
    d = _buscar_dataset(nombre)
    registros = consultar("SELECT count(*) AS n FROM tfm.vw_hechos_estres WHERE id_dataset = %s", (d["id_dataset"],))[0]["n"]
    modelo = metricas_modelos(d["dataset"])["modelos"]
    reglas = calidad_dato(d["dataset"])["reglas"]
    avisos = [r for r in reglas if r["estado"] != "OK"]
    ficha = {"dataset": d["dataset"], "codigo": d["codigo"], "bloque": d["bloque"], "fuente": d["fuente"],
             "filas_originales": num(d["n_filas"]), "columnas": d["n_columnas"], "registros_en_el_modelo": num(registros),
             "calidad": d["calidad"], "uso_en_el_modelado": d["uso_modelado"],
             "variable_original": d["variable_nativa"], "conversion_a_bajo_moderado_alto": d["criterio"],
             "mejor_modelo": modelo[0] if modelo else None,
             "reglas_de_calidad": {"total": len(reglas), "avisos": avisos}}
    if d["codigo"].startswith("B3_DREADDIT"):
        ficha["nota"] = NOTA_12_DATASETS
    texto = (f"{d['dataset']} ({d['bloque']}): {num(d['n_filas'])} filas y {d['n_columnas']} columnas; "
             f"{'se usa en el modelado' if d['uso_modelado'] == 'incluido' else 'sintético: solo capa descriptiva'}. "
             f"Variable original: {d['variable_nativa']}; conversión: {d['criterio']}. "
             + (f"Mejor modelo: {modelo[0]['modelo']} (AUC {modelo[0]['auc']}). " if modelo else "Sin modelo predictivo. ")
             + f"Reglas de calidad: {len(reglas)}, con {len(avisos)} avisos.")
    ficha["texto"] = texto
    return ficha
