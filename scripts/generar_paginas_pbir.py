"""Genera las páginas del informe (formato PBIR: visuals, page.json y pages.json) y ajusta el modelo.

Versión 2 (diciembre de 2026, tras la retroalimentación de la Entrega 3): 5 páginas visibles sin desplazamiento
(Resumen, Explorador, Señales, Factores y Confianza) y 3 ocultas: «Ficha del dataset» (obtención de detalles), «Tooltip del
dataset» y «Tooltip del KPI». El Explorador usa dos parámetros de campo («Ver por» y «Medir») que el generador crea
en el modelo. La versión entregada (11 páginas) está en ../../version_entrega3.
Diseño 3: cada página lleva de fondo una imagen (generar_imagenes.fondo_pagina) con el menú lateral, la cabecera blanca
y los paneles con sus títulos; los objetos visuales van encima, transparentes.

Uso (con Power BI Desktop CERRADO):
    python generar_paginas_pbir.py

Reescribe las páginas de TFM_Estres.Report (borra las que ya no existen) y, en el modelo, fija el orden de las
categorías, las tablas de calidad del dato, las medidas y los parámetros del Explorador. Después se abre
TFM_Estres.pbip en Desktop, se revisa y se guarda como .pbix en Entrega/.
"""
import hashlib
import json
import os
import re
import shutil
import stat
import time

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "powerbi"))
PAGINAS = os.path.join(RAIZ, "TFM_Estres.Report", "definition", "pages")
TABLAS = os.path.join(RAIZ, "TFM_Estres.SemanticModel", "definition", "tables")
ESQUEMA = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.14.0/schema.json"
ANCHO, ALTO, M = 1280, 720, 16


# ---------------------------------------------------------------- expresiones
def lit(v):
    return {"expr": {"Literal": {"Value": v}}}


def txt(s):
    return lit("'" + s.replace("'", "''") + "'")


def col(tabla, columna):
    return {"Column": {"Expression": {"SourceRef": {"Entity": tabla}}, "Property": columna}}


def med(tabla, medida):
    return {"Measure": {"Expression": {"SourceRef": {"Entity": tabla}}, "Property": medida}}


def proy(campo, nombre=None):
    clave = "Column" if "Column" in campo else "Measure"
    t = campo[clave]["Expression"]["SourceRef"]["Entity"]
    p = campo[clave]["Property"]
    d = {"field": campo, "queryRef": f"{t}.{p}", "nativeQueryRef": p}
    if nombre:
        d["displayName"] = nombre
    return d


def excluir(tabla, columna, valores, tipo="texto"):
    """Filtro de objeto visual: columna NOT IN valores."""
    fmt = (lambda v: f"'{v}'") if tipo == "texto" else (lambda v: f"{v}D")
    return {
        "name": _id("f", tabla, columna, *map(str, valores)),
        "field": col(tabla, columna),
        "type": "Categorical",
        "filter": {
            "Version": 2,
            "From": [{"Name": "t", "Entity": tabla, "Type": 0}],
            "Where": [{"Condition": {"Not": {"Expression": {"In": {
                "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "t"}}, "Property": columna}}],
                "Values": [[{"Literal": {"Value": fmt(v)}}] for v in valores]}}}}}],
        },
    }


def incluir(tabla, columna, valores, tipo="texto"):
    """Filtro de objeto visual: columna IN valores."""
    fmt = (lambda v: f"'{v}'") if tipo == "texto" else (lambda v: f"{v}D")
    return {
        "name": _id("f", tabla, columna, *map(str, valores)),
        "field": col(tabla, columna),
        "type": "Categorical",
        "filter": {
            "Version": 2,
            "From": [{"Name": "t", "Entity": tabla, "Type": 0}],
            "Where": [{"Condition": {"In": {
                "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "t"}}, "Property": columna}}],
                "Values": [[{"Literal": {"Value": fmt(v)}}] for v in valores]}}}],
        },
    }


def _id(*partes):
    return hashlib.md5("|".join(partes).encode()).hexdigest()[:20]


# ---------------------------------------------------------------- objetos visuales
def contenedor(nombre, x, y, w, h, z, visual, filtros=None, titulo=None):
    v = {
        "$schema": ESQUEMA,
        "name": nombre,
        "position": {"x": x, "y": y, "z": z, "height": h, "width": w, "tabOrder": z},
        "visual": visual,
    }
    if titulo:
        visual.setdefault("visualContainerObjects", {})["title"] = [
            {"properties": {"show": lit("true"), "text": txt(titulo)}}]
    if filtros:
        v["filterConfig"] = {"filters": filtros}
    return v


def tarjetas(campos, colores=None, tam=None):
    """colores: lista de (campo, "#RRGGBB") para colorear el valor de medidas concretas de la tarjeta.
    tam: tamaño del valor en pt (para tarjetas pequeñas, como las del tooltip)."""
    # labelDisplayUnits = 1: número completo (319.318) en lugar de la abreviatura automática (319 mil)
    props = {"labelDisplayUnits": lit("1D")}
    if tam:
        props["fontSize"] = lit(f"{tam}D")
    valor = [{"properties": props}]
    for campo, hex_ in colores or []:
        valor.append({"selector": {"metadata": proy(campo)["queryRef"]},
                      "properties": {"fontColor": color(hex_)}})
    objetos = {"value": valor}
    if tam:
        objetos["label"] = [{"properties": {"fontSize": lit("9D")}}]
    return {"visualType": "cardVisual",
            "query": {"queryState": {"Data": {"projections": [proy(c, n) for c, n in campos]}}},
            "objects": objetos}


def segmentador(campo, nombre):
    # syncGroup: el mismo segmentador en varias páginas comparte la selección (Panorama, Demografía, Explorar)
    return {"visualType": "slicer",
            "query": {"queryState": {"Values": {"projections": [proy(campo, nombre)]}}},
            "objects": {"data": [{"properties": {"mode": txt("Dropdown")}}]},
            "syncGroup": {"groupName": nombre, "fieldChanges": True, "filterChanges": True}}


def eje_largo(objetos, margen=40):
    """Etiquetas de categoría largas (nombres de dataset): más espacio para el eje (maxMarginFactor, %)
    y sin el título del eje, que repite el título del objeto visual."""
    objetos["categoryAxis"] = [{"properties": {"maxMarginFactor": lit(f"{margen}L"),
                                               "showAxisTitle": lit("false")}}]
    return objetos


def barras(categoria, nombre_cat, medidas, serie=None, tipo="clusteredBarChart", orden=None, largo=False):
    estado = {"Category": {"projections": [proy(categoria, nombre_cat)]},
              "Y": {"projections": [proy(c, n) for c, n in medidas]}}
    if serie:
        estado["Series"] = {"projections": [proy(*serie)]}
    v = {"visualType": tipo, "query": {"queryState": estado},
         "objects": {"labels": [{"properties": {"show": lit("true")}}]}}
    if largo:
        eje_largo(v["objects"], 40 if largo is True else largo)
    campo_orden = orden if orden is not None else medidas[0][0]
    v["query"]["sortDefinition"] = {"sort": [{"field": campo_orden,
                                              "direction": "Ascending" if orden is not None else "Descending"}]}
    return v


def barras100(categoria, nombre_cat, medida, serie, colores_serie):
    """Barras horizontales apiladas al 100 %; colores_serie: {valor de la serie: "#RRGGBB"}."""
    col_serie = serie[0]["Column"]
    puntos = [{"properties": {"fill": color(hex_)},
               "selector": {"data": [{"scopeId": {"Comparison": {
                   "ComparisonKind": 0,
                   "Left": {"Column": col_serie},
                   "Right": {"Literal": {"Value": f"'{valor}'"}}}}}]}}
              for valor, hex_ in colores_serie.items()]
    return {"visualType": "hundredPercentStackedBarChart",
            "query": {"queryState": {"Category": {"projections": [proy(categoria, nombre_cat)]},
                                     "Series": {"projections": [proy(*serie)]},
                                     "Y": {"projections": [proy(*medida)]}}},
            "objects": eje_largo({
                # 1 decimal en las etiquetas (10,7 % en lugar de 10,71 %)
                "labels": [{"properties": {"show": lit("true"), "labelPrecision": lit("1L")}}],
                "dataPoint": puntos,
                # el eje de valores (0-100 %) sobra: cada tramo ya muestra su porcentaje, y sin él caben
                # los 9 datasets sin barra de desplazamiento
                "valueAxis": [{"properties": {"show": lit("false"), "showAxisTitle": lit("false")}}]})}


def tabla(campos, totales=False, anchos=None):
    """anchos: {campo: px}. Con anchos fijos y ajuste de texto, la tabla cabe sin barra horizontal."""
    v = {"visualType": "tableEx",
         "query": {"queryState": {"Values": {"projections": [proy(c, n) for c, n in campos]}}},
         "objects": {}}
    if not totales:
        v["objects"]["total"] = [{"properties": {"totals": lit("false")}}]
    if anchos:
        v["objects"]["columnHeaders"] = [{"properties": {"autoSizeColumnWidth": lit("false"),
                                                         "wordWrap": lit("true")}}]
        v["objects"]["values"] = [{"properties": {"wordWrap": lit("true")}}]
        v["objects"]["columnWidth"] = [{"selector": {"metadata": proy(c)["queryRef"]},
                                        "properties": {"value": lit(f"{px}D")}} for c, px in anchos]
    return v


def matriz(filas, columnas, valores, totales=True, ancho_valor=None):
    """totales=False quita la fila y la columna «Total»; ancho_valor fija el ancho (px) de cada columna de valor."""
    v = {"visualType": "pivotTable",
         "query": {"queryState": {
             "Rows": {"projections": [proy(*filas)]},
             "Columns": {"projections": [proy(*columnas)]},
             "Values": {"projections": [proy(c, n) for c, n in valores]}}}}
    obj = {}
    if not totales:
        obj["subTotals"] = [{"properties": {"rowSubtotals": lit("false"), "columnSubtotals": lit("false")}}]
    if ancho_valor:
        obj["columnHeaders"] = [{"properties": {"autoSizeColumnWidth": lit("false"), "wordWrap": lit("true")}}]
        obj["columnWidth"] = [{"selector": {"metadata": proy(c)["queryRef"]},
                               "properties": {"value": lit(f"{ancho_valor}D")}} for c, _ in valores]
    if obj:
        v["objects"] = obj
    return v


def texto(parrafos, color=None):
    """parrafos: lista de (texto, tamaño_pt, negrita); color opcional para todo el texto (#RRGGBB)."""
    return {"visualType": "textbox",
            "objects": {"general": [{"properties": {"paragraphs": [
                {"textRuns": [{"value": t, "textStyle": {"fontSize": f"{pt}pt",
                                                         **({"fontWeight": "bold"} if b else {}),
                                                         **({"color": color} if color else {})}}]}
                for t, pt, b in parrafos]}}]}}


def color(hex_):
    return {"solid": {"color": {"expr": {"Literal": {"Value": f"'{hex_}'"}}}}}


def banda(visual, fondo=None):
    """Fondo de color sólido (o transparente si fondo=None), sin borde ni sombra del tema."""
    fondo_obj = ({"show": lit("true"), "color": color(fondo), "transparency": lit("0D")} if fondo
                 else {"show": lit("false")})
    visual.setdefault("visualContainerObjects", {}).update({
        "background": [{"properties": fondo_obj}],
        "border": [{"properties": {"show": lit("false")}}],
        "dropShadow": [{"properties": {"show": lit("false")}}],
    })
    return visual


def navegador():
    # Sin páginas ocultas (Detalle del dataset) ni de tooltip: solo se llega a ellas desde los gráficos
    # Con 11 páginas en el menú cada botón mide ~81 px: a 9 pt «2 Demografía» pasaba a dos líneas, por eso 8 pt
    return {"visualType": "pageNavigator",
            "objects": {"pages": [{"properties": {"showHiddenPages": lit("false"), "showTooltipPages": lit("false")}}],
                        # Cada estado del botón tiene su formato: sin «selected» y «hover» la página activa
                        # vuelve a la letra grande del tema y «2 Demografía» pasa a dos líneas
                        "text": [{"selector": {"id": estado}, "properties": {"fontSize": lit("8D")}}
                                 for estado in ("default", "hover", "selected")]}}


# ---------------------------------------------------------------- imágenes y funciones avanzadas
def recurso(item):
    """Referencia a una imagen registrada en StaticResources/RegisteredResources (PackageType 1)."""
    return {"expr": {"ResourcePackageItem": {"PackageName": "RegisteredResources", "PackageType": 1, "ItemName": item}}}


def imagen(item):
    return banda({"visualType": "image",
                  "objects": {"general": [{"properties": {"imageUrl": recurso(item)}}],
                              "imageScaling": [{"properties": {"imageScalingType": txt("Fit")}}]}})


def con_tooltip(visual, pagina_tooltip):
    """Asigna una página de tooltip (tipo «Canvas» = página del informe) a un objeto visual."""
    visual.setdefault("visualContainerObjects", {})["visualTooltip"] = [{"properties": {
        "show": lit("true"), "type": txt("Canvas"), "section": txt(pagina_tooltip)}}]
    return visual


def boton_volver():
    """Botón «Volver» de las páginas de obtención de detalles (drill-through)."""
    # Los botones guardan su formato por estado: sin el selector {"id": "default"} no se pintan ni icono ni texto
    defecto = {"id": "default"}
    v = {"visualType": "actionButton",
         "objects": {
             "icon": [{"selector": defecto, "properties": {"show": lit("true"), "shapeType": txt("back"),
                                                           "lineColor": color(BANDA), "horizontalAlignment": txt("left")}}],
             "text": [{"selector": defecto, "properties": {"show": lit("true"), "text": txt("Volver"),
                                                           "fontColor": color(BANDA), "fontSize": lit("11D")}}],
             "outline": [{"selector": defecto, "properties": {"show": lit("true"), "lineColor": color(BANDA)}}]},
         "visualContainerObjects": {"visualLink": [{"properties": {"show": lit("true"), "type": txt("Back")}}]}}
    return v


def colores_niveles(col_nivel):
    """Selectores de color por nivel de estrés (Bajo teal, Moderado arena, Alto coral)."""
    return [{"properties": {"fill": color(hex_)},
             "selector": {"data": [{"scopeId": {"Comparison": {"ComparisonKind": 0, "Left": {"Column": col_nivel},
                                                               "Right": {"Literal": {"Value": f"'{nivel}'"}}}}}]}}
            for nivel, hex_ in (("Bajo", "#2A9D8F"), ("Moderado", "#E9C46A"), ("Alto", "#E76F51"))]


def anillo(categoria, nombre_cat, medida):
    col_cat = categoria["Column"]
    return {"visualType": "donutChart",
            "query": {"queryState": {"Category": {"projections": [proy(categoria, nombre_cat)]},
                                     "Y": {"projections": [proy(*medida)]}}},
            "objects": {"dataPoint": colores_niveles(col_cat),
                        "labels": [{"properties": {"show": lit("true"), "labelStyle": txt("Percent of total")}}],
                        "legend": [{"properties": {"show": lit("true"), "position": txt("Top")}}]}}


def arbol(medida, explicar):
    """Árbol de descomposición: la medida se desglosa por los campos que el usuario elija, en el orden que quiera."""
    return {"visualType": "decompositionTreeVisual",
            "query": {"queryState": {"Analyze": {"projections": [proy(*medida)]},
                                     "ExplainBy": {"projections": [proy(c, n) for c, n in explicar]}}}}


def influenciadores(objetivo, explicar):
    """Influenciadores clave: qué valores elevan la probabilidad de cada nivel del objetivo.
    El objetivo es una columna de la tabla de hechos: el análisis se hace por registro (no admite «Expandir por»)."""
    return {"visualType": "keyDriversVisual",
            "query": {"queryState": {"Target": {"projections": [proy(*objetivo)]},
                                     "ExplainBy": {"projections": [proy(c, n) for c, n in explicar]}}}}


def barras_jerarquia(niveles, medida):
    """Barras con jerarquía (bloque → dataset): las flechas de obtención de detalles bajan de nivel."""
    proyecciones = [proy(c, n) for c, n in niveles]
    proyecciones[0]["active"] = True
    return {"visualType": "clusteredBarChart",
            "query": {"queryState": {"Category": {"projections": proyecciones},
                                     "Y": {"projections": [proy(*medida)]}},
                      "sortDefinition": {"sort": [{"field": medida[0], "direction": "Descending"}]}},
            "objects": {"labels": [{"properties": {"show": lit("true")}}]}}


# ---------------------------------------------------------------- campos
H, DS, G, E, ED, NE = ("vw_hechos_estres", "vw_dim_dataset", "vw_dim_genero",
                       "vw_dim_rango_edad", "vw_dim_nivel_educativo", "vw_dim_nivel_estres")
NLP, SUB, DASS, TRAT = "dwh_nlp_senales", "dim_subreddit", "dwh_dass_severidad", "dwh_brecha_tratamiento"
KPI, KPIC, MOD = "dwh_kpi_resultados", "dwh_kpi_catalogo", "vw_modelo_resultados"
CR, CC = "dwh_calidad_reglas", "dwh_calidad_controles"   # calidad del dato (cargar_calidad_dato.py)
COLORES_ESTADO = {"OK": "#2A9D8F", "AVISO": "#E9C46A", "ERROR": "#E76F51"}


def barras_apiladas(categoria, nombre_cat, medida, serie, colores_serie):
    """Barras horizontales apiladas (recuento) con un color fijo por valor de la serie."""
    col_serie = serie[0]["Column"]
    puntos = [{"properties": {"fill": color(hex_)},
               "selector": {"data": [{"scopeId": {"Comparison": {
                   "ComparisonKind": 0, "Left": {"Column": col_serie},
                   "Right": {"Literal": {"Value": f"'{valor}'"}}}}}]}}
              for valor, hex_ in colores_serie.items()]
    return {"visualType": "barChart",
            "query": {"queryState": {"Category": {"projections": [proy(categoria, nombre_cat)]},
                                     "Series": {"projections": [proy(*serie)]},
                                     "Y": {"projections": [proy(*medida)]}},
                      "sortDefinition": {"sort": [{"field": medida[0], "direction": "Descending"}]}},
            "objects": {"labels": [{"properties": {"show": lit("true")}}], "dataPoint": puntos,
                        "legend": [{"properties": {"show": lit("true"), "position": txt("Top")}}]}}


BANDA = "#2A7F7F"  # teal del tema «Bienestar» (TFM_Estres_tema_bienestar.json)


def cabecera(pid, titulo, subtitulo):
    # La caja del título ocupa todo el ancho como banda de color (68 px: título 16 pt + subtítulo 9 pt
    # sin barra de desplazamiento); el navegador va encima, a la derecha: 11 botones de ~81 px, así que los
    # títulos de la banda deben caber en ~350 px (16 pt) y los subtítulos en ~350 px (9 pt)
    x_nav = 370
    return [
        contenedor(_id(pid, "titulo"), 0, 0, ANCHO, 68, 0,
                   banda(texto([(titulo, 16, True), (subtitulo, 9, False)], color="#FFFFFF"), BANDA)),
        # Navegador sin el recuadro blanco que le da el tema: los botones quedan sobre la banda
        contenedor(_id(pid, "nav"), x_nav, 11, ANCHO - x_nav - M, 46, 1, banda(navegador())),
    ]


def segmentadores(pid, y=72):
    w = (ANCHO - 2 * M - 3 * 12) / 4
    campos = [(col(DS, "bloque"), "Bloque"), (col(G, "nombre"), "Género"),
              (col(E, "rango"), "Rango de edad"), (col(ED, "nivel"), "Nivel educativo")]
    # 80 px de alto: con menos, el título del segmentador tapa el desplegable
    return [contenedor(_id(pid, "seg", n), M + i * (w + 12), y, w, 80, 10 + i, segmentador(c, n))
            for i, (c, n) in enumerate(campos)]


# Etiquetas de ≤ 18 caracteres: las tarjetas miden ~200 px y cortaban los nombres largos
KPIS = [("KPI_ESTRES_ALTO", "Estrés Alto (%)"), ("KPI_BRECHA_GENERO", "Brecha M − H (pts)"),
        ("KPI_RIESGO_CRITICO", "Riesgo crítico (%)"), ("KPI_TASA_TRATAMIENTO", "Tratamiento (%)"),
        ("KPI_DISCRIMINANTE_LIWC", "Ratio LIWC"), ("KPI_COBERTURA_DEMO", "Cobertura (%)")]

# ================================================================ VERSIÓN 2 (rediseño tras la Entrega 3)
# El tutor pidió menos pestañas, nada de scroll y menos datos por página. El informe pasa de 11 páginas a 4,
# todas de 1280 × 720 sin desplazamiento, una por pregunta: Resumen (¿qué encontramos?), Explorador (¿quién tiene
# más estrés?, con parámetros de campo), Señales (¿qué lo explica y se puede detectar?) y Confianza (¿podemos
# fiarnos de los datos?). El detalle va a demanda: ficha del dataset (Obtener detalles) y tooltips.
RESUMEN, EXPLORADOR, SENALES, CONFIANZA = "p0_inicio", "p1_explorador", "p2_senales", "p3_confianza"
FACTORES = "p4_factores"           # influenciadores clave (página añadida tras el rediseño)
DETALLE, TOOLTIP, TOOLTIP_KPI = "p8_detalle_dataset", "p9_tooltip_dataset", "p13_tooltip_kpi"
TOOLTIP_KPI_TAM = (400, 300)       # ancho y alto del tooltip del KPI (el del dataset sigue en 320 × 240)
FILTRO_DETALLE = "filtro_detalle_dataset"
NIVELES = incluir(NE, "nivel", ["Bajo", "Moderado", "Alto"])
INCLUIDOS = incluir(DS, "uso_modelado", ["incluido"])
MEJORES = [incluir(MOD, "es_mejor_modelo", [1], tipo="num")]
FU = "vw_fuentes"
VP, MD = "Ver por", "Medir"        # parámetros de campo del Explorador (tablas calculadas del modelo)
BLANCO = "#FFFFFF"
X_NAV = 744                        # 4 botones de 130 px a la derecha de la banda


def cabecera(pid, titulo, subtitulo):
    # Banda de 68 px con el título a la izquierda (hasta ~720 px) y el menú de 4 páginas a la derecha
    return [
        contenedor(_id(pid, "titulo"), 0, 0, ANCHO, 68, 0,
                   banda(texto([(titulo, 16, True), (subtitulo, 9, False)], color="#FFFFFF"), BANDA)),
        contenedor(_id(pid, "nav"), X_NAV, 11, ANCHO - X_NAV - M, 46, 1, banda(navegador())),
    ]


def navegador():
    # Solo las 4 páginas visibles: el detalle y los tooltips no salen en el menú
    return {"visualType": "pageNavigator",
            "objects": {"pages": [{"properties": {"showHiddenPages": lit("false"), "showTooltipPages": lit("false")}}],
                        "text": [{"selector": {"id": estado}, "properties": {"fontSize": lit("11D")}}
                                 for estado in ("default", "hover", "selected")]}}


def blanco(visual):
    """Fondo blanco sin borde: los objetos destacan sobre el fondo suave de la página."""
    return banda(visual, BLANCO)


def boton_ir(imagen_boton, pagina):
    """Imagen de botón (generar_imagenes.py) que lleva a otra página del informe. El botón nativo
    (actionButton) no aplicaba el relleno ni el texto generados y salía como un recuadro vacío."""
    v = imagen(imagen_boton)
    v["visualContainerObjects"]["visualLink"] = [{"properties": {
        "show": lit("true"), "type": txt("PageNavigation"), "navigationSection": txt(pagina)}}]
    return v


# ---------------------------------------------------------------- diseño 3: menú lateral, cabecera blanca y paneles
# El fondo de cada página (generar_imagenes.fondo_pagina) lleva el menú lateral, la cabecera, los paneles blancos y
# los textos fijos (títulos, etiquetas de las cifras, hallazgos y notas). Aquí se define dónde va cada panel y se
# colocan encima los objetos visuales, transparentes y sin título.
X0, Y0, X1, Y1 = 92, 80, ANCHO - 20, ALTO - 20   # zona de contenido: a la izquierda el menú, arriba la cabecera
HUECO = 12
TINTA, GRIS_T, TEXTO_T = "#264653", "#6B7C85", "#3D4F57"
TEAL, CORAL, ARENA, VERDE = "#2A9D8F", "#E76F51", "#E9C46A", "#8AB17D"
FONDOS = {}                                      # carpeta -> (archivo, título, subtítulo, menú activo, ops)


def fondo(pagina, titulo, subtitulo, activa):
    """Registra el fondo de una página y devuelve su lista de operaciones de dibujo."""
    ops = []
    FONDOS[pagina] = ("fondo_" + pagina + ".png", titulo, subtitulo, activa, ops)
    return ops


def panel(ops, x, y, w, h, titulo=None, subtitulo=None):
    """Panel blanco con título y subtítulo opcionales. Devuelve la «y» donde empieza el contenido."""
    ops.append({"op": "panel", "x": x, "y": y, "w": w, "h": h})
    yc = y + 10
    if titulo:
        ops.append({"op": "texto", "x": x + 16, "y": y + 10, "texto": titulo, "pt": 11, "estilo": "negrita"})
        yc = y + 34
    if subtitulo:
        ops.append({"op": "texto", "x": x + 16, "y": y + 31, "texto": subtitulo, "pt": 8.5, "color": GRIS_T})
        yc = y + 52
    return yc


def invisible(visual, titulo_auto=False):
    """Sin fondo, borde ni sombra (el panel ya está en la imagen) y, salvo que se pida, sin título."""
    banda(visual)
    if not titulo_auto:
        visual["visualContainerObjects"]["title"] = [{"properties": {"show": lit("false")}}]
    return visual


def enlace(imagen_png, pagina=None, atras=False):
    """Imagen con enlace: a una página (PageNavigation) o a la anterior (Back)."""
    v = imagen(imagen_png)
    props = {"show": lit("true"), "type": txt("Back" if atras else "PageNavigation")}
    if not atras:
        props["navigationSection"] = txt(pagina)
    v["visualContainerObjects"]["visualLink"] = [{"properties": props}]
    v["visualContainerObjects"]["title"] = [{"properties": {"show": lit("false")}}]
    return v


def menu(pid, activa):
    """Zonas transparentes con enlace sobre los 4 iconos del menú lateral dibujado en el fondo."""
    destinos = [RESUMEN, EXPLORADOR, SENALES, FACTORES, CONFIANZA]
    return [contenedor(_id(pid, "menu", d), 0, 96 + i * 76, 72, 68, 90 + i, enlace("enlace.png", d))
            for i, d in enumerate(destinos) if i != activa]


def cifra(medida, pt=22, color_valor=TINTA):
    """Tarjeta clásica con solo el valor (la etiqueta está dibujada en el fondo), centrada y sin abreviar."""
    return invisible({"visualType": "card",
                      "query": {"queryState": {"Values": {"projections": [proy(*medida)]}}},
                      "objects": {"labels": [{"properties": {"fontSize": lit(f"{pt}D"), "color": color(color_valor),
                                                             "labelDisplayUnits": lit("1D")}}],
                                  "categoryLabels": [{"properties": {"show": lit("false")}}]}})


def tarjeta_cifra(ops, v, pid, x, y, w, h, etiqueta, medida, acento=None, nota=None, z=20, tooltip=None,
                  filtros=None, color_valor=TINTA):
    """Panel con etiqueta arriba, valor en el centro y nota opcional abajo; barra de color a la izquierda."""
    panel(ops, x, y, w, h)
    if acento:
        ops.append({"op": "barra", "x": x, "y": y + 14, "w": 4, "h": h - 28, "color": acento})
    ops.append({"op": "texto", "x": x + w / 2, "y": y + 9, "texto": etiqueta, "pt": 9, "estilo": "semi",
                "color": GRIS_T, "anchor": "ma"})
    if nota:
        ops.append({"op": "texto", "x": x + w / 2, "y": y + h - 21, "texto": nota, "pt": 8, "color": GRIS_T, "anchor": "ma"})
    visual = cifra(medida, color_valor=color_valor)
    if tooltip:
        con_tooltip(visual, tooltip)
    v.append(contenedor(_id(pid, "cifra", etiqueta), x + 8, y + 26, w - 16, h - (52 if nota else 34), z, visual,
                        filtros=filtros))


def segmentador_parametro(tabla, valor_inicial):
    """Segmentador de un parámetro de campo: lista de una sola opción, con una opción elegida al abrir."""
    filtro = {"Version": 2, "From": [{"Name": "p", "Entity": tabla, "Type": 0}],
              "Where": [{"Condition": {"In": {
                  "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "p"}}, "Property": tabla}}],
                  "Values": [[{"Literal": {"Value": f"'{valor_inicial}'"}}]]}}}]}
    return {"visualType": "slicer",
            "query": {"queryState": {"Values": {"projections": [proy(col(tabla, tabla), tabla)]}}},
            "objects": {"data": [{"properties": {"mode": txt("Basic")}}],
                        # sin encabezado: el título del panel ya dice «Ver por» o «Medir»
                        "header": [{"properties": {"show": lit("false")}}],
                        # letra de 10 pt: con la del tema, las 5 opciones de «Ver por» pedían scroll
                        "items": [{"properties": {"textSize": lit("10D")}}],
                        "selection": [{"properties": {"singleSelect": lit("true"), "strictSingleSelect": lit("true")}}],
                        "general": [{"properties": {"filter": {"filter": filtro}}}]}}


def barras_parametro():
    """Barras cuyo eje («Ver por») y cuyo valor («Medir») los elige el usuario con los parámetros de campo."""
    def rol(tabla, activo):
        p = proy(col(tabla, tabla))
        if activo:
            p["active"] = True
        return {"projections": [p], "fieldParameters": [{"parameterExpr": col(tabla, tabla), "index": 0, "length": 1}]}
    v = {"visualType": "clusteredBarChart",
         "query": {"queryState": {"Category": rol(VP, True), "Y": rol(MD, False)}},
         # sin eje de valores: cada barra lleva su etiqueta, con el número completo (140, no «0 mil»)
         "objects": {"labels": [{"properties": {"show": lit("true"), "labelDisplayUnits": lit("1D")}}],
                     "valueAxis": [{"properties": {"show": lit("false"), "showAxisTitle": lit("false")}}]}}
    eje_largo(v["objects"], 35)
    return v


KPIS = [("KPI_ESTRES_ALTO", "Estrés Alto (%)", CORAL, "de los registros"),
        ("KPI_BRECHA_GENERO", "Brecha M − H (pts)", ARENA, "ansiedad DASS-42, 18-25"),
        ("KPI_RIESGO_CRITICO", "Riesgo crítico (%)", CORAL, "ideación + depresión"),
        ("KPI_TASA_TRATAMIENTO", "Tratamiento (%)", TEAL, "busca tratamiento"),
        ("KPI_DISCRIMINANTE_LIWC", "Ratio LIWC", TINTA, "ansiedad: con / sin estrés"),
        ("KPI_COBERTURA_DEMO", "Cobertura (%)", VERDE, "con datos demográficos")]

HALLAZGOS = [
    ("1", "Las mujeres y los menores de 18 concentran más estrés Alto",
     "39,1 % en mujeres frente a 32,0 % en hombres (5 de 6 fuentes). 48,3 % en menores de 18 frente a 18,0 % en mayores de 50.",
     "boton_explorar.png", EXPLORADOR, CORAL),
    ("2", "Buscar ayuda depende de los antecedentes familiares, no del estrés",
     "≈ 72 % busca tratamiento con antecedentes frente a ≈ 35 % sin ellos, igual en los tres niveles de estrés.",
     "boton_senales.png", SENALES, TEAL),
    ("3", "El lenguaje delata el estrés y los modelos lo detectan",
     "2,58 veces más vocabulario de ansiedad en los textos con estrés. AUC de 0,73 a 0,84: señal real pero moderada.",
     "boton_senales.png", SENALES, TINTA),
    ("4", "Datos fiables, con límites conocidos",
     "49 reglas de calidad y 0 errores; 3 datasets sintéticos excluidos. La edad solo consta en el 20,7 % de los registros.",
     "boton_calidad.png", CONFIANZA, VERDE),
]


def limpio(visual):
    """Sin títulos de eje ni eje de valores (las barras llevan su etiqueta y el panel ya dice qué se mide)."""
    o = visual.setdefault("objects", {})
    cat = o.setdefault("categoryAxis", [{"properties": {}}])
    cat[0]["properties"]["showAxisTitle"] = lit("false")
    o["valueAxis"] = [{"properties": {"show": lit("false"), "showAxisTitle": lit("false")}}]
    return visual


def nota_con_iconos(ops, x, y, ancho, filas, pt=9.5, separacion=10):
    """Lista de frases con un icono teal delante (paneles «Cómo leer»); la dibuja generar_imagenes.py."""
    ops.append({"op": "lista", "x": x, "y": y, "ancho": ancho, "filas": filas, "color": TEAL, "pt": pt,
                "separacion": separacion})


def pagina_resumen():
    p = "p0"
    ops = fondo(RESUMEN, "Estrés estudiantil: qué encontramos", "Resumen del TFM · Business Analytics e IA", 0)
    v = menu(p, 0)
    # Fila 1: los 6 KPIs del DWH (al pasar el ratón, su definición y su histórico de ejecuciones)
    w = (X1 - X0 - 5 * HUECO) / 6
    for i, (codigo, nombre, acento, nota) in enumerate(KPIS):
        tarjeta_cifra(ops, v, p, X0 + i * (w + HUECO), Y0, w, 92, nombre,
                      (med(KPI, "Valor KPI (última ejecución)"), nombre), acento=acento, nota=nota, z=20 + i,
                      tooltip=TOOLTIP_KPI, filtros=[incluir(KPIC, "codigo", [codigo])])
    # Fila 2: los 4 hallazgos (texto en el fondo), cada uno con un botón a la página donde se ve
    wh = (X1 - X0 - 3 * HUECO) / 4
    for i, (n, titulo, dato, boton, destino, acento) in enumerate(HALLAZGOS):
        x = X0 + i * (wh + HUECO)
        panel(ops, x, 188, wh, 188)
        ops.append({"op": "circulo", "x": x + 28, "y": 214, "r": 12, "color": acento, "texto": n})
        ops.append({"op": "texto", "x": x + 48, "y": 207, "texto": "HALLAZGO", "pt": 7.5, "estilo": "semi", "color": GRIS_T})
        ops.append({"op": "parrafos", "x": x + 16, "y": 232, "ancho": wh - 32,
                    "parrafos": [(titulo, 10.5, "negrita", TINTA, 4), (dato, 8.5, "normal", TEXTO_T, 0)]})
        v.append(contenedor(_id(p, "ir", n), x + 16, 340, 120, 28, 40 + i, boton_ir(boton, destino)))
    # Fila 3: el nivel de estrés por bloque y cómo leer el informe
    wg = 760
    yc = panel(ops, X0, 392, wg, Y1 - 392, "Nivel de estrés en cada bloque", "% de registros de las 9 fuentes reales")
    v.append(contenedor(_id(p, "niveles"), X0 + 8, yc, wg - 16, Y1 - yc - 8, 50,
                        invisible(barras100(col(DS, "bloque"), "Bloque", (med(H, "Registros"), "Registros"),
                                            (col(NE, "nivel"), "Nivel de estrés"),
                                            {"Bajo": "#2A9D8F", "Moderado": "#E9C46A", "Alto": "#E76F51"})),
                        filtros=[NIVELES]))
    xl = X0 + wg + HUECO
    yc = panel(ops, xl, 392, X1 - xl, Y1 - 392, "Cómo leer este informe")
    nota_con_iconos(ops, xl + 16, yc + 6, X1 - xl - 32, [
        ("", "319.318 registros de 9 fuentes públicas reales, en 4 bloques. Los 3 datasets sintéticos no cuentan."),
        ("", "Cada fuente define «Alto» a su manera y la mayor aporta el 81,8 % de los registros: compara tendencias, "
                   "no niveles entre fuentes."),
        ("", "Pasa el ratón por un KPI para ver qué mide y su histórico."),
        ("", "Clic derecho en un dataset → Obtener detalles abre su ficha.")])
    return v


def pagina_explorador():
    p = "p1"
    ops = fondo(EXPLORADOR, "Explorador: ¿quién tiene más estrés?",
                "Elige «Ver por» y «Medir»; en el árbol, pulsa «+» para desglosar. «No reportado» no se muestra", 1)
    v = menu(p, 1)
    # Columna izquierda: los dos parámetros de campo y los 4 filtros de la página
    wi = 220
    yc = panel(ops, X0, Y0, wi, 184, "Ver por")
    v.append(contenedor(_id(p, "verpor"), X0 + 8, yc, wi - 16, Y0 + 184 - yc - 6, 10,
                        invisible(segmentador_parametro(VP, "Género"))))
    yc = panel(ops, X0, 276, wi, 124, "Medir")
    v.append(contenedor(_id(p, "medir"), X0 + 8, yc, wi - 16, 400 - yc - 6, 11,
                        invisible(segmentador_parametro(MD, "% estrés Alto"))))
    yc = panel(ops, X0, 412, wi, Y1 - 412, "Filtros", "Afectan a toda la página")
    campos = [(col(DS, "bloque"), "Bloque"), (col(G, "nombre"), "Género"),
              (col(E, "rango"), "Rango de edad"), (col(ED, "nivel"), "Nivel educativo")]
    for i, (c, n) in enumerate(campos):
        seg = segmentador(c, n)
        # encabezado a 10 pt: con el del tema (más grande) se montaba sobre el desplegable
        seg["objects"]["header"] = [{"properties": {"textSize": lit("10D")}}]
        v.append(contenedor(_id(p, "seg", n), X0 + 8, yc + i * 58, wi - 16, 56, 15 + i, invisible(seg)))
    # Zona principal: la gráfica que cambia con los parámetros (con su título automático, que dice qué se ve),
    # las 3 cifras de la selección y, debajo, el árbol de descomposición
    x0 = X0 + wi + HUECO
    wc = 180
    wb = X1 - x0 - wc - HUECO
    panel(ops, x0, Y0, wb, 256)
    v.append(contenedor(_id(p, "principal"), x0 + 8, Y0 + 6, wb - 16, 244, 30,
                        con_tooltip(invisible(barras_parametro(), titulo_auto=True), TOOLTIP)))
    for i, (m, n) in enumerate([("Registros", "Registros"), ("% Estrés Alto", "% estrés Alto"),
                                 ("Fuentes en la selección", "Fuentes")]):
        tarjeta_cifra(ops, v, p, X1 - wc, Y0 + i * 88, wc, 80, n, (med(H, m), n), acento=[TEAL, CORAL, TINTA][i], z=12 + i)
    # Sin subtítulo (la cabecera ya dice «pulsa «+»»): con 18 px más, la flecha inferior del árbol no se recorta
    yc = panel(ops, x0, 348, X1 - x0, Y1 - 348, "¿Dónde se concentra el estrés Alto? (árbol de descomposición)")
    v.append(contenedor(_id(p, "arbol"), x0 + 8, yc, X1 - x0 - 16, Y1 - yc - 6, 31,
                        # «Explorar % estrés Alto» deja en blanco las ramas «No reportado», que el árbol no muestra
                        invisible(arbol((med(H, "Explorar % estrés Alto"), "% estrés Alto"),
                                        [(col(DS, "bloque"), "Bloque"), (col(DS, "dataset"), "Dataset"),
                                         (col(G, "nombre"), "Género"), (col(E, "rango"), "Rango de edad"),
                                         (col(ED, "nivel"), "Nivel educativo")]))))
    return v


def pagina_senales():
    p = "p2"
    ops = fondo(SENALES, "Señales: qué explica el estrés y cómo se detecta",
                "Lenguaje, búsqueda de ayuda y modelos predictivos", 2)
    v = menu(p, 2)
    w = (X1 - X0 - HUECO) / 2
    xd = X0 + w + HUECO
    ALTO_SUP = 330
    yc = panel(ops, X0, Y0, w, ALTO_SUP, "El lenguaje delata el estrés",
               "Vocabulario de ansiedad (LIWC) en los 10 foros: textos con estrés frente a sin estrés")
    v.append(contenedor(_id(p, "liwc"), X0 + 8, yc, w - 16, Y0 + ALTO_SUP - yc - 6, 30,
                        invisible(limpio(barras(col(SUB, "nombre"), "Subreddit",
                                                [(med(NLP, "LIWC ansiedad (estrés Alto)"), "Con estrés"),
                                                 (med(NLP, "LIWC ansiedad (estrés Bajo)"), "Sin estrés")])))))
    yc = panel(ops, xd, Y0, w, ALTO_SUP, "Buscar ayuda depende de los antecedentes, no del estrés",
               "% que busca tratamiento por nivel de estrés y antecedentes familiares")
    v.append(contenedor(_id(p, "trat"), xd + 8, yc, w - 16, Y0 + ALTO_SUP - yc - 6, 31,
                        invisible(limpio(barras(col(NE, "nivel"), "Nivel de estrés",
                                                [(med(TRAT, "% Búsqueda de tratamiento"), "% busca tratamiento")],
                                                serie=(col(TRAT, "antecedentes_familiares"), "Antecedentes familiares"),
                                                tipo="clusteredColumnChart", orden=col(NE, "nivel")))),
                        filtros=[NIVELES]))
    y2 = Y0 + ALTO_SUP + HUECO
    yc = panel(ops, X0, y2, w, Y1 - y2, "Los modelos detectan el estrés",
               "AUC del mejor modelo por fuente (0,5 = azar; 1 = perfecto)")
    v.append(contenedor(_id(p, "auc"), X0 + 8, yc, w - 16, Y1 - yc - 6, 32,
                        con_tooltip(invisible(limpio(barras(col(MOD, "dataset"), "Dataset", [(med(MOD, "AUC medio"), "AUC")],
                                                            largo=55))), TOOLTIP),
                        filtros=MEJORES))
    wk = (w - 2 * HUECO) / 3
    for i, (m, n, acento) in enumerate([((med(NLP, "Ratio discriminante LIWC"), "Ratio LIWC ansiedad"), "Ratio LIWC ansiedad", TINTA),
                                         ((med(TRAT, "% Búsqueda de tratamiento"), "% busca tratamiento"), "% busca tratamiento", TEAL),
                                         ((med(MOD, "AUC medio sin alertas"), "AUC medio"), "AUC medio (sin alertas)", CORAL)]):
        tarjeta_cifra(ops, v, p, xd + i * (wk + HUECO), y2, wk, 92, n, m, acento=acento, z=33 + i)
    yc = panel(ops, xd, y2 + 104, w, Y1 - y2 - 104, "Lectura y cautelas")
    nota_con_iconos(ops, xd + 16, yc + 4, w - 32, [
        ("", "Con estrés se usan más palabras de ansiedad y un tono más negativo, en todos los foros."),
        ("", "Más estrés no lleva a pedir más ayuda: la brecha la marcan los antecedentes familiares."),
        ("", "Basta un modelo simple: la Regresión Logística queda a menos de 0,015 de AUC del mejor."),
        ("", "Alertas: Depression Student (AUC ≈ 1, posible etiqueta por fórmula) y Academic Stress (n = 140).")],
        pt=9, separacion=7)
    return v


def pagina_factores():
    """Influenciadores clave a toda la altura: con el detalle del factor elegido a la derecha caben 5 o 6 factores
    sin desplazarse. Recuperados de la versión entregada (estaban en Explorar) y, tras probarlos dentro de Señales,
    con página propia porque allí solo se veían 1 o 2 factores."""
    p = "p4"
    ops = fondo(FACTORES, "Factores: ¿qué eleva la probabilidad de estrés Alto?",
                "Influenciadores clave (IA de Power BI) sobre los registros de las 9 fuentes incluidas", 3)
    v = menu(p, 3)
    wn = 300
    wi = X1 - X0 - wn - HUECO
    yc = panel(ops, X0, Y0, wi, Y1 - Y0, "Qué eleva la probabilidad de cada nivel de estrés",
               "Elige el nivel arriba («Alto» para el estrés Alto). Analiza género, edad, estudios y bloque")
    # Analiza por registro la columna calculada vw_hechos_estres[nivel_estres], con Bajo / Moderado / Alto y las
    # 9 fuentes incluidas
    v.append(contenedor(_id(p, "influ"), X0 + 8, yc, wi - 16, Y1 - yc - 8, 30,
                        invisible(influenciadores((col(H, "nivel_estres"), "Nivel de estrés"),
                                                  [(col(G, "nombre"), "Género"), (col(E, "rango"), "Rango de edad"),
                                                   (col(ED, "nivel"), "Nivel educativo"), (col(DS, "bloque"), "Bloque")])),
                        filtros=[incluir(H, "nivel_estres", ["Bajo", "Moderado", "Alto"]), INCLUIDOS]))
    xn = X0 + wi + HUECO
    tarjeta_cifra(ops, v, p, xn, Y0, wn, 104, "% estrés Alto (referencia)", (med(H, "% Estrés Alto"), "% estrés Alto"),
                  acento=CORAL, nota="cada factor se compara con el resto", z=40)
    yc = panel(ops, xn, Y0 + 104 + HUECO, wn, Y1 - Y0 - 104 - HUECO, "Cómo leer esta página")
    # iconos: información, cursor (pulsar), aviso (efecto de la fuente) y personas (grupos)
    nota_con_iconos(ops, xn + 16, yc + 6, wn - 32, [
        ('\ue946', "«1,70x» quiere decir que, con ese valor, el estrés Alto es 1,70 veces más probable que en el resto."),
        ('\ue8b0', "Pulsa un factor para ver, a la derecha, su gráfica frente a la media."),
        ('\ue7ba', "«No reportado» en género o edad señala fuentes que no recogen ese dato: es un efecto de la fuente, "
               "no de las personas."),
        ('\ue716', "«Segmentos principales» muestra grupos con varios factores a la vez. Es asociación, no causa.")],
        pt=9, separacion=8)
    return v


def pagina_confianza():
    p = "p3"
    ops = fondo(CONFIANZA, "Confianza: ¿podemos fiarnos de los datos?", "Reglas de calidad, completitud y fuentes", 4)
    v = menu(p, 4)
    w = (X1 - X0 - 5 * HUECO) / 6
    cifras = [((med(CR, "Reglas"), "Reglas"), "Reglas evaluadas", TEAL, None),
              ((med(CR, "% reglas superadas"), "% superadas"), "% superadas", TEAL, None),
              ((med(CR, "Reglas con aviso"), "Con aviso"), "Con aviso", ARENA, "#C9A227"),
              ((med(CR, "Reglas con error"), "Con error"), "Con error", CORAL, None),
              ((med(FU, "Datasets incluidos"), "Datasets incluidos"), "Datasets incluidos", TINTA, None),
              ((med(FU, "Datasets sintéticos"), "Sintéticos excluidos"), "Sintéticos excluidos", VERDE, None)]
    for i, (m, n, acento, color_valor) in enumerate(cifras):
        tarjeta_cifra(ops, v, p, X0 + i * (w + HUECO), Y0, w, 92, n, m, acento=acento, z=20 + i,
                      color_valor=color_valor or TINTA)
    wd = 400
    yc = panel(ops, X0, 188, wd, Y1 - 188, "Reglas por dimensión de calidad", "Ningún error: los avisos tienen tratamiento")
    v.append(contenedor(_id(p, "dimension"), X0 + 8, yc, wd - 16, Y1 - yc - 6, 30,
                        invisible(limpio(barras_apiladas(col(CR, "dimension"), "Dimensión", (med(CR, "Reglas"), "Reglas"),
                                                         (col(CR, "estado"), "Estado"), COLORES_ESTADO)))))
    x1, w1 = X0 + wd + HUECO, X1 - X0 - wd - HUECO
    yc = panel(ops, x1, 188, w1, 372, "Completitud por dataset",
               "% de registros con cada dato · pasa el ratón por un dataset para ver su resumen")
    v.append(contenedor(_id(p, "completitud"), x1 + 8, yc, w1 - 16, 560 - yc - 6, 31,
                        con_tooltip(invisible(tabla([(col(DS, "dataset"), "Dataset"), (med(H, "Registros (12 fuentes)"), "Registros"),
                                                     (med(H, "% género informado"), "Género"), (med(H, "% edad informada"), "Edad"),
                                                     (med(H, "% nivel educativo informado"), "Estudios"),
                                                     (med(H, "% nivel de estrés asignado"), "Nivel de estrés")], totales=True,
                                                    anchos=[(col(DS, "dataset"), 230), (med(H, "Registros (12 fuentes)"), 95),
                                                            (med(H, "% género informado"), 85), (med(H, "% edad informada"), 85),
                                                            (med(H, "% nivel educativo informado"), 85),
                                                            (med(H, "% nivel de estrés asignado"), 110)])), TOOLTIP)))
    yc = panel(ops, x1, 572, w1, Y1 - 572, "Cómo leer esta página")
    ops.append({"op": "parrafos", "x": x1 + 16, "y": yc + 2, "ancho": w1 - 32, "parrafos": [
        ("Los 10 avisos son incidencias conocidas con su tratamiento (nulos recodificados, registros excluidos). La "
         "limitación real es la completitud: la edad solo consta en el 20,7 % de los registros.", 9, "normal", TEXTO_T, 4),
        ("Clic derecho en un dataset → Obtener detalles: su ficha, cómo mide el estrés y su mejor modelo.",
         9, "normal", TEXTO_T, 0)]})
    return v


def pagina_detalle():
    """Ficha del dataset: página de obtención de detalles (drill-through) sobre vw_dim_dataset[dataset]."""
    p = "p8"
    ops = fondo(DETALLE, "Ficha del dataset", "Clic derecho en un dataset → Obtener detalles. «Volver» regresa a la página anterior", None)
    v = menu(p, None)
    ws = X1 - X0
    v.append(contenedor(_id(p, "volver"), X0, Y0, 120, 30, 5, enlace("boton_volver.png", atras=True)))
    v.append(contenedor(_id(p, "ficha"), X0, 120, ws, 100, 10, blanco(
        tabla([(col(DS, "dataset"), "Dataset"), (col(DS, "bloque"), "Bloque"), (col(DS, "calidad"), "Calidad"),
               (col(DS, "uso_modelado"), "Modelado"), (col(FU, "variable_nativa"), "Cómo mide el estrés"),
               (col(FU, "criterio"), "Criterio Bajo / Moderado / Alto")],
              anchos=[(col(DS, "dataset"), 190), (col(DS, "bloque"), 140), (col(DS, "calidad"), 75),
                      (col(DS, "uso_modelado"), 80), (col(FU, "variable_nativa"), 250), (col(FU, "criterio"), 390)]))))
    v.append(contenedor(_id(p, "kpis"), X0, 232, ws, 88, 11, blanco(tarjetas([
        (med(H, "Registros"), "Registros"), (med(H, "% Estrés Alto"), "% estrés Alto"),
        (med(H, "% Estrés Moderado"), "% Moderado"), (med(H, "Cobertura demográfica"), "Cobertura")]))))
    w = (ws - 2 * HUECO) / 3
    v.append(contenedor(_id(p, "anillo"), X0, 332, w, 176, 20,
                        blanco(anillo(col(NE, "nivel"), "Nivel de estrés", (med(H, "Registros"), "Registros"))),
                        filtros=[NIVELES], titulo="Distribución por nivel de estrés"))
    for i, (c, n, t) in enumerate([(col(G, "nombre"), "Género", G), (col(E, "rango"), "Rango de edad", E)]):
        prop = c["Column"]["Property"]
        v.append(contenedor(_id(p, "barra", n), X0 + (i + 1) * (w + HUECO), 332, w, 176, 21 + i,
                            blanco(barras(c, n, [(med(H, "% Estrés Alto"), "% estrés Alto")], tipo="clusteredColumnChart", orden=c)),
                            filtros=[excluir(t, prop, ["No reportado"])], titulo=f"% de estrés Alto por {n.lower()}"))
    v.append(contenedor(_id(p, "modelo"), X0, 520, ws, Y1 - 520, 25, blanco(
        tabla([(col(MOD, "modelo"), "Mejor modelo"), (col(MOD, "protocolo"), "Protocolo"),
               (col(MOD, "n_registros"), "n"), (col(MOD, "auc"), "AUC"), (col(MOD, "f1"), "F1"),
               (col(MOD, "accuracy"), "Accuracy"), (col(MOD, "alerta"), "Alerta")],
              anchos=[(col(MOD, "modelo"), 250), (col(MOD, "protocolo"), 120), (col(MOD, "n_registros"), 70),
                      (col(MOD, "auc"), 60), (col(MOD, "f1"), 60), (col(MOD, "accuracy"), 75),
                      (col(MOD, "alerta"), 470)])),
                        filtros=MEJORES, titulo="Mejor modelo del dataset (Objetivo 2)"))
    # Como en las páginas visibles: el panel blanco va dibujado en el fondo y el objeto visual, transparente encima
    for c in v:
        if c["visual"]["visualType"] != "image":
            pos = c["position"]
            panel(ops, pos["x"], pos["y"], pos["width"], pos["height"])
            banda(c["visual"])
    return v


def generar_fondos():
    """Dibuja los fondos de las páginas definidas (hay que llamar antes a las funciones de página)."""
    import importlib.util
    ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), "generar_imagenes.py")
    spec = importlib.util.spec_from_file_location("generar_imagenes", ruta)
    gi = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gi)
    for archivo, titulo, subtitulo, activa, ops in FONDOS.values():
        gi.fondo_pagina(archivo, titulo, subtitulo, activa, ops)
    print(f"  fondos dibujados: {len(FONDOS)}")


def pagina_tooltip():
    """Tooltip del dataset (320 × 240): aparece al pasar el ratón por un dataset."""
    p = "p9"
    return [contenedor(_id(p, "kpis"), 6, 6, 308, 72, 1, tarjetas([
                (med(H, "Registros"), "Registros"), (med(H, "% Estrés Alto"), "% estrés Alto")], tam=16)),
            contenedor(_id(p, "anillo"), 6, 84, 308, 150, 2,
                       anillo(col(NE, "nivel"), "Nivel", (med(H, "Registros"), "Registros")), filtros=[NIVELES],
                       titulo="Nivel de estrés")]


def pagina_tooltip_kpi():
    """Tooltip de los KPIs (TOOLTIP_KPI_TAM): qué mide el KPI y su histórico de ejecuciones (sustituye a la página «6 KPIs»).
    A 320 × 240 la definición y el histórico (3 ejecuciones) salían recortados, con barra de desplazamiento."""
    p = "p13"
    w = TOOLTIP_KPI_TAM[0] - 12
    return [contenedor(_id(p, "def"), 6, 6, w, 112, 1,
                       tabla([(col(KPIC, "descripcion"), "Qué mide")], anchos=[(col(KPIC, "descripcion"), w - 24)])),
            contenedor(_id(p, "hist"), 6, 126, w, TOOLTIP_KPI_TAM[1] - 132, 2,
                       tabla([(col(KPI, "fecha_ejecucion"), "Ejecución"), (med(KPI, "Valor KPI (última ejecución)"), "Valor")],
                             anchos=[(col(KPI, "fecha_ejecucion"), 220), (med(KPI, "Valor KPI (última ejecución)"), w - 244)]),
                       titulo="Histórico de ejecuciones")]


# ---------------------------------------------------------------- modelo: parámetros de campo del Explorador
_NO_REPORTADO = ('VAR nr = SELECTEDVALUE ( vw_dim_genero[nombre] ) = "No reportado" || SELECTEDVALUE ( vw_dim_rango_edad[rango] ) = "No reportado" '
                 '|| SELECTEDVALUE ( vw_dim_nivel_educativo[nivel] ) = "No reportado" RETURN IF ( nr, BLANK (), {m} )')
MEDIDAS_EXPLORADOR = [
    ("Explorar % estrés Alto", _NO_REPORTADO.format(m="[% Estrés Alto]"), "0.0%"),
    ("Explorar % estrés Moderado", _NO_REPORTADO.format(m="[% Estrés Moderado]"), "0.0%"),
    ("Explorar registros", _NO_REPORTADO.format(m="[Registros]"), "#,0"),
]
PARAMETROS = {
    VP: [("Género", "NAMEOF ( 'vw_dim_genero'[nombre] )"), ("Rango de edad", "NAMEOF ( 'vw_dim_rango_edad'[rango] )"),
         ("Nivel educativo", "NAMEOF ( 'vw_dim_nivel_educativo'[nivel] )"), ("Bloque", "NAMEOF ( 'vw_dim_dataset'[bloque] )"),
         ("Fuente", "NAMEOF ( 'vw_dim_dataset'[dataset] )")],
    MD: [("% estrés Alto", "NAMEOF ( 'vw_hechos_estres'[Explorar % estrés Alto] )"),
         ("% estrés Moderado", "NAMEOF ( 'vw_hechos_estres'[Explorar % estrés Moderado] )"),
         ("Registros", "NAMEOF ( 'vw_hechos_estres'[Explorar registros] )")],
}


def tabla_parametro(nombre, filas):
    """Parámetro de campo en TMDL: tabla calculada con (etiqueta, NAMEOF(campo), orden), como la crea Power BI Desktop."""
    import uuid
    q = lambda n: "'" + n + "'"
    campos, orden = nombre + " Campos", nombre + " Orden"
    filas_dax = ",\n".join(f'\t\t\t\t    ("{e}", {ref}, {i})' for i, (e, ref) in enumerate(filas))
    return "\n".join([
        f"table {q(nombre)}", f"\tlineageTag: {_tag(nombre)}", "",
        f"\tcolumn {q(nombre)}", f"\t\tlineageTag: {_tag(nombre, 'etiqueta')}", "\t\tsummarizeBy: none",
        "\t\tsourceColumn: [Value1]", f"\t\tsortByColumn: {q(orden)}", "",
        "\t\trelatedColumnDetails", f"\t\t\tgroupByColumn: {q(campos)}", "",
        "\t\tannotation SummarizationSetBy = Automatic", "",
        f"\tcolumn {q(campos)}", "\t\tisHidden", f"\t\tlineageTag: {_tag(nombre, 'campos')}", "\t\tsummarizeBy: none",
        "\t\tsourceColumn: [Value2]", f"\t\tsortByColumn: {q(orden)}", "",
        "\t\textendedProperty ParameterMetadata =", "\t\t\t\t{", '\t\t\t\t  "version": 3,', '\t\t\t\t  "kind": 2', "\t\t\t\t}", "",
        "\t\tannotation SummarizationSetBy = Automatic", "",
        f"\tcolumn {q(orden)}", "\t\tisHidden", "\t\tformatString: 0", f"\t\tlineageTag: {_tag(nombre, 'orden')}",
        "\t\tsummarizeBy: sum", "\t\tsourceColumn: [Value3]", "",
        "\t\tannotation SummarizationSetBy = Automatic", "",
        f"\tpartition {q(nombre)} = calculated", "\t\tmode: import", "\t\tsource =", "\t\t\t\t{", filas_dax, "\t\t\t\t}", "",
        f"\tannotation PBI_Id = {uuid.uuid5(uuid.NAMESPACE_URL, 'tfm-estres/param/' + nombre).hex}", ""])


def modelo_explorador():
    medidas_en("vw_hechos_estres", "Explorador", MEDIDAS_EXPLORADOR)
    for nombre, filas in PARAMETROS.items():
        open(os.path.join(TABLAS, nombre + ".tmdl"), "w", encoding="utf-8", newline="\n").write(tabla_parametro(nombre, filas))
    ruta = os.path.join(os.path.dirname(TABLAS), "model.tmdl")
    t = open(ruta, encoding="utf-8").read()
    for nombre in PARAMETROS:
        ref = f"ref table '{nombre}'\n" if " " in nombre else f"ref table {nombre}\n"
        if ref not in t:
            t = t.replace("ref table vw_modelo_resultados\n", "ref table vw_modelo_resultados\n" + ref, 1)
    open(ruta, "w", encoding="utf-8", newline="\n").write(t)


# ---------------------------------------------------------------- modelo
def ajustar_modelo():
    orden = {"vw_dim_rango_edad.tmdl": ("rango", "id_rango_edad"),
             "vw_dim_nivel_estres.tmdl": ("nivel", "id_nivel_estres"),
             "vw_dim_nivel_educativo.tmdl": ("nivel", "id_nivel_educativo")}
    for archivo, (columna, por) in orden.items():
        ruta = os.path.join(TABLAS, archivo)
        t = open(ruta, encoding="utf-8").read()
        if "sortByColumn" not in t:
            t = t.replace(f"\t\tsourceColumn: {columna}\n",
                          f"\t\tsourceColumn: {columna}\n\t\tsortByColumn: {por}\n", 1)
            open(ruta, "w", encoding="utf-8", newline="\n").write(t)
    # Formatos de columna (y sin suma automática): métricas con 3 decimales, recuentos sin decimales
    for archivo, formatos in (
            ("vw_modelo_resultados.tmdl", {"n_registros": "#,0", "accuracy": "0.000", "f1": "0.000", "auc": "0.000",
                                           "auc_desv": "0.000", "brecha_acc": "0.000", "es_mejor_modelo": None}),
            ("vw_dim_dataset.tmdl", {"n_filas": "#,0"})):
        ruta = os.path.join(TABLAS, archivo)
        t = open(ruta, encoding="utf-8").read()
        for c, fmt in formatos.items():
            patron = re.compile(rf"(\tcolumn {c}\n(?:\t\t.*\n|\n)*?)(?=\tcolumn |\tpartition |\tmeasure )")

            def arreglar(m, fmt=fmt):
                b = (m.group(1).replace("summarizeBy: sum", "summarizeBy: none")
                     .replace("SummarizationSetBy = Automatic", "SummarizationSetBy = User"))
                if fmt and "formatString:" not in b:
                    b = re.sub(r"(\t\tdataType: \w+\n)", rf"\1\t\tformatString: {fmt}\n", b, count=1)
                return b

            t = patron.sub(arreglar, t)
        open(ruta, "w", encoding="utf-8", newline="\n").write(t)
    # Fecha de ejecución de los KPIs sin segundos (22/10/2026 13:36 en lugar de 22/10/2026 13:36:30)
    ruta = os.path.join(TABLAS, "dwh_kpi_resultados.tmdl")
    t = open(ruta, encoding="utf-8").read()
    t = re.sub(r"(\tcolumn fecha_ejecucion\n\t\tdataType: dateTime\n\t\tformatString: )[^\n]*",
               r"\1dd/mm/yyyy hh:nn", t, count=1)
    open(ruta, "w", encoding="utf-8", newline="\n").write(t)
    # Nivel de estrés como columna calculada de la tabla de hechos: los influenciadores clave analizan por fila de
    # la tabla del campo objetivo, así que el objetivo tiene que estar en los hechos (no en la dimensión)
    ruta = os.path.join(TABLAS, "vw_hechos_estres.tmdl")
    t = open(ruta, encoding="utf-8").read()
    if "column nivel_estres" not in t:
        columna = ("\tcolumn nivel_estres = RELATED ( vw_dim_nivel_estres[nivel] )\n"
                   "\t\tdataType: string\n"
                   "\t\tlineageTag: 6c1f0e2a-7d3b-4f6e-9a51-2b8f3c4d5e61\n"
                   "\t\tsummarizeBy: none\n\n"
                   "\t\tannotation SummarizationSetBy = Automatic\n\n")
        i = t.index("\tpartition ")
        t = t[:i] + columna + t[i:]
        open(ruta, "w", encoding="utf-8", newline="\n").write(t)
    modelo_calidad()


# ---------------------------------------------------------------- modelo: calidad del dato
def _tag(*partes):
    """lineageTag estable (el mismo en cada ejecución) a partir del nombre del objeto."""
    import uuid
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "tfm-estres/" + "/".join(partes)))


def _tabla_tmdl(nombre, columnas, medidas):
    """columnas: [(nombre, "texto"|"numero", formato|None, oculta)]; medidas: [(nombre, DAX, formato)]."""
    def ident(n):
        return n if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", n) else "'" + n + "'"
    t = [f"table {nombre}", f"\tlineageTag: {_tag(nombre)}", ""]
    for m, dax, fmt in medidas:
        t += [f"\tmeasure {ident(m)} = {dax}", f"\t\tformatString: {fmt}", "\t\tdisplayFolder: Calidad del dato",
              f"\t\tlineageTag: {_tag(nombre, 'medida', m)}", ""]
    for c, tipo, fmt, oculta in columnas:
        t += [f"\tcolumn {c}", f"\t\tdataType: {'string' if tipo == 'texto' else 'double'}"]
        if fmt:
            t.append(f"\t\tformatString: {fmt}")
        if oculta:
            t.append("\t\tisHidden")
        t += [f"\t\tlineageTag: {_tag(nombre, c)}", "\t\tsummarizeBy: none", f"\t\tsourceColumn: {c}", ""]
        if tipo != "texto" and not fmt:
            t += ['\t\tannotation PBI_FormatHint = {"isGeneralNumber":true}', ""]
    t += [f"\tpartition {nombre} = m", "\t\tmode: import", "\t\tsource =", "\t\t\t\tlet",
          f'\t\t\t\t\tOrigen = fnTabla("{nombre}")', "\t\t\t\tin", "\t\t\t\t\tOrigen", ""]
    return "\n".join(t) + "\n"


TABLAS_CALIDAD = {
    CR: ([("id_regla", "numero", None, True), ("id_dataset", "numero", None, True), ("regla", "texto", None, False),
          ("dimension", "texto", None, False), ("evaluados", "numero", "#,0", False), ("incumplen", "numero", "#,0", False),
          ("pct_incumplen", "numero", "0.00", False), ("estado", "texto", None, False), ("accion", "texto", None, False),
          ("fase", "texto", None, False)],
         [("Reglas", "COUNTROWS ( dwh_calidad_reglas )", "#,0"),
          ("Reglas OK", 'CALCULATE ( [Reglas], dwh_calidad_reglas[estado] = "OK" ) + 0', "#,0"),
          ("Reglas con aviso", 'CALCULATE ( [Reglas], dwh_calidad_reglas[estado] = "AVISO" ) + 0', "#,0"),
          ("Reglas con error", 'CALCULATE ( [Reglas], dwh_calidad_reglas[estado] = "ERROR" ) + 0', "#,0"),
          ("% reglas superadas", "DIVIDE ( [Reglas OK], [Reglas] )", "0.0%")]),
    CC: ([("id_control", "numero", None, True), ("fase", "texto", None, False), ("control", "texto", None, False),
          ("resultado", "texto", None, False), ("estado", "texto", None, False), ("origen", "texto", None, False)],
         [("Controles", "COUNTROWS ( dwh_calidad_controles )", "#,0"),
          ("Controles superados", 'CALCULATE ( [Controles], dwh_calidad_controles[estado] = "OK" ) + 0', "#,0"),
          ("Controles con aviso", 'CALCULATE ( [Controles], dwh_calidad_controles[estado] = "AVISO" ) + 0', "#,0")]),
    # Metadatos de cada dataset (vista vw_fuentes): página «9 Fuentes»
    "vw_fuentes": ([("id_dataset", "numero", None, True), ("fuente", "texto", None, False),
                    ("n_columnas", "numero", "#,0", False), ("variable_nativa", "texto", None, False),
                    ("criterio", "texto", None, False)],
                   [("Datasets", "COUNTROWS ( vw_fuentes )", "#,0"),
                    ("Datasets incluidos", 'CALCULATE ( COUNTROWS ( vw_fuentes ), vw_dim_dataset[uso_modelado] = "incluido" ) + 0', "#,0"),
                    ("Datasets sintéticos", 'CALCULATE ( COUNTROWS ( vw_fuentes ), vw_dim_dataset[uso_modelado] = "excluido" ) + 0', "#,0"),
                    ("Columnas originales", "SUM ( vw_fuentes[n_columnas] )", "#,0")]),
}
# Relaciones de las tablas añadidas con la dimensión de datasets
RELACIONES_EXTRA = [(CR, "id_dataset"), ("vw_fuentes", "id_dataset")]
TEXTO_EXTRA = ("regla", "dimension", "estado", "accion", "fase", "control", "resultado", "origen",
               "fuente", "variable_nativa", "criterio")
# Completitud sobre los 12 datasets (sin filtrar uso_modelado): el id 0 es «No reportado» / «No aplica»
MEDIDAS_COMPLETITUD = [
    ("Registros (12 fuentes)", "COUNTROWS ( vw_hechos_estres )", "#,0"),
    ("% género informado", "DIVIDE ( CALCULATE ( COUNTROWS ( vw_hechos_estres ), vw_hechos_estres[id_genero] <> 0 ) + 0, COUNTROWS ( vw_hechos_estres ) )", "0.0%"),
    ("% edad informada", "DIVIDE ( CALCULATE ( COUNTROWS ( vw_hechos_estres ), vw_hechos_estres[id_rango_edad] <> 0 ) + 0, COUNTROWS ( vw_hechos_estres ) )", "0.0%"),
    ("% nivel educativo informado", "DIVIDE ( CALCULATE ( COUNTROWS ( vw_hechos_estres ), vw_hechos_estres[id_nivel_educativo] <> 0 ) + 0, COUNTROWS ( vw_hechos_estres ) )", "0.0%"),
    ("% nivel de estrés asignado", "DIVIDE ( CALCULATE ( COUNTROWS ( vw_hechos_estres ), vw_hechos_estres[id_nivel_estres] <> 0 ) + 0, COUNTROWS ( vw_hechos_estres ) )", "0.0%"),
]
# Media ponderada por respondentes de cada escala del DASS-42 (dwh_dass_severidad guarda la media por grupo)
_media_dass = "DIVIDE ( SUMX ( dwh_dass_severidad, dwh_dass_severidad[{c}] * dwh_dass_severidad[n_respondentes] ), SUM ( dwh_dass_severidad[n_respondentes] ) )"
MEDIDAS_EXTRA = [
    ("vw_hechos_estres", "6 Calidad del dato", MEDIDAS_COMPLETITUD),
    ("vw_modelo_resultados", "Comparación de modelos",
     [("Brecha de accuracy media", "AVERAGE ( vw_modelo_resultados[brecha_acc] )", "0.000")]),
    ("dwh_dass_severidad", "Perfil DASS-42",
     [("Depresión media DASS", _media_dass.format(c="depresion_media"), "0.0"),
      ("Ansiedad media DASS", _media_dass.format(c="ansiedad_media"), "0.0"),
      ("Estrés medio DASS", _media_dass.format(c="estres_medio"), "0.0")]),
]


def modelo_calidad():
    definicion = os.path.dirname(TABLAS)
    # 1. Tablas (se reescriben siempre: el generador es la fuente de verdad)
    for nombre, (columnas, medidas) in TABLAS_CALIDAD.items():
        open(os.path.join(TABLAS, nombre + ".tmdl"), "w", encoding="utf-8", newline="\n").write(
            _tabla_tmdl(nombre, columnas, medidas))
    # 2. Referencias y orden de consultas en model.tmdl
    ruta = os.path.join(definicion, "model.tmdl")
    t = open(ruta, encoding="utf-8").read()
    faltan = [n for n in TABLAS_CALIDAD if f"ref table {n}\n" not in t]
    if faltan:
        t = t.replace("ref table vw_modelo_resultados\n",
                      "ref table vw_modelo_resultados\n" + "".join(f"ref table {n}\n" for n in faltan), 1)
    faltan = [n for n in TABLAS_CALIDAD if f'"{n}"' not in t]
    if faltan:
        t = t.replace('"vw_modelo_resultados",', '"vw_modelo_resultados",' + "".join(f'"{n}",' for n in faltan), 1)
    open(ruta, "w", encoding="utf-8", newline="\n").write(t)
    # 3. Relación reglas → dataset
    ruta = os.path.join(definicion, "relationships.tmdl")
    t = open(ruta, encoding="utf-8").read()
    for tabla, c in RELACIONES_EXTRA:
        if f"fromColumn: {tabla}.{c}" not in t:
            t = t.rstrip("\n") + f"\n\nrelationship {_tag('rel', tabla, c)}\n\tfromColumn: {tabla}.{c}\n\ttoColumn: {DS}.{c}\n"
    open(ruta, "w", encoding="utf-8", newline="\n").write(t)
    # 4. Columnas de texto del origen CSV (fnTabla tipa el resto como número)
    ruta = os.path.join(definicion, "expressions.tmdl")
    t = open(ruta, encoding="utf-8").read()
    nuevas = [c for c in TEXTO_EXTRA if f'"{c}"' not in t.split("TextoCols = {", 1)[1].split("}", 1)[0]]
    if nuevas:
        t = re.sub(r"(TextoCols = \{[^}]*)\}", lambda x: x.group(1) + "," + ",".join(f'"{c}"' for c in nuevas) + "}", t, count=1)
        open(ruta, "w", encoding="utf-8", newline="\n").write(t)
    # 5. Medidas añadidas a tablas que ya existían (completitud, comparación de modelos y perfil DASS)
    for tabla, carpeta, medidas in MEDIDAS_EXTRA:
        medidas_en(tabla, carpeta, medidas)
    # 6. Familia del algoritmo de cada modelo (columna calculada): agrupa las variantes de Dreaddit (LIWC + …)
    #    con su algoritmo base, para comparar los mismos algoritmos en las 8 fuentes. Subcadenas sin tildes:
    #    en MySQL los nombres de los modelos no llevan tildes y en Supabase sí
    ruta = os.path.join(TABLAS, "vw_modelo_resultados.tmdl")
    t = open(ruta, encoding="utf-8").read()
    if "column familia" not in t:
        columna = ("\tcolumn familia = SWITCH ( TRUE (), CONTAINSSTRING ( vw_modelo_resultados[modelo], \"Baseline\" ), \"Baseline\", "
                   "CONTAINSSTRING ( vw_modelo_resultados[modelo], \"brido\" ), \"Híbrido texto\", "
                   "CONTAINSSTRING ( vw_modelo_resultados[modelo], \"TF-IDF\" ), \"Texto (TF-IDF)\", "
                   "CONTAINSSTRING ( vw_modelo_resultados[modelo], \"Regresi\" ), \"Regresión Logística\", "
                   "CONTAINSSTRING ( vw_modelo_resultados[modelo], \"Random Forest\" ), \"Random Forest\", "
                   "CONTAINSSTRING ( vw_modelo_resultados[modelo], \"XGBoost\" ), \"XGBoost\", \"Otro\" )\n"
                   "\t\tdataType: string\n"
                   f"\t\tlineageTag: {_tag('vw_modelo_resultados', 'familia')}\n"
                   "\t\tsummarizeBy: none\n\n"
                   "\t\tannotation SummarizationSetBy = Automatic\n\n")
        i = t.index("\tpartition ")
        t = t[:i] + columna + t[i:]
        open(ruta, "w", encoding="utf-8", newline="\n").write(t)


def medidas_en(tabla, carpeta, medidas):
    """Inserta o actualiza medidas en una tabla del modelo (el generador es la fuente de verdad de su expresión)."""
    ruta = os.path.join(TABLAS, tabla + ".tmdl")
    t = open(ruta, encoding="utf-8").read()
    bloque = ""
    for m, dax, fmt in medidas:
        if f"measure '{m}'" in t:
            t = re.sub(rf"(\tmeasure '{re.escape(m)}' = )[^\n]*", lambda x: x.group(1) + dax, t, count=1)
        else:
            bloque += (f"\tmeasure '{m}' = {dax}\n\t\tformatString: {fmt}\n\t\tdisplayFolder: {carpeta}\n"
                       f"\t\tlineageTag: {_tag(tabla, 'medida', m)}\n\n")
    if bloque:
        i = t.index("\tmeasure ") if "\tmeasure " in t else t.index("\tcolumn ")
        t = t[:i] + bloque + t[i:]
    open(ruta, "w", encoding="utf-8", newline="\n").write(t)


# ---------------------------------------------------------------- escritura
def _quitar_solo_lectura(funcion, ruta, _exc):
    # OneDrive marca carpetas como solo lectura y Windows no deja borrarlas así
    os.chmod(ruta, stat.S_IWRITE)
    funcion(ruta)


def borrar(carpeta):
    # Además, OneDrive puede bloquear unos segundos una carpeta recién vaciada: reintentar
    for intento in range(10):
        try:
            shutil.rmtree(carpeta, onexc=_quitar_solo_lectura)
            return
        except PermissionError:
            if intento == 9:
                raise
            time.sleep(1)


def escribir(pagina, visuales):
    carpeta = os.path.join(PAGINAS, pagina, "visuals")
    if os.path.isdir(carpeta):
        borrar(carpeta)
    for v in visuales:
        d = os.path.join(carpeta, v["name"])
        os.makedirs(d)
        with open(os.path.join(d, "visual.json"), "w", encoding="utf-8", newline="\n") as f:
            json.dump(v, f, ensure_ascii=False, indent=2)
    print(f"  {pagina}: {len(visuales)} objetos visuales")


ESQUEMA_PAGINA = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.0.0/schema.json"
ESQUEMA_PAGINAS = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/pagesMetadata/1.1.0/schema.json"
# (carpeta, nombre en el menú, función). Las tres últimas están ocultas: el menú no las muestra
PAGINAS_INFORME = [(RESUMEN, "Resumen", pagina_resumen), (EXPLORADOR, "Explorador", pagina_explorador),
                   (SENALES, "Señales", pagina_senales), (FACTORES, "Factores", pagina_factores),
                   (CONFIANZA, "Confianza", pagina_confianza),
                   (DETALLE, "Ficha del dataset", pagina_detalle), (TOOLTIP, "Tooltip del dataset", pagina_tooltip),
                   (TOOLTIP_KPI, "Tooltip del KPI", pagina_tooltip_kpi)]
VISIBLES = (RESUMEN, EXPLORADOR, SENALES, FACTORES, CONFIANZA)

IMAGENES = os.path.normpath(os.path.join(RAIZ, "imagenes"))
RECURSOS = os.path.join(RAIZ, "TFM_Estres.Report", "StaticResources", "RegisteredResources")
REPORTE = os.path.join(RAIZ, "TFM_Estres.Report", "definition", "report.json")


def config_pagina(carpeta):
    """Propiedades extra de page.json: fondo de las páginas visibles, drill-through y tooltips."""
    fondo_img = None
    if carpeta in FONDOS:
        # Fondo propio de la página (diseño 3): menú lateral, cabecera y paneles dibujados
        f = FONDOS[carpeta][0]
        fondo_img = {"objects": {"background": [{"properties": {
            "image": {"image": {"name": txt(f), "url": recurso(f), "scaling": txt("Fill")}},
            "transparency": lit("0D")}}]}}
    if carpeta in VISIBLES:
        return fondo_img
    if carpeta == DETALLE:
        campo = col(DS, "dataset")
        return {**(fondo_img or {}), "type": "Drillthrough", "visibility": "HiddenInViewMode",
                "pageBinding": {"name": "detalle_dataset", "type": "Drillthrough",
                                "parameters": [{"name": "detalle_dataset_param", "boundFilter": FILTRO_DETALLE,
                                                "fieldExpr": campo}]},
                "filterConfig": {"filters": [{"name": FILTRO_DETALLE, "field": campo, "type": "Categorical",
                                              "howCreated": "Drillthrough"}]}}
    if carpeta in (TOOLTIP, TOOLTIP_KPI):
        ancho, alto = TOOLTIP_KPI_TAM if carpeta == TOOLTIP_KPI else (320, 240)
        return {"type": "Tooltip", "visibility": "HiddenInViewMode", "width": ancho, "height": alto,
                "pageBinding": {"name": carpeta.split("_", 1)[1], "type": "Tooltip"}}
    return {}


def limpiar_paginas_antiguas():
    """Borra las carpetas de páginas que ya no forman parte del informe (las 11 de la versión entregada)."""
    vigentes = {c for c, _, _ in PAGINAS_INFORME}
    for c in sorted(os.listdir(PAGINAS)):
        if os.path.isdir(os.path.join(PAGINAS, c)) and c not in vigentes:
            borrar(os.path.join(PAGINAS, c))
            print(f"  página antigua borrada: {c}")


def escribir_paginas():
    for carpeta, nombre, _ in PAGINAS_INFORME:
        os.makedirs(os.path.join(PAGINAS, carpeta), exist_ok=True)
        pagina = {"$schema": ESQUEMA_PAGINA, "name": carpeta, "displayName": nombre,
                  "displayOption": "FitToPage", "height": ALTO, "width": ANCHO}
        pagina.update(config_pagina(carpeta))
        with open(os.path.join(PAGINAS, carpeta, "page.json"), "w", encoding="utf-8", newline="\n") as f:
            json.dump(pagina, f, ensure_ascii=False, indent=2)
    with open(os.path.join(PAGINAS, "pages.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump({"$schema": ESQUEMA_PAGINAS, "pageOrder": [c for c, _, _ in PAGINAS_INFORME],
                   "activePageName": PAGINAS_INFORME[0][0]}, f, ensure_ascii=False, indent=2)


def registrar_imagenes():
    """Copia powerbi/imagenes/*.png a StaticResources/RegisteredResources y las registra en report.json."""
    if not os.path.isdir(IMAGENES):
        print("  (sin imágenes: ejecuta antes generar_imagenes.py)")
        return
    os.makedirs(RECURSOS, exist_ok=True)
    archivos = sorted(f for f in os.listdir(IMAGENES) if f.lower().endswith(".png"))
    for f in archivos:
        shutil.copy2(os.path.join(IMAGENES, f), os.path.join(RECURSOS, f))
    rep = json.load(open(REPORTE, encoding="utf-8"))
    paquete = next(pq for pq in rep["resourcePackages"] if pq["type"] == "RegisteredResources")
    ya = {it["name"] for it in paquete["items"]}
    paquete["items"] += [{"name": f, "path": f, "type": "Image"} for f in archivos if f not in ya]
    with open(REPORTE, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(rep, fh, ensure_ascii=False, indent=2)
    print(f"  imágenes registradas: {len(archivos)}")


if __name__ == "__main__":
    # Primero se definen las páginas: así se sabe qué paneles dibujar en cada fondo
    visuales = {pagina: f() for pagina, _, f in PAGINAS_INFORME}
    generar_fondos()
    registrar_imagenes()
    limpiar_paginas_antiguas()
    escribir_paginas()
    for pagina, vs in visuales.items():
        escribir(pagina, vs)
    ajustar_modelo()
    modelo_explorador()
    print("Modelo ajustado (orden de categorías y resumen de métricas).")
