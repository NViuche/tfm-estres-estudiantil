"""Genera las imágenes del informe: iconos de los 4 bloques, fondo de las páginas y botones del Resumen.

Uso:
    python generar_imagenes.py

Escribe los PNG en ../powerbi/imagenes/. El generador de páginas (generar_paginas_pbir.py) los copia a
StaticResources/RegisteredResources del informe y los registra en report.json.
Iconos: tipografía Segoe Fluent Icons de Windows (SegoeIcons.ttf, o Segoe MDL2 Assets como respaldo),
en blanco sobre un círculo con los colores del tema «Bienestar».
"""
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
DESTINO = os.path.normpath(os.path.join(AQUI, "..", "powerbi", "imagenes"))
FUENTES = [r"C:\Windows\Fonts\SegoeIcons.ttf", r"C:\Windows\Fonts\segmdl2.ttf"]

# (archivo, glifo, color del círculo): colores del tema Bienestar
ICONOS = [
    ("icono_factores_internos.png", "\uE7BE", "#2A9D8F"),     # Education: presión académica
    ("icono_habitos_digitales.png", "\uE8EA", "#264653"),     # CellPhone: redes sociales y pantallas
    ("icono_percepcion_emocional.png", "\uE8BD", "#E76F51"),  # Message: texto y lenguaje
    ("icono_validacion_psicologica.png", "\uE95E", "#8AB17D"),  # Health: escalas clínicas
]


def hex_rgb(h, a=255):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


def icono(glifo, color, lado=192):
    """Círculo de color con el glifo en blanco, a 4x y reducido para suavizar los bordes."""
    fuente_ttf = next(f for f in FUENTES if os.path.exists(f))
    g = lado * 4
    im = Image.new("RGBA", (g, g), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, g - 1, g - 1), fill=hex_rgb(color))
    f = ImageFont.truetype(fuente_ttf, int(g * 0.5))
    x0, y0, x1, y1 = d.textbbox((0, 0), glifo, font=f)
    d.text(((g - (x1 - x0)) / 2 - x0, (g - (y1 - y0)) / 2 - y0), glifo, font=f, fill=(255, 255, 255, 255))
    return im.resize((lado, lado), Image.LANCZOS)


def fondo(ancho=1280, alto=720):
    """Fondo crema del tema con formas suaves en teal y arena: decorativo, sin restar legibilidad."""
    base = Image.new("RGBA", (ancho, alto), hex_rgb("#FAF6F0"))
    capa = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    d.ellipse((-260, 380, 520, 1100), fill=hex_rgb("#2A9D8F", 34))
    d.ellipse((900, -320, 1560, 300), fill=hex_rgb("#A8DADC", 60))
    d.ellipse((1020, 470, 1480, 930), fill=hex_rgb("#E9C46A", 40))
    d.ellipse((420, 610, 760, 950), fill=hex_rgb("#E76F51", 18))
    capa = capa.filter(ImageFilter.GaussianBlur(40))
    return Image.alpha_composite(base, capa).convert("RGB")


# Logos de origen: Objetivo3/recursos/logos en la carpeta de trabajo, recursos/logos en el repositorio
LOGOS = next((p for p in (os.path.normpath(os.path.join(AQUI, "..", "..", "recursos", "logos")),
                          os.path.normpath(os.path.join(AQUI, "..", "recursos", "logos"))) if os.path.isdir(p)),
             os.path.normpath(os.path.join(AQUI, "..", "recursos", "logos")))


def logos():
    """Logos de recursos/logos: recorta el margen transparente y guarda la versión original y una en blanco
    (para fondos oscuros como la banda teal). El nombre de salida es logo_<nombre>.png y logo_<nombre>_blanco.png."""
    if not os.path.isdir(LOGOS):
        return
    for f in sorted(os.listdir(LOGOS)):
        base, ext = os.path.splitext(f)
        if ext.lower() not in (".png", ".webp", ".jpg", ".jpeg", ".avif"):
            continue
        im = Image.open(os.path.join(LOGOS, f)).convert("RGBA")
        alfa = im.split()[3]
        # Sin fondo transparente no se puede pasar a blanco (saldría un rectángulo): se descarta
        if sum(1 for a in alfa.getdata() if a < 20) < 0.05 * im.size[0] * im.size[1]:
            print(f"  (descartado {f}: no tiene fondo transparente)")
            continue
        caja = alfa.point(lambda a: 255 if a > 10 else 0).getbbox()
        if caja:
            im = im.crop(caja)
        clave = base.lower()
        nombre = ("logo_unie" if "unie" in clave else "logo_inesdi" if "inesdi" in clave
                  else "logo_" + clave.replace("logo-", "").replace("logo_", "").replace(" ", "_"))
        im.save(os.path.join(DESTINO, nombre + ".png"), optimize=True)
        blanco = Image.new("RGBA", im.size, (255, 255, 255, 0))
        blanco.putalpha(im.split()[3])
        Image.merge("RGBA", (*Image.new("RGB", im.size, (255, 255, 255)).split(), im.split()[3])).save(
            os.path.join(DESTINO, nombre + "_blanco.png"), optimize=True)


# Botones de los hallazgos del Resumen: imagen con enlace a una página. El botón nativo de Power BI no
# aplicaba el relleno ni el texto generados y salía como un recuadro vacío.
BOTONES = [("boton_explorar.png", "Explorar →"), ("boton_senales.png", "Ver señales →"),
           ("boton_calidad.png", "Ver calidad →"), ("boton_volver.png", "← Volver")]


def boton(etiqueta, ancho=130, alto=32, color="#2A7F7F"):
    """Rectángulo redondeado teal con el texto en blanco, a 4x y reducido para suavizar."""
    k = 4
    im = Image.new("RGBA", (ancho * k, alto * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, ancho * k - 1, alto * k - 1), radius=8 * k, fill=hex_rgb(color))
    f = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 13 * k)
    x0, y0, x1, y1 = d.textbbox((0, 0), etiqueta, font=f)
    d.text(((ancho * k - (x1 - x0)) / 2 - x0, (alto * k - (y1 - y0)) / 2 - y0), etiqueta, font=f,
           fill=(255, 255, 255, 255))
    return im.resize((ancho * 2, alto * 2), Image.LANCZOS)


# ---------------------------------------------------------------- fondos de página (diseño 3)
# Cada página visible lleva de fondo una imagen con el menú lateral, la cabecera blanca y los paneles ya dibujados
# (con sus títulos y textos fijos). Los objetos visuales van encima, transparentes. Lo llama generar_paginas_pbir.py,
# que es quien define dónde va cada panel.
LETRAS = {"normal": "segoeui.ttf", "semi": "seguisb.ttf", "negrita": "segoeuib.ttf"}
GRIS_FONDO, MENU, MENU_ACTIVO, CORAL = "#F2F4F5", "#1E3D47", "#2C5560", "#E76F51"
TINTA, GRIS, TEXTO = "#264653", "#6B7C85", "#3D4F57"
# Páginas del menú lateral: (glifo de Segoe Fluent Icons, nombre)
MENU_PAGINAS = [("\uE80F", "Resumen"), ("\uE721", "Explorador"), ("\uE8BD", "Señales"), ("\uE9D9", "Factores"),
                ("\uE73E", "Confianza")]
MENU_ANCHO, MENU_Y, MENU_PASO, MENU_ALTO = 72, 96, 76, 68
CABECERA = 64


PX = 4 / 3   # PIL mide la letra en píxeles y Power BI en puntos: 1 pt = 4/3 px. Sin esto, el texto salía un 25 % menor


def _letra(estilo, pt, k):
    if estilo == "icono":
        return ImageFont.truetype(next(f for f in FUENTES if os.path.exists(f)), int(pt * PX * k))
    return ImageFont.truetype(os.path.join(r"C:\Windows\Fonts", LETRAS[estilo]), int(pt * PX * k))


def _envolver(d, texto, letra, ancho):
    lineas, actual = [], ""
    for palabra in texto.split():
        prueba = (actual + " " + palabra).strip()
        if d.textlength(prueba, font=letra) <= ancho or not actual:
            actual = prueba
        else:
            lineas.append(actual)
            actual = palabra
    return lineas + [actual]


def fondo_pagina(archivo, titulo, subtitulo, activa, ops, ancho=1280, alto=720, k=2):
    """Dibuja el fondo de una página. activa: índice en MENU_PAGINAS (None en las páginas ocultas).
    ops: lista de diccionarios con "op" = panel | barra | circulo | icono | texto | parrafos (coordenadas en px de página)."""
    R = lambda x0, y0, x1, y1: [v * k for v in (x0, y0, x1, y1)]
    im = Image.new("RGBA", (ancho * k, alto * k), hex_rgb(GRIS_FONDO))
    # Sombras de todos los paneles en una capa, difuminada una sola vez
    sombra = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ds = ImageDraw.Draw(sombra)
    for o in ops:
        if o["op"] == "panel":
            ds.rounded_rectangle(R(o["x"], o["y"] + 2, o["x"] + o["w"], o["y"] + o["h"] + 2), radius=10 * k,
                                 fill=(38, 70, 83, 30))
    im = Image.alpha_composite(im, sombra.filter(ImageFilter.GaussianBlur(6 * k)))
    d = ImageDraw.Draw(im)
    # Menú lateral
    d.rectangle(R(0, 0, MENU_ANCHO, alto), fill=hex_rgb(MENU))
    d.text((MENU_ANCHO / 2 * k, 18 * k), "\uE95E", font=_letra("icono", 17, k), fill="#FFFFFF", anchor="mt")
    d.text((MENU_ANCHO / 2 * k, 50 * k), "TFM", font=_letra("negrita", 7, k), fill="#A8DADC", anchor="mt")
    for i, (glifo, nombre) in enumerate(MENU_PAGINAS):
        y = MENU_Y + i * MENU_PASO
        if i == activa:
            d.rectangle(R(0, y, MENU_ANCHO, y + MENU_ALTO), fill=hex_rgb(MENU_ACTIVO))
            d.rectangle(R(0, y, 4, y + MENU_ALTO), fill=hex_rgb(CORAL))
        c = "#FFFFFF" if i == activa else "#B9C9CE"
        d.text((MENU_ANCHO / 2 * k, (y + 12) * k), glifo, font=_letra("icono", 15, k), fill=c, anchor="mt")
        d.text((MENU_ANCHO / 2 * k, (y + 44) * k), nombre, font=_letra("semi" if i == activa else "normal", 8, k),
               fill=c, anchor="mt")
    # Cabecera blanca: título, subtítulo, logos y fuente de los datos
    d.rectangle(R(MENU_ANCHO, 0, ancho, CABECERA), fill="#FFFFFF")
    d.line(R(MENU_ANCHO, CABECERA, ancho, CABECERA), fill="#E3E8EA", width=k)
    d.text((96 * k, 9 * k), titulo, font=_letra("negrita", 16, k), fill=TINTA)
    d.text((96 * k, 39 * k), subtitulo, font=_letra("normal", 9.5, k), fill=GRIS)
    x = ancho - 24
    for logo, h, y in (("logo_unie.png", 22, 10), ("logo_inesdi.png", 14, 14)):
        ruta = os.path.join(DESTINO, logo)
        if not os.path.exists(ruta):
            continue
        lg = Image.open(ruta).convert("RGBA")
        lg = lg.resize((int(lg.width * h * k / lg.height), h * k), Image.LANCZOS)
        x -= lg.width / k
        im.alpha_composite(lg, (int(x * k), y * k))
        x -= 18
    d = ImageDraw.Draw(im)
    d.text(((ancho - 24) * k, 44 * k), "319.318 registros · 9 fuentes públicas · DWH tfm_estres",
           font=_letra("normal", 8, k), fill=GRIS, anchor="ra")
    # Paneles y textos fijos
    for o in ops:
        tipo = o["op"]
        if tipo == "panel":
            d.rounded_rectangle(R(o["x"], o["y"], o["x"] + o["w"], o["y"] + o["h"]), radius=10 * k, fill="#FFFFFF")
        elif tipo == "barra":
            d.rounded_rectangle(R(o["x"], o["y"], o["x"] + o["w"], o["y"] + o["h"]), radius=2 * k, fill=hex_rgb(o["color"]))
        elif tipo == "circulo":
            r = o["r"]
            d.ellipse(R(o["x"] - r, o["y"] - r, o["x"] + r, o["y"] + r), fill=hex_rgb(o["color"]))
            d.text((o["x"] * k, o["y"] * k), o["texto"], font=_letra("negrita", 10, k), fill="#FFFFFF", anchor="mm")
        elif tipo == "icono":
            d.text((o["x"] * k, o["y"] * k), o["glifo"], font=_letra("icono", o.get("pt", 12), k),
                   fill=o.get("color", TINTA))
        elif tipo == "texto":
            d.text((o["x"] * k, o["y"] * k), o["texto"], font=_letra(o.get("estilo", "normal"), o.get("pt", 10), k),
                   fill=o.get("color", TINTA), anchor=o.get("anchor", "la"))
        elif tipo == "lista":
            # Frases con un icono delante: [(glifo, frase)]
            y = o["y"]
            pt = o.get("pt", 9.5)
            letra = _letra("normal", pt, k)
            for glifo, frase in o["filas"]:
                d.text((o["x"] * k, (y + 2) * k), glifo, font=_letra("icono", 10, k), fill=hex_rgb(o["color"]))
                for linea in _envolver(d, frase, letra, (o["ancho"] - 22) * k):
                    d.text(((o["x"] + 22) * k, y * k), linea, font=letra, fill=TEXTO)
                    y += pt * PX * 1.4
                y += o.get("separacion", 10)
        elif tipo == "parrafos":
            # Bloque de párrafos que fluyen hacia abajo: [(texto, pt, estilo, color, espacio_después)]
            y = o["y"]
            for texto, pt, estilo, color, despues in o["parrafos"]:
                letra = _letra(estilo, pt, k)
                for linea in _envolver(d, texto, letra, o["ancho"] * k):
                    d.text((o["x"] * k, y * k), linea, font=letra, fill=color)
                    y += pt * PX * 1.35
                y += despues
    im.convert("RGB").save(os.path.join(DESTINO, archivo), optimize=True)


def main():
    os.makedirs(DESTINO, exist_ok=True)
    # Zona transparente con enlace (menú lateral): alfa 1 para que Power BI registre el clic
    Image.new("RGBA", (8, 8), (255, 255, 255, 1)).save(os.path.join(DESTINO, "enlace.png"))
    for archivo, etiqueta in BOTONES:
        boton(etiqueta).save(os.path.join(DESTINO, archivo), optimize=True)
    for archivo, glifo, color in ICONOS:
        icono(glifo, color).save(os.path.join(DESTINO, archivo), optimize=True)
    fondo().save(os.path.join(DESTINO, "fondo_inicio.png"), optimize=True)
    # Línea vertical blanca semitransparente que separa los dos logos en la banda
    Image.new("RGBA", (4, 60), (255, 255, 255, 170)).save(os.path.join(DESTINO, "separador_blanco.png"), optimize=True)
    logos()
    for f in sorted(os.listdir(DESTINO)):
        print(f"  {f}: {os.path.getsize(os.path.join(DESTINO, f)):,} bytes".replace(",", "."))


if __name__ == "__main__":
    main()
