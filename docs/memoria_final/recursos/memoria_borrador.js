// Borrador de la memoria final del TFM, con la estructura y los estilos de la plantilla (plantilla_memoria.js).
// Uso: node memoria_borrador.js <salida.docx> [--final]
// Con --final no lleva la página de notas del borrador y el título del documento no dice «borrador».
// El contenido está en borrador_1.js (resumen, capítulos 1 a 3), borrador_2.js (capítulo 4) y borrador_3.js
// (conclusiones, bibliografía y anexos). Lo que falta por completar va en gris (estilo «Instrucciones»), con la
// marca PENDIENTE; se busca y se borra antes de entregar.
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, LevelFormat, HeadingLevel, Footer, Header, PageNumber, TableOfContents, SequentialIdentifier,
  SectionType, VerticalAlign,
} = require("docx");

const [, , SALIDA, MODO] = process.argv;
const FINAL = MODO === "--final";
// En el repositorio, las figuras se leen desde la raíz (3 niveles por encima de esta carpeta).
const ENTREGA = path.resolve(__dirname, "..", "..", "..");
const AZUL = "1F5C99", GRIS = "6B6B6B", TINTA = "222222", NOTA_FONDO = "F3F3F3";
const SERIF = "Times New Roman", SANS = "Arial";
const ANCHO = 9070; // A4 con márgenes de 2,5 cm
const TITULO = "Análisis multidimensional del estrés estudiantil mediante Business Analytics e Inteligencia Artificial con datos académicos, conductuales y textuales";
const INTEGRANTES = ["Andrés Francisco García Grajales", "Obed Isaí Alvarado Núñez", "Roberto Mario Brochero López",
  "Raúl Cervantes Iglesias", "Santiago Nicolas Viuche Pinilla"];

// ------------------------------------------------------------------ piezas
// Texto con **negrita**, *cursiva* y `código` (en Consolas)
function runs(texto, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let i = 0, m;
  while ((m = re.exec(texto))) {
    if (m.index > i) out.push(new TextRun({ text: texto.slice(i, m.index), ...base }));
    const s = m[0];
    if (s.startsWith("**")) out.push(new TextRun({ text: s.slice(2, -2), bold: true, ...base }));
    else if (s.startsWith("`")) out.push(new TextRun({ text: s.slice(1, -1), font: "Consolas", size: 21, ...base }));
    else out.push(new TextRun({ text: s.slice(1, -1), italics: true, ...base }));
    i = m.index + s.length;
  }
  if (i < texto.length) out.push(new TextRun({ text: texto.slice(i), ...base }));
  return out;
}
const t = (text, o = {}) => new TextRun({ text, ...o });
const p = (texto, o = {}) => new Paragraph({ children: runs(texto), ...o });
const h1 = (text, salto = true) => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: salto, children: [t(text)] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(text)] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [t(text)] });
const ind = (texto) => new Paragraph({ style: "Instrucciones", children: [t("[" + texto + "]")] });
const pend = (texto) => ind("PENDIENTE: " + texto);
const vi = (texto) => new Paragraph({ numbering: { reference: "vinetas", level: 0 }, children: runs(texto) });
const num = (texto, ref = "numeros") => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(texto) });
const pie = (tipo, texto) => new Paragraph({ style: "Caption", children: [t(`${tipo} `), new SequentialIdentifier(tipo), t(`. ${texto}`)] });
const fuente = (texto) => new Paragraph({ style: "Fuente", children: [t("Fuente: " + texto)] });
const cita = (texto) => new Paragraph({ style: "Bibliografia", children: runs(texto) });

// Numeración: el texto cita con F("id") y T("id"); figura() y tabla() comprueban que aparecen en el orden de borrador_orden.js
const ORDEN = require("./borrador_orden.js");
const numero = (lista, tipo) => (id) => { const k = lista.indexOf(id); if (k < 0) throw new Error(`${tipo} sin numerar: ${id}`); return `${tipo} ${k + 1}`; };
const F = numero(ORDEN.figuras, "Figura"), T = numero(ORDEN.tablas, "Tabla");
let nFig = 0, nTab = 0;
const comprueba = (lista, n, id, tipo) => { if (lista[n] !== id) throw new Error(`${tipo} fuera de orden: «${id}» en la posición ${n + 1}, se esperaba «${lista[n]}»`); };

const borde = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };
const celda = (txt, ancho, cab, negrita) => new TableCell({
  width: { size: ancho, type: WidthType.DXA }, borders: bordes, verticalAlign: VerticalAlign.CENTER,
  margins: { top: 50, bottom: 50, left: 90, right: 90 },
  shading: cab ? { type: ShadingType.CLEAR, color: "auto", fill: AZUL } : undefined,
  children: [new Paragraph({ style: "TextoTabla", children: runs(String(txt), cab ? { bold: true, color: "FFFFFF" } : negrita ? { bold: true } : {}) })],
});
// Tabla con su pie encima y su fuente debajo
function tabla(titulo, cabecera, filas, cols, { origen = "elaboración propia.", primeraNegrita = false, id } = {}) {
  comprueba(ORDEN.tablas, nTab++, id, "Tabla");
  const suma = cols.reduce((a, c) => a + c, 0);
  const anchos = suma > ANCHO ? cols.map((c) => Math.floor(c * ANCHO / suma)) : cols;
  return [pie("Tabla", titulo), new Table({
    width: { size: anchos.reduce((a, c) => a + c, 0), type: WidthType.DXA }, columnWidths: anchos,
    rows: [new TableRow({ tableHeader: true, children: cabecera.map((h, n) => celda(h, anchos[n], true)) }),
      ...filas.map((f) => new TableRow({ cantSplit: true, children: f.map((x, n) => celda(x, anchos[n], false, primeraNegrita && n === 0)) }))],
  }), fuente(origen)];
}

const pngTam = (f) => { const x = fs.readFileSync(f); return { w: x.readUInt32BE(16), h: x.readUInt32BE(20) }; };
// Figura centrada con su pie y su fuente debajo
function figura(rel, ancho, titulo, origen = "elaboración propia.", id) {
  comprueba(ORDEN.figuras, nFig++, id, "Figura");
  const f = path.join(ENTREGA, rel);
  if (!fs.existsSync(f)) return [pend(`falta la figura ${rel}`), pie("Figura", titulo), fuente(origen)];
  const { w, h } = pngTam(f);
  // Ancho pedido (máx. 600 px) y alto máximo de 640 px, para que las figuras verticales quepan con su pie
  const anchoPx = Math.round(Math.min(ancho, 600, 640 * w / h));
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 0 },
    children: [new ImageRun({ type: "png", data: fs.readFileSync(f), transformation: { width: anchoPx, height: Math.round(anchoPx * h / w) } })] }),
    pie("Figura", titulo), fuente(origen)];
}
const logo = (rel, alto) => {
  const f = path.join(ENTREGA, rel);
  if (!fs.existsSync(f)) return t("");
  const { w, h } = pngTam(f);
  return new ImageRun({ type: "png", data: fs.readFileSync(f), transformation: { width: Math.round(alto * w / h), height: alto } });
};

const H = { p, h1, h2, h3, ind, pend, vi, num, pie, fuente, cita, tabla, figura, t, runs, INTEGRANTES, celda, ANCHO, F, T };

// ------------------------------------------------------------------ nota inicial (se borra)
const comoUsar = [
  new Paragraph({ style: "Instrucciones", spacing: { after: 160 }, children: [t("BORRADOR DE LA MEMORIA · BORRAR ESTA PÁGINA ANTES DE ENTREGAR", { bold: true, size: 26 })] }),
  ind("Este borrador lo redactó el equipo principal a partir de los documentos ya entregados (síntesis de las tres entregas, respuesta a la retroalimentación, síntesis del modelado, documento de insights v2 y guía de defensa). Las cifras son las de .memoria\\cifras.md."),
  ind("Versión v2 (07/12/2026): incorpora la revisión aprobada por el grupo (bibliografía verificada, redacción del AUC, Depression Student como dato descriptivo, trabajos relacionados, riesgos, cumplimiento de los objetivos y glosario). La v1 se conserva sin cambios."),
  ind("Versión v3 (07/12/2026): añade la prueba de robustez de las filas duplicadas del Mental Health Dataset (apartado de calidad del dato, tabla de incidencias y limitaciones). La v2 se conserva sin cambios."),
  ind("Versión v4 (07/12/2026): aclara el papel de b4_dass_item (vacía y fuera de la vista de hechos), por qué la vista une 11 tablas para 12 ficheros y qué se migró a Supabase (19 tablas frente a las 20 de MySQL). La v3 se conserva sin cambios."),
  ind("Versión v5 (07/12/2026): la figura de arquitectura se actualiza (11 datasets en 12 ficheros, servicio web v16, consulta diaria a Supabase) y el patrón 2 deja de decir «median» (lenguaje no causal). La v4 se conserva sin cambios."),
  ind("No queda ninguna marca PENDIENTE: la valoración del grupo (apartado 5.4) quedó revisada el 07/12/2026 y la bibliografía está verificada. Si se añade alguna, aparece en gris con esa marca (Ctrl + B → «PENDIENTE»)."),
  ind("Cada integrante revisa el capítulo de su parte de la defensa (1 Andrés, 2 Roberto, 3 Obed, 4 Raúl, 5 Nicolas) y propone cambios en una copia o con comentarios de Word. No editéis este archivo a la vez desde dos equipos."),
  ind("Antes de exportar a PDF: clic derecho sobre los índices → Actualizar campos → Actualizar toda la tabla."),
];

// ------------------------------------------------------------------ A. Portada
const portada = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 600 },
    children: [logo("powerbi/imagenes/logo_unie.png", 55), t("          "), logo("powerbi/imagenes/logo_inesdi.png", 55)] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [t("TRABAJO FINAL DE MÁSTER", { font: SANS, size: 24, bold: true, color: GRIS })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 700, line: 300 }, children: [t(TITULO, { font: SANS, size: 36, bold: true, color: AZUL })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [t("Autores", { font: SANS, size: 22, bold: true, color: GRIS })] }),
  ...INTEGRANTES.map((n) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [t(n, { size: 24 })] })),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 500, after: 60 }, children: [t("Grupo: ", { bold: true }), t("Grupo LUHN")] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [t("Programa: ", { bold: true }), t("Máster de Formación Permanente en Business Analytics e Inteligencia Artificial (convocatoria de abril de 2026)")] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [t("INESDI Business Techschool · UNIE Universidad")] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [t("Tutora académica: ", { bold: true }), t("Laila El Qadi Cueto")] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [t("Fecha de entrega: ", { bold: true }), t("14 de enero de 2027")] }),
];

const indices = [
  new Paragraph({ pageBreakBefore: true, style: "TituloIndice", children: [t("Índice")] }),
  new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-3" }),
  new Paragraph({ pageBreakBefore: true, style: "TituloIndice", children: [t("Índice de figuras")] }),
  new TableOfContents("Índice de figuras", { hyperlink: true, captionLabelIncludingNumbers: "Figura" }),
  new Paragraph({ pageBreakBefore: true, style: "TituloIndice", children: [t("Índice de tablas")] }),
  new TableOfContents("Índice de tablas", { hyperlink: true, captionLabelIncludingNumbers: "Tabla" }),
];

const c1 = require("./borrador_1.js")(H);
const c2 = require("./borrador_2.js")(H);
const c3 = require("./borrador_3.js")(H);

// ------------------------------------------------------------------ documento (mismos estilos que la plantilla)
const pagina = { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1418, right: 1418, header: 709, footer: 709 } };
const piePagina = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
  new TextRun({ children: [PageNumber.CURRENT], font: SERIF, size: 20, color: GRIS })] })] });
const cabecera = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
  border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF", space: 4 } },
  children: [t("Grupo LUHN · Trabajo Final de Máster", { font: SANS, size: 16, color: GRIS })] })] });

const doc = new Document({
  creator: "Grupo LUHN", title: FINAL ? "Memoria del Trabajo Final de Máster" : "Memoria del Trabajo Final de Máster (borrador)", description: TITULO,
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: SERIF, size: 24, color: TINTA }, paragraph: { spacing: { after: 120, line: 360 }, alignment: AlignmentType.JUSTIFIED } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SANS, size: 32, bold: true, color: AZUL }, paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 0, after: 240, line: 276 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SANS, size: 26, bold: true, color: AZUL }, paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 300, after: 120, line: 276 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SANS, size: 23, bold: true, color: TINTA }, paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 220, after: 100, line: 276 }, keepNext: true, outlineLevel: 2 } },
      { id: "Caption", name: "Caption", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SERIF, size: 20, bold: true, color: TINTA }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60, line: 240 }, keepNext: true } },
      { id: "Fuente", name: "Fuente de figura o tabla", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SERIF, size: 18, italics: true, color: GRIS }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 40, after: 240, line: 240 } } },
      { id: "TextoTabla", name: "Texto de tabla", basedOn: "Normal", quickFormat: true,
        run: { font: SERIF, size: 20 }, paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 0, after: 0, line: 240 } } },
      { id: "Bibliografia", name: "Bibliografía", basedOn: "Normal", next: "Bibliografia", quickFormat: true,
        paragraph: { alignment: AlignmentType.LEFT, indent: { left: 709, hanging: 709 }, spacing: { after: 120, line: 360 } } },
      { id: "Instrucciones", name: "Instrucciones", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SANS, size: 19, italics: true, color: "7A7A7A" },
        paragraph: { alignment: AlignmentType.LEFT, spacing: { after: 120, line: 260 }, shading: { type: ShadingType.CLEAR, color: "auto", fill: NOTA_FONDO } } },
      // Entradas de los índices de figuras y de tablas, más compactas que el texto normal
      { id: "TableofFigures", name: "table of figures", basedOn: "Normal", next: "Normal",
        paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 0, after: 60, line: 300 } } },
      { id: "TituloIndice", name: "Título de índice", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SANS, size: 32, bold: true, color: AZUL }, paragraph: { alignment: AlignmentType.LEFT, spacing: { after: 240 } } },
    ],
  },
  numbering: { config: [
    { reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 283 } } } }] },
    ...["numeros", "objetivos", "conclusiones", "recomendaciones", "futuro", "reproducir"].map((reference) => ({ reference, levels: [
      { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567, hanging: 340 } } } }] })),
  ] },
  sections: [
    ...(FINAL ? [] : [{ properties: { page: pagina }, children: comoUsar }]),
    { properties: { page: pagina, type: SectionType.NEXT_PAGE }, children: portada },
    { properties: { page: { ...pagina, pageNumbers: { start: 1 } }, type: SectionType.NEXT_PAGE },
      headers: { default: cabecera }, footers: { default: piePagina },
      children: [...c1.resumen, ...indices, ...c1.cuerpo, ...c2, ...c3] },
  ],
});

if (nFig !== ORDEN.figuras.length || nTab !== ORDEN.tablas.length) throw new Error(`Faltan figuras o tablas: ${nFig}/${ORDEN.figuras.length} figuras, ${nTab}/${ORDEN.tablas.length} tablas`);
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(SALIDA, buf); console.log("OK", SALIDA, `${nFig} figuras, ${nTab} tablas`); });
