// Guía de defensa del TFM (Word, A4 vertical), dividida en 5 partes de estudio que domina todo el grupo.
// Versión 2 (22/12/2026): instrucciones de la tutora para la defensa presencial (sin presentaciones personales,
// sin especialización: cualquiera responde cualquier pregunta), guion de storytelling de la presentación v2,
// plan de ensayos y día de la defensa. La versión 1 está en ../Guia_Defensa_TFM.docx y en el historial del repositorio.
// Versión 8 (25/12/2026): la v7 con el recorrido nuevo de la demo del agente (la página pasa los cuestionarios y el servidor calcula con sus respuestas), 58 pruebas y las referencias a la memoria final v8 y la presentación v6.
// Versión 7 (24/12/2026): la v6 con «sin datos identificativos» en lugar de «anónimo», 44 pruebas, la comprobación completa del agente con código y las referencias a la memoria final v7 y la presentación v6.
// Versión 6 (24/12/2026): la v5 con la especificación del agente citada sin número de versión (la vigente es la de número más alto), para no tener que sacar otra guía cada vez que cambie.
// Versión 5 (24/12/2026): la v4 con la referencia del capítulo del agente corregida (memoria final v6) y la especificación v6.
// Versión 4 (24/12/2026): la v3 con la nota de la defensa aclarada (20 % de la nota del TFM) y las referencias a la memoria final v6, la presentación v4 y la especificación v5.
// Versión 3 (23/12/2026): presentación v3 con la demostración del agente interactivo (diapositiva 13), tiempos nuevos
// (tramo 1 de 3 minutos y tramo 5 de 7), capítulo «La demostración del agente interactivo», chuleta y anexo C.
// Uso: node guia_defensa.js <salida.docx>   (la versión 8 se escribe en ../Guia_Defensa_TFM_v8.docx; de la v2 a la v7 se conservan)
// Las imágenes se leen de las carpetas de cada entrega (rutas relativas a este script).
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, LevelFormat, BorderStyle, Footer, PageNumber, HeadingLevel, TableOfContents, VerticalAlign,
  ExternalHyperlink, FootnoteReferenceRun,
} = require("docx");
const GLOSARIO = require("./glosario_defensa.js");

const [, , SALIDA] = process.argv;
// En el repositorio, las figuras se leen desde la raíz (3 niveles por encima de esta carpeta).
const ENTREGA = path.resolve(__dirname, "..", "..", "..");
const AZUL = "1F5C99", GRIS = "6B6B6B", TINTA = "222222", TEAL = "2E7D7A", CORAL = "B5523B";
const SERIF = "Times New Roman", SANS = "Arial";
const ANCHO = 9070; // A4 con márgenes de 2,5 cm
const URL_WEB = "https://claude.ai/artifact/7DuVNnNh38qLgELbcKAG8b";
const URL_REPO = "https://github.com/NViuche/tfm-estres-estudiantil";

// ------------------------------------------------------------------ piezas
const t = (text, o = {}) => new TextRun({ text, font: SERIF, size: 22, color: TINTA, ...o });
const b = (text, o = {}) => t(text, { bold: true, ...o });
const i = (text, o = {}) => t(text, { italics: true, ...o });
// ---- Notas al pie con definiciones (glosario_defensa.js)
// Cada término lleva nota en su primera aparición dentro de cada sección (h1 o parte), para que
// quien lea solo su parte tenga todas las definiciones en la misma página.
const NOTAS = {};            // id -> { children: [Paragraph] } para el Document
let idNota = 0, notasActivas = true, usadosSeccion = new Set();
const nuevaSeccion = () => { usadosSeccion = new Set(); };
const TERMINOS = GLOSARIO.map(([termino, patron, def]) => ({
  termino, def,
  re: new RegExp((patron.startsWith("\\.") ? "" : "(?<![\\p{L}\\p{N}_])") + "(?:" + patron + ")(?![\\p{L}\\p{N}_])", "giu"),
}));
const nota_al_pie = (k) => {
  const { termino, def } = TERMINOS[k];
  NOTAS[++idNota] = { children: [new Paragraph({ spacing: { after: 20, line: 228 },
    children: [new TextRun({ text: " " + termino + ": ", font: SERIF, size: 17, bold: true }), new TextRun({ text: def, font: SERIF, size: 17 })] })] };
  return new FootnoteReferenceRun(idNota);
};
// Parte un texto en runs y añade la nota tras la primera aparición de cada término en la sección.
// Todos los patrones compiten (el que empieza antes gana; si empatan, el que va antes en la lista),
// así «dimensiones conformes» nunca queda partido en «dimensiones» + «conformes».
const conNotas = (s, hacer) => {
  if (!notasActivas) return [hacer(s)];
  const out = [];
  let resto = s;
  while (resto) {
    let mejor = null;
    TERMINOS.forEach((x, k) => {
      x.re.lastIndex = 0;
      const m = x.re.exec(resto);
      if (m && (!mejor || m.index < mejor.i)) mejor = { i: m.index, fin: m.index + m[0].length, k };
    });
    if (!mejor) { out.push(hacer(resto)); break; }
    const nueva = !usadosSeccion.has(mejor.k);
    if (nueva) {
      usadosSeccion.add(mejor.k);
      out.push(hacer(resto.slice(0, mejor.fin)), nota_al_pie(mejor.k));
    } else out.push(hacer(resto.slice(0, mejor.fin)));
    resto = resto.slice(mejor.fin);
  }
  return out.filter(Boolean);
};
// Texto con **negritas** marcadas así
const md = (s, o = {}) => s.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).flatMap((x) =>
  x.startsWith("**") ? conNotas(x.slice(2, -2), (y) => y && b(y, o))
    : x.startsWith("`") ? [t(x.slice(1, -1), { ...o, font: "Consolas", size: Math.round((o.size || 22) * 0.86) })]
      : conNotas(x, (y) => y && t(y, o)));
const p = (s, o = {}) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 120, line: 276 }, children: typeof s === "string" ? md(s) : s, ...o });
const vi = (s, nivel = 0) => new Paragraph({ numbering: { reference: "vinetas", level: nivel }, spacing: { after: 60, line: 264 }, children: typeof s === "string" ? md(s) : s });
const num = (s, ref = "numeros") => new Paragraph({ numbering: { reference: ref, level: 0 }, spacing: { after: 60, line: 264 }, children: typeof s === "string" ? md(s) : s });
const h1 = (text, salto = true, reinicia = true) => (reinicia && nuevaSeccion()) || new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: salto, children: [new TextRun(text)] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] });
const enlace = (texto, url) => new ExternalHyperlink({ link: url, children: [t(texto, { color: AZUL, underline: {} })] });

// Recuadro de color (una celda) para mensajes clave, guion y transiciones
const caja = (titulo, contenido, fill = "E8F1F8", color = AZUL) => new Table({
  width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [ANCHO],
  rows: [new TableRow({ cantSplit: true, children: [new TableCell({
    width: { size: ANCHO, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, color: "auto", fill },
    borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE },
      left: { style: BorderStyle.SINGLE, size: 24, color } },
    margins: { top: 100, bottom: 100, left: 200, right: 160 },
    children: [
      new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: titulo, font: SANS, size: 19, bold: true, color })] }),
      ...(Array.isArray(contenido) ? contenido : [contenido]).map((c) => typeof c === "string"
        ? new Paragraph({ spacing: { after: 60, line: 264 }, children: md(c, { size: 21 }) }) : c),
    ] })] })],
});
const espacio = () => new Paragraph({ spacing: { after: 80 }, children: [] });

// Tabla genérica: cabecera azul, columnas en DXA
const borde = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };
const tabla = (cabecera, filas, cols, o = {}) => {
  const total = cols.reduce((a, c) => a + c, 0);
  const celda = (txt, n, extra = {}) => new TableCell({
    width: { size: cols[n], type: WidthType.DXA }, borders: bordes, verticalAlign: VerticalAlign.CENTER,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    shading: extra.fill ? { type: ShadingType.CLEAR, color: "auto", fill: extra.fill } : undefined,
    children: [new Paragraph({ spacing: { after: 0, line: 240 }, alignment: extra.centro ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: md(String(txt), { size: o.size || 18, color: extra.color || TINTA, bold: !!extra.negrita }) })],
  });
  // La cabecera se repite en cada página: sin notas al pie
  const activas = notasActivas; notasActivas = false;
  const filaCabecera = new TableRow({ tableHeader: true, children: cabecera.map((h, n) => celda(h, n, { fill: AZUL, color: "FFFFFF", negrita: true })) });
  notasActivas = activas;
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: cols,
    rows: [
      filaCabecera,
      ...filas.map((f, k) => new TableRow({ cantSplit: true, children: f.map((x, n) => celda(x, n, {
        fill: (o.resaltar && o.resaltar(f)) || (k % 2 ? "F5F7FA" : undefined), negrita: o.primeraNegrita && n === 0,
        centro: o.centrar && o.centrar.includes(n) })) })),
    ],
  });
};
const nota = (s) => new Paragraph({ spacing: { before: 60, after: 160 }, children: [i(s, { size: 18, color: GRIS })] });

// Imagen PNG escalada al ancho indicado (en píxeles a 96 ppp)
const pngTam = (f) => { const x = fs.readFileSync(f); return { w: x.readUInt32BE(16), h: x.readUInt32BE(20) }; };
const imagen = (rel, ancho, pie) => {
  const f = path.join(ENTREGA, rel);
  if (!fs.existsSync(f)) return [p(`[Falta la imagen ${rel}]`)];
  const { w, h } = pngTam(f);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 40 },
      children: [new ImageRun({ type: "png", data: fs.readFileSync(f), transformation: { width: ancho, height: Math.round(ancho * h / w) } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [i(pie, { size: 18, color: GRIS })] }),
  ];
};

const imagenSi = (rel, ancho, pie) => (fs.existsSync(path.join(ENTREGA, rel)) ? imagen(rel, ancho, pie) : []);

// Preguntas probables del tribunal: pregunta en negrita y respuesta debajo
const preguntas = (lista) => lista.flatMap(([q, r]) => [
  new Paragraph({ keepNext: true, spacing: { before: 100, after: 30 }, children: [new TextRun({ text: "P. " + q, font: SANS, size: 20, bold: true, color: TEAL })] }),
  new Paragraph({ alignment: AlignmentType.JUSTIFIED, indent: { left: 280 }, spacing: { after: 80, line: 264 }, children: md("R. " + r) }),
]);

// Analogías para explicar cada parte, tomadas de los perfiles del grupo (04/12/2026). Desde la versión 2 no hay
// reparto por persona: todo el grupo domina las cinco partes. Solo la formación: la guía también está en el repositorio público.
const REPARTO = {
  1: { nombre: "Andrés Francisco García Grajales", corto: "Andrés", apoyo: "Raúl", perfil: "Estrategia y Transformación de Negocios, con experiencia en marketing y análisis de mercado",
    claves: [
      "**La elección de los datos es un estudio de mercado:** cada fuente es un «canal» distinto del mismo fenómeno, y para comparar canales hace falta una referencia común. Esa referencia es el constructo Bajo / Moderado / Alto.",
      "**Detectar los datos sintéticos es comprobar la fiabilidad de una fuente** antes de basar una estrategia en ella, como harías con un estudio de mercado de origen dudoso.",
      "**La apertura es un «pitch»:** problema → por qué importa → qué hicimos. La primera impresión del tribunal sale de aquí, así que se ensaya más que ninguna otra parte."] },
  2: { nombre: "Roberto Mario Brochero López", corto: "Roberto", apoyo: "Raúl y Nicolas", perfil: "Ingeniería Industrial, con experiencia en calidad, seguimiento de indicadores y mejora continua",
    claves: [
      "**Las 49 reglas son un plan de control de calidad:** cada una tiene un criterio de aceptación, una inspección automática, un resultado (OK, aviso o error) y una acción correctiva.",
      "**La plantilla común de 5 pasos es estandarizar el proceso:** el mismo procedimiento en todas las fuentes hace que los resultados sean comparables.",
      "**Los 10 avisos son como no conformidades menores** con su tratamiento definido; ningún error equivale a ningún lote rechazado."] },
  3: { nombre: "Obed Isaí Alvarado Núñez", corto: "Obed", apoyo: "Roberto", perfil: "Contabilidad, con experiencia en FP&A, control de costes, reporting financiero y datos maestros en SAP",
    claves: [
      "**Las dimensiones conformes son datos maestros:** igual que unos centros de coste comunes permiten consolidar varias unidades de negocio, un género, una edad y unos estudios comunes permiten consolidar las 12 fuentes.",
      "**La respuesta a la tutora es como una migración de datos maestros:** se rehízo la estructura (modelo v2) para que el informe consolidado funcionara.",
      "**Los KPIs con histórico son como un cierre mensual,** con cada cálculo registrado y fechado, y comparar MySQL con Supabase es una conciliación."] },
  4: { nombre: "Raúl Cervantes Iglesias", corto: "Raúl", apoyo: "Nicolas", perfil: "Ingeniería Biomédica, con experiencia en ingeniería clínica, equipos médicos y software de análisis de señales",
    claves: [
      "**El AUC y la curva ROC son la métrica de las pruebas diagnósticas:** se explica como la capacidad de una prueba para distinguir casos con y sin la condición, como en el entorno clínico.",
      "**El NLP es análisis de señales aplicado al texto:** igual que se extraen rasgos de una señal biomédica con ruido, LIWC y TF-IDF extraen del texto los rasgos que delatan el estrés. Las escalas GAD-7 y DASS-42 son instrumentos clínicos validados con puntos de corte oficiales.",
      "**Como en el mantenimiento predictivo, un modelo anticipa, no garantiza:** la señal es moderada (AUC 0,73-0,84). Y, como en la normativa de productos sanitarios, se defiende que un resultado demasiado perfecto (AUC 0,998) es una alerta y que estos modelos son de investigación, no de diagnóstico."] },
  5: { nombre: "Santiago Nicolas Viuche Pinilla", corto: "Nicolas", apoyo: "Andrés y Obed", perfil: "Ingeniería de Telecomunicaciones, con experiencia en ciberseguridad, redes y automatización",
    claves: [
      "**La arquitectura se explica como una red:** conexiones cliente-servidor, cifrado SSL, la API y por qué el conector de MySQL no servía.",
      "**La seguridad sigue el principio de mínimo privilegio:** usuario de solo lectura, credenciales fuera del repositorio y una API que solo expone vistas agregadas.",
      "**GitHub Actions es un pipeline automatizado** y las validaciones entre bases son monitorización: así se garantiza que las cifras no cambian por el camino."] },
};

// En qué diapositivas de la presentación v6 aparece cada parte de estudio
const EN_PRESENTACION = { 1: "Diapositivas 1-4", 2: "Diapositivas 5-6 · anexo", 3: "Diapositivas 4 y 11 · anexo", 4: "Diapositivas 5, 7 y 10 · anexo", 5: "Diapositivas 8, 9 y 11-14 · anexo" };
// Cabecera de cada parte: banda con número, título, entrega y dónde sale en la presentación
const portadaParte = (n, titulo, entrega, minutos, objetivo) => [
  nuevaSeccion() || new Paragraph({ pageBreakBefore: true, heading: HeadingLevel.HEADING_1, spacing: { after: 60 },
    children: [new TextRun(`Parte ${n}. ${titulo}`)] }),
  new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [2900, 2290, 1830, 2050], rows: [new TableRow({ children:
    [["Quién la domina", "Todo el grupo", 2900], ["Corresponde a", entrega, 2290], ["En la presentación v6", EN_PRESENTACION[n], 1830], ["Quién responde", "A quien pregunten", 2050]].map(([k, v, ancho]) =>
      new TableCell({ width: { size: ancho, type: WidthType.DXA }, borders: bordes, shading: { type: ShadingType.CLEAR, color: "auto", fill: "F5F7FA" },
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [new Paragraph({ spacing: { after: 0 }, children: [t(k, { size: 16, color: GRIS })] }),
          new Paragraph({ spacing: { after: 0 }, children: [b(v, { size: 20 })] })] })) })] }),
  espacio(),
  caja("Qué tiene que quedar claro al terminar esta parte", objetivo),
  espacio(),
  caja("Analogías que ayudan a explicarla", REPARTO[n].claves, "F6F1E7", "9A6B1F"),
  espacio(),
];

// ------------------------------------------------------------------ contenido
const hoy = new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
const INTEGRANTES = ["Andrés Francisco García Grajales", "Obed Isaí Alvarado Núñez", "Roberto Mario Brochero López",
  "Raúl Cervantes Iglesias", "Santiago Nicolas Viuche Pinilla"];

const portada = [
  new Paragraph({ spacing: { before: 1800, after: 120 }, alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "TRABAJO FINAL DE MÁSTER", font: SANS, size: 22, bold: true, color: GRIS })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new TextRun({ text: "Guía del proyecto para la defensa", font: SANS, size: 48, bold: true, color: AZUL })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 },
    children: [i("Análisis multidimensional del estrés estudiantil mediante Business Analytics e Inteligencia Artificial con datos académicos, conductuales y textuales", { size: 26 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [b("Grupo LUHN", { size: 28, color: AZUL })] }),
  ...INTEGRANTES.map((n) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [t(n, { size: 23 })] })),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 600, after: 40 }, children: [t("Máster en Business Analytics e Inteligencia Artificial", { size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [t("INESDI Business Techschool · UNIE", { size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [t("Versión 8 · " + hoy, { size: 22, color: GRIS })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 900 }, children: [i("Documento interno de estudio del grupo. No forma parte de la memoria entregable.", { size: 18, color: GRIS })] }),
];

const indice = [
  new Paragraph({ pageBreakBefore: true, spacing: { after: 200 }, children: [new TextRun({ text: "Contenido", font: SANS, size: 32, bold: true, color: AZUL })] }),
  new TableOfContents("Contenido", { hyperlink: true, headingStyleRange: "1-2" }),
  p("Si el índice aparece vacío al abrir el Word, haz clic derecho sobre él y elige «Actualizar campos».", { spacing: { before: 200 } }),
];

// ---------------- Cómo usar la guía
const comoUsar = [
  h1("Cómo usar esta guía"),
  p("Esta guía cuenta el proyecto completo en el orden en que se hizo: desde la elección de los datasets hasta el informe de Power BI en la nube. Está dividida en **cinco partes de estudio**, pero **no hay reparto por persona**: la tutora pidió que cualquiera pueda responder cualquier pregunta, porque «todos hicimos todo», y avisó de que se notaría mucho que alguien solo supiera de una parte. Así que **todo el grupo estudia las cinco**. Las partes sirven para estudiar; el orden de la exposición lo marca la historia de la presentación (capítulo «La historia de la defensa»)."),
  p("Cada parte sigue la misma estructura:"),
  vi("**Qué tiene que quedar claro:** la idea que el tribunal debe llevarse."),
  vi("**Qué se hizo, paso a paso:** el relato detallado, con las decisiones y su porqué."),
  vi("**Cifras para memorizar:** los números que hay que decir sin dudar."),
  vi("**Qué mostrar en pantalla:** la figura o la página del informe que apoya la explicación."),
  vi("**Preguntas probables del tribunal:** con una respuesta preparada."),
  vi("**Transición:** una frase que enlaza con la parte siguiente del estudio (las frases puente de la exposición están en «La historia de la defensa»)."),
  p("**Notas al pie con definiciones.** Cada concepto técnico, sigla o herramienta lleva un número pequeño que remite a su definición, al pie de la misma página. La nota aparece la primera vez que el término sale **en cada parte**, así que cada parte se puede repasar sola con todas las definiciones a mano. El Anexo B las reúne todas por orden alfabético."),
  h2("Requisitos de la defensa"),
  vi("**Defensa presencial, sin excepción** (no hay opción en remoto). **25 minutos** de exposición y después **15 minutos** de preguntas de un tribunal de 3 personas (dos docentes y la dirección del programa). **Asistencia obligatoria** de los 5 integrantes."),
  vi("La defensa vale el **20 % de la nota del TFM** (el TFM, a su vez, es el 20 % del máster): 10 % calidad de la exposición, ajuste al tiempo y material de apoyo, y 10 % respuesta a las preguntas. Si se pasan los 25 minutos, el tribunal puede cortar la presentación."),
  vi("**La nota es grupal, pero el componente más fuerte es individual:** el tribunal evalúa a cada persona, sobre todo por cómo responde y con qué dominio habla."),
  h2("Lo que pidió la tutora"),
  p("Indicaciones de la tutora para la defensa, transmitidas al grupo el 21/12/2026:"),
  vi("**Llegar temprano** y tener **todo ensayado**."),
  vi("**Nada de presentaciones personales** del tipo «hola, soy fulano y a continuación mis compañeros les van a explicar…». Se empieza directamente por el contenido."),
  vi("**Cada persona sabe cuándo termina de hablar una y empieza la siguiente:** los cambios de turno están coreografiados, sin anunciarlos."),
  vi("**Cualquiera responde cualquier pregunta.** Si el tribunal pregunta a alguien mientras expone otra persona, esa persona responde. No hay especialistas: «todos hicimos todo»."),
  vi("**Vestir formal:** el grupo irá de traje."),
  vi("**Las diapositivas no se generan metiendo el resumen del TFM en una IA.** Se evalúa sobre todo el **storytelling**, con lo que enseñaron la tutora (data storytelling) y el profesor de visualización: un mensaje por diapositiva, la decisión que permite cada gráfico, un color de acento, ética en los ejes."),
  vi("**Estudiar a fondo todo el proyecto** y reunirse al menos **una semana antes** para ensayar y coreografiar."),
  vi("**La presentación se sube el 14/01/2027 con la memoria** y después no hay más entregas: el canvas y las diapositivas se cierran **antes** de esa fecha. Los ensayos posteriores ajustan cómo se cuenta, no las diapositivas."),
  h2("Guion de tiempos (presentación v6)"),
  p("La exposición sigue la historia de la presentación v6 (Diapositivas\\Presentacion_Defensa_TFM_v6.pptx), en cinco tramos. **Los tramos no tienen dueño:** se asignan en el ensayo y conviene rotarlos para que cualquiera pueda llevar cualquiera."),
  tabla(["Tramo", "Diapositivas", "Qué cuenta", "Minutos"], [
    ["1", "1-3", "La pregunta, las cuatro capas del estrés y once fuentes que no se entienden", "3"],
    ["2", "4-5", "El idioma común (constructo y dimensiones) y el primer giro: datos sintéticos y un resultado demasiado perfecto", "4"],
    ["3", "6-8", "Lo que descubrimos: presión y aislamiento, el lenguaje y quién lo sufre más", "5"],
    ["4", "9-10", "El hallazgo (la ayuda no sigue al estrés) y lo que podemos afirmar y lo que no", "4"],
    ["5", "11-14", "Cómo lo hicimos, las demostraciones del Power BI (máximo 2 minutos) y del agente interactivo (máximo 1,5 minutos) y tres acciones", "7"],
    ["Cierre", "15", "Volver a la pregunta del principio, con su respuesta. Lo hace quien abrió", "1"],
    ["**Total**", "", "", "**24**"],
  ], [1100, 1400, 5470, 1100], { centrar: [0, 1, 3] }),
  nota("Un minuto de margen para los cambios de turno y cualquier imprevisto. Las diapositivas del anexo (16-28) no se presentan: se abren solo si el tribunal pregunta por un detalle técnico."),
  h2("Consejos para la exposición"),
  vi("**Ensayad con cronómetro:** mejor terminar en 23-24 minutos que pasarse."),
  vi("**Contad, no leáis:** las notas del orador son viñetas con el mensaje y la frase puente, no un texto para leer. Cada uno lo dice con sus palabras."),
  vi("Hablad de **decisiones**, no solo de tareas: «elegimos X porque Y» demuestra dominio; «hicimos X» no."),
  vi("Reconoced las limitaciones antes de que las señale el tribunal: el proyecto las tiene documentadas, y eso es una fortaleza."),
  vi("Para la demostración del Power BI tened **plan B**: el servicio web y el PDF del informe abiertos en otra pestaña. Para la del agente, el **vídeo de respaldo** (capítulo «La demostración del agente interactivo»)."),
  vi("Usad siempre las mismas cifras (anexo «Chuleta de cifras»). Un número distinto entre dos personas resta credibilidad."),
];

// ---------------- El proyecto en dos minutos
const resumen = [
  h1("El proyecto en dos minutos", false, false), // misma sección de notas que «Cómo usar»
  p("**El problema.** El estrés estudiantil depende de factores académicos, conductuales, digitales y emocionales que casi nunca se miden juntos. Los datos públicos están dispersos: cada fuente recoge una faceta, con escalas, poblaciones y calidades distintas. Una sola fuente da una visión parcial."),
  p("**La propuesta.** Analizar el estrés desde **cuatro ángulos** a la vez, con **11 datasets públicos** (12 ficheros, porque Dreaddit viene en entrenamiento y prueba) organizados en cuatro bloques: factores internos, hábitos digitales, percepción emocional (texto) y validación psicológica (escalas clínicas). En total, **334.318 registros**."),
  p("**La idea central.** Las fuentes no comparten un identificador de persona, así que **no se fusionan**: cada una se analiza por separado (análisis en paralelo), pero todas se llevan a un **constructo común**, el nivel de estrés Bajo / Moderado / Alto, y a **dimensiones conformes** (género, rango de edad y nivel educativo). Así un mismo filtro, como «mujeres de 18 a 25 años», actúa sobre todas las fuentes."),
  p("**Los tres objetivos y lo que se obtuvo:**"),
  tabla(["Objetivo", "Qué se hizo", "Resultado principal"], [
    ["1. Análisis exploratorio y calidad", "EDA de los 12 ficheros, 49 reglas de calidad, diccionario de datos, modelo relacional en MySQL", "4 patrones transversales; 3 datasets detectados como sintéticos y excluidos del análisis"],
    ["2. Modelos de IA y NLP", "ETL y datawarehouse en estrella, 6 KPIs, 8 tareas de clasificación y NLP sobre texto de Reddit", "Señal real pero moderada: AUC de 0,73 a 0,84; el lenguaje delata el estrés"],
    ["3. Dashboards de BI", "Informe de Power BI de 5 páginas (rediseñado tras la Entrega 3) en local y en la nube (Supabase), servicio web público", "9 insights documentados; mismas cifras en MySQL, Supabase, Power BI y web"],
  ], [2300, 3700, 3070], { primeraNegrita: true }),
  ...imagen("docs/memoria_final/recursos/figuras/arquitectura_memoria.png", 590, "Figura 1. Recorrido de los datos: de los 12 CSV públicos a MySQL, y de ahí al Power BI local, a Supabase (Power BI en la nube y API) y al servicio web."),
  caja("Si solo pudiéramos decir una frase", "Combinando fuentes muy distintas en un mismo modelo de datos, mostramos que **la presión académica y el aislamiento** se asocian con más estrés en varias fuentes, que **el lenguaje lo delata**, y que **más estrés no lleva a pedir más ayuda**: lo que la mueve son los antecedentes familiares."),
];

// ---------------- La historia de la defensa (presentación v2)
const historia = [
  h1("La historia de la defensa"),
  p("La presentación v6 (25/12/2026; la historia de la v2 más la demostración del agente interactivo de la v3, con precisiones en el anexo y el recorrido nuevo de la demo) cuenta el proyecto como una historia, no como una lista de entregas. Se construyó con el **canvas de data storytelling** de la tutora y las reglas de visualización de la asignatura. Esta es la historia que tiene que contar el grupo, y hay que repasar el canvas juntos y ajustarlo con vuestras palabras antes del 14/01/2027, porque la presentación se sube ese día con la memoria."),
  h2("El canvas, aplicado al TFM"),
  tabla(["Casilla", "En nuestro TFM"], [
    ["Propósito", "Mostrar que con datos públicos dispersos se puede saber dónde actuar contra el estrés estudiantil."],
    ["Objetivo", "Que el tribunal vea un proyecto riguroso que termina en decisiones útiles, y que cada uno de nosotros lo domina entero."],
    ["Audiencia", "El tribunal: sabe de datos y evalúa la decisión que permite la historia. Dentro de la historia, quien decide es un servicio de bienestar universitario."],
    ["Establece", "Los datos existen, pero están dispersos en 11 fuentes sin identificador común. Los ponemos a hablar un idioma común (diapositivas 1-4)."],
    ["Descubre", "Primer giro: no todos los datos dicen la verdad. Después, presión y aislamiento, el lenguaje y los colectivos con más estrés (5-8)."],
    ["Destaca (clímax)", "La ayuda no sigue al estrés: sigue a la familia. ≈ 72 % frente a ≈ 35 %, igual en los tres niveles de estrés (9)."],
    ["Resuelve", "Lo que podemos afirmar y lo que no: asociaciones, no causas; señal real pero moderada (10)."],
    ["Propón", "Los datos se pueden usar: el agente interactivo los acerca a un estudiante (13). Y tres acciones: priorizar colectivos, escuchar el lenguaje y acercar la ayuda a quien no tiene antecedentes (14)."],
    ["Historia", "Arco clásico que empieza por la pregunta (in media res) y vuelve a ella al final para responderla (1 y 15)."],
    ["Visuales", "Un mensaje por diapositiva, como mucho una cifra destacada, un solo color de acento (coral = el grupo al que mirar), barras con el eje desde cero y pictogramas de personas."],
  ], [1900, 7170], { primeraNegrita: true }),
  h2("Las frases puente"),
  p("Cada tramo termina con una pregunta y el siguiente empieza respondiéndola. Así cada persona sabe cuándo entra sin anunciarlo, y el tribunal oye una sola historia:"),
  tabla(["Al final de", "Frase puente"], [
    ["Tramo 1 (diapositiva 3)", "«Si no podemos unir las fuentes, ¿cómo comparamos lo que dice cada una?»"],
    ["Tramo 2 (diapositiva 5)", "«Con los datos en los que sí podemos confiar, ¿qué nos dicen sobre el estrés?»"],
    ["Tramo 3 (diapositiva 8)", "«Ya sabemos quién lo sufre y cómo se nota. La pregunta clave es: ¿esas personas piden ayuda?»"],
    ["Tramo 4 (diapositiva 10)", "«¿Cómo convertimos todo esto en algo que se pueda consultar cada día?»"],
    ["Dentro del tramo 5 (diapositiva 13)", "Tras la demostración del agente: «Y con lo que sabemos, ¿qué haría una universidad?»"],
    ["Tramo 5 (diapositiva 14)", "«Y con esto volvemos a la pregunta del principio.»"],
  ], [2400, 6670], { primeraNegrita: true }),
  h2("Cómo abrir y cómo cerrar"),
  vi("**Apertura:** un saludo breve al tribunal y directamente la pregunta de la portada, «¿Por qué quien más estrés tiene no pide más ayuda?», con un segundo de silencio. Nada de presentar al grupo ni el índice."),
  vi("**Cierre:** quien abrió vuelve a la pregunta y da la respuesta: «Porque la ayuda llega por la familia, no por el malestar. Ahí es donde un servicio de bienestar puede marcar la diferencia». Una frase de trabajo futuro y «Gracias»."),
  h2("Preguntas del tribunal"),
  vi("**Responde la persona a la que se pregunta.** Los demás solo complementan si aportan algo nuevo, en una frase, sin corregir en público."),
  vi("Si una pregunta pide un detalle técnico, se abre la diapositiva del anexo que corresponda (calidad, modelo v2, estrella, KPIs, modelado, AUC, arquitectura, informe, factores, insights, agente o limitaciones)."),
  vi("Si no se sabe algo, se dice con honestidad y se explica dónde está documentado en la memoria."),
  h1("Plan de ensayos y día de la defensa"),
  h2("Antes de la defensa"),
  tabla(["Cuándo", "Qué"], [
    ["Antes del 14/01/2027", "Reunión del grupo para repasar el canvas y las diapositivas y cerrar la presentación, que se sube ese día con la memoria. Los cambios de contenido se hacen aquí."],
    ["Hasta la defensa", "Cada persona estudia las cinco partes de esta guía y la memoria final, no solo un tramo. Repasar la chuleta de cifras hasta decirlas sin dudar."],
    ["Una semana antes (hacia el 19-20/01/2027)", "Primer ensayo juntos: asignar los tramos, decir las frases con vuestras palabras (sin cambiar las diapositivas entregadas) y ensayo completo con cronómetro."],
    ["Durante esa semana", "Al menos dos ensayos más, rotando los tramos para que cualquiera pueda llevar cualquiera. Simulacro de preguntas cruzadas: se pregunta sobre cada parte a quien menos la trabajó."],
    ["Dos días antes", "Ensayo técnico de las dos demostraciones (Power BI y agente) y de sus planes B (servicio web, PDF y vídeo de respaldo). Último ensayo completo, con los tiempos definitivos."],
  ], [2700, 6370], { primeraNegrita: true }),
  h2("El día de la defensa"),
  vi("**Llegar temprano**, con margen para preparar el equipo y probar el proyector."),
  vi("**Vestir formal** (traje)."),
  vi("Llevar el .pbix de Supabase abierto desde antes de empezar, el servicio web y el chat del agente (ya despierto) en otras pestañas, y la presentación v6 y el vídeo de respaldo en el equipo y en una memoria USB."),
  vi("Durante la exposición, quien no habla mira al tribunal y a la pantalla, no el móvil ni sus notas: también se evalúa."),
  h1("La demostración del agente interactivo"),
  p("La diapositiva 13, dentro del tramo 5, enseña que los datos y los modelos del TFM se pueden **usar**, no solo ver: un agente interactivo hace a un estudiante la escala GAD-7, compara su resultado con el TFM y, si quiere, calcula un segundo indicador con el modelo de redes sociales del Objetivo 2. Está explicado en la memoria final v8 (apartado 4.4.7) y en Entrega\\MCP (especificación y enlaces). La demostración dura **como mucho 1,5 minutos**."),
  h2("Antes de la demostración"),
  vi("**Despertarlo 10-15 minutos antes:** abrir https://tfm-agente.onrender.com/salud y esperar a que salga «estado: ok» (la primera vez tarda unos 50 segundos, porque el plan gratuito de Render lo apaga tras 15 minutos sin uso). Después, dejar abierto el chat con el código ya puesto (la comprobación completa, /salud?completo=1, pide el código: se hace con curl, como explica enlaces_agente_mcp.md). El 26 y el 27/01/2027 una tarea de GitHub lo mantiene despierto de 7:00 a 21:00, hora de España, cada 10 minutos."),
  vi("**Código de acceso:** se usa el de un integrante. El tribunal tiene el suyo, que Nicolas le da por un canal privado y se revoca el 28/01/2027. Los códigos no se enseñan ni se escriben en ningún documento."),
  vi("**No gastar la cuota gratuita de Gemini** con pruebas el mismo día: basta con una evaluación completa de ensayo."),
  vi("**Plan B:** el vídeo de respaldo, en el equipo y en la memoria USB, o la captura de la propia diapositiva 13."),
  h2("Guion de la demostración (1,5 minutos)"),
  tabla(["Paso", "Qué hacer", "Qué decir"], [
    ["1", "Pulsar «Empezar la evaluación»", "«Es una orientación con los datos del TFM, no un diagnóstico.»"],
    ["2", "En el perfil, elegir Femenino, 18-25 y Grado universitario", "«El perfil es opcional; sirve para compararse con personas parecidas, gracias a las dimensiones conformes.»"],
    ["3", "Pulsar «Empezar las 7 preguntas» y responder con los botones: 1, 1, 2, 1, 2, 1, 2", "«La página hace las preguntas literales de la GAD-7, la escala del dataset Student Anxiety; el modelo no las reescribe.»"],
    ["4", "Señalar la tarjeta: 10 de 21, nivel Alto; el 64,8 % de su perfil puntúa menos; el 35,70 % de nivel Alto en las 9 fuentes", "«El servidor calcula con las respuestas de la página y las herramientas leen las mismas cifras que el Power BI.»"],
    ["5", "Pulsar «No, terminar» y después «No guardar»", "«Hay un segundo indicador con nuestro modelo de redes y un MCP para asistentes como Claude. Ante cualquier señal de riesgo, da el 024 y el 112.»"],
  ], [700, 3900, 4470], { primeraNegrita: true, centrar: [0] }),
  nota("Las cifras del paso 4 son las que devuelven las herramientas con esas respuestas y ese perfil; salen de Supabase, igual que las del informe. En la demostración no se hace el segundo indicador por tiempo: se menciona. Las respuestas son de 0 a 3 (1 = Varios días, 2 = Más de la mitad de los días)."),
  h2("Preguntas probables del tribunal sobre el agente"),
  ...preguntas([
    ["¿Es un diagnóstico?", "No. Es una orientación basada en los datos del TFM, que mide estrés en tres niveles, no trastornos clínicos. El agente lo dice antes de empezar y junto a cada resultado, no da consejos médicos y remite a un profesional o al servicio de atención psicológica de la universidad."],
    ["¿Cómo evitáis que el modelo invente cifras?", "No responde de memoria: para cualquier cifra llama a herramientas que leen Supabase con el usuario de solo lectura, y la página hace las preguntas de los cuestionarios con sus textos literales y manda las respuestas al servidor, que calcula con ellas, no con lo que copie el modelo. Desde el 24/12 es así porque en nuestras pruebas el modelo llegó a puntuar la GAD-7 con seis respuestas. Unas reglas de coherencia impiden calcular si el cuestionario de redes contradice el perfil. 58 pruebas automáticas comprueban que las herramientas devuelven las cifras oficiales (319.318 registros, 33,68 %, 7.446, los KPIs y los AUC)."],
    ["¿Por qué Gemini y en su versión gratuita?", "Porque tiene un nivel gratuito y el proyecto se ha hecho con coste 0 €. Tiene modelos de reserva si uno falla o llega al límite, y el modelo se cambia con una variable sin tocar el código. La contrapartida es la privacidad: en el nivel gratuito Google puede usar las conversaciones, así que la web lo avisa y pide aceptarlo antes de empezar, y nunca se piden datos identificativos."],
    ["¿Qué datos guardáis?", "La conversación, ninguno: vive en el navegador y se borra al cerrar la pestaña. Solo si la persona lo acepta al final se guarda su resultado sin datos identificativos (puntuación, nivel, probabilidad, bandas de perfil y el día, sin texto, IP ni hora; no lo llamamos anónimo porque, con pocas filas, el día y las bandas podrían ayudar a reconocer a alguien) en una tabla aparte de Supabase en la que solo se puede insertar mediante una función. Se borra sola el 28/02/2027."],
    ["¿Qué es un MCP y para qué lo queréis?", "Model Context Protocol: un estándar abierto para conectar asistentes de IA con herramientas y datos. Publicamos las mismas herramientas (9, todas de solo lectura) para que un asistente como Claude responda sobre el TFM con las cifras oficiales o haga la evaluación sin depender de nuestra web."],
    ["¿Por qué usáis el modelo SMMH si solo tiene 481 personas?", "Por eso es un segundo indicador y no el principal: se presenta con su AUC (0,797) y su n, y el agente avisa de que es una encuesta pequeña sobre redes sociales que mide algo distinto de la GAD-7. Su valor está en mostrar que un modelo del Objetivo 2 se puede usar de verdad."],
    ["¿Y si alguien escribe que está en crisis?", "El agente detiene la evaluación y da el 024 (atención a la conducta suicida) y el 112. Además, el servidor añade esos teléfonos a la respuesta siempre que el mensaje tenga señales de riesgo, haga lo que haga el modelo."],
  ]),
];

// ---------------- Línea de tiempo
const lineaTiempo = [
  h1("Cómo se hizo: el recorrido completo", true, false),
  p("El proyecto avanzó en fases que se apoyan unas en otras. Cada una tomó como base la anterior y se corrigió con la retroalimentación de la tutora. Este es el orden en que se hizo el proyecto, el que siguen las cinco partes de estudio:"),
  tabla(["Fase", "Qué se hizo", "Entregable", "Parte"], [
    ["Propuesta", "Tema, objetivos y tres datasets iniciales (estrés académico, redes sociales y sueño, Dreaddit)", "Plantilla de propuesta", "1"],
    ["Selección de datos", "Ampliación a 11 datasets en 4 bloques para cubrir el fenómeno desde cuatro ángulos", "Inventario de fuentes", "1"],
    ["Entrega 1 (a)", "Perfilado y análisis exploratorio con una plantilla común de 5 pasos; 49 reglas de calidad; diccionario de datos", "Notebooks 01-05, diccionario en Excel, síntesis", "2"],
    ["Entrega 1 (b)", "Modelo relacional en MySQL (v1, 15 tablas)", "SQL y diagrama ERD", "3"],
    ["Retroalimentación 1", "Nota 7,5. La tutora señala silos, claves poco legibles, falta de constructo común y riesgo de los sintéticos", "—", "3"],
    ["Corrección", "Modelo v2 (20 tablas), dimensiones conformes, constructo Bajo/Moderado/Alto, capa en estrella, carga de 334.318 registros", "Respuesta a la retroalimentación v3", "3"],
    ["Entrega 2", "ETL en Python (T1-T5), datawarehouse en estrella, 6 KPIs con histórico", "Notebook 08, KPIs en Word, síntesis", "3"],
    ["Objetivo 2", "8 tareas de clasificación y NLP, serialización de modelos y carga de resultados al DWH", "Notebook 09, síntesis del modelado", "4"],
    ["Retroalimentación 2", "Nota 9,7. La tutora valora la entrega como sobresaliente", "—", "4"],
    ["Entrega 3", "Power BI local y en la nube, servicio web, 9 insights, calidad y gobierno del dato", "Dos .pbix, Word de insights, síntesis", "5"],
    ["Retroalimentación 3", "Nota 7,5. La tutora pide menos pestañas, sin scroll y menos datos por página", "—", "5"],
    ["Rediseño", "Power BI versión 2: de 11 pestañas a 5 páginas sin scroll, una por pregunta, con un Explorador versátil", "Dos .pbix nuevos", "5"],
  ], [1700, 4350, 2200, 820], { primeraNegrita: true, centrar: [3] }),
  nota("Todo el código, el SQL y la documentación están versionados en el repositorio público del proyecto en GitHub."),
];

// ---------------- PARTE 1
const parte1 = [
  ...portadaParte(1, "El problema, los objetivos y la elección de los datos", "Propuesta y selección de datos", 4 + 1,
    ["Que el estrés estudiantil es **multidimensional** y que por eso el proyecto combina **11 datasets de naturaleza distinta** en **4 bloques**.",
      "Que no se fusionan registros entre fuentes, sino que se **comparan a través de un constructo común**.",
      "Que **no todos los datos son fiables**: detectar 3 datasets sintéticos fue un resultado del proyecto."]),
  h2("1.1 Apertura (1 minuto)"),
  p("Sin presentar al grupo ni el índice: un saludo breve y directamente la pregunta de la portada, «¿Por qué quien más estrés tiene no pide más ayuda?». Después, que para responderla hubo que juntar once fuentes que nunca se habían mirado juntas. El detalle está en «La historia de la defensa»."),
  h2("1.2 El problema"),
  p("El estrés en estudiantes depende a la vez de la **presión académica**, del **entorno social**, de los **hábitos digitales** y del **estado emocional**. Cada estudio o encuesta pública mide solo una parte: unas usan escalas clínicas, otras preguntas de opinión, otras el texto que la gente escribe en redes. Si se analiza una sola fuente, se ve una parte del fenómeno."),
  p("La motivación del proyecto, tal como se planteó en la propuesta, es **comprender mejor qué factores influyen en el estrés** y **demostrar que combinar varias fuentes de datos da una visión más completa** para tomar decisiones (por ejemplo, en servicios de bienestar universitarios)."),
  h2("1.3 Los tres objetivos"),
  num("**Objetivo 1 — Análisis exploratorio y descriptivo** de los datasets por bloque, evaluando la calidad de cada fuente e identificando patrones entre variables académicas, conductuales y el nivel de estrés.", "obj"),
  num("**Objetivo 2 — Modelos de inteligencia artificial** para predecir el estrés y detectar patrones: clasificación sobre datos estructurados y procesamiento de lenguaje natural (NLP) sobre texto, con un análisis independiente por dataset.", "obj"),
  num("**Objetivo 3 — Dashboards de Business Intelligence** en Power BI que muestren los indicadores de cada bloque de forma comparativa e interactiva.", "obj"),
  h2("1.4 De tres datasets a once: la elección de los datos"),
  p("La propuesta inicial partía de **tres datasets** de naturaleza distinta: uno académico (Academic Stress), uno conductual (Social Media Usage vs Sleep, Stress & Productivity) y uno textual (Dreaddit, posts de Reddit). Al formular el Objetivo 1, el alcance se amplió a **cuatro bloques analíticos**, para mirar el mismo fenómeno desde cuatro ángulos complementarios:"),
  tabla(["Bloque", "Qué aporta", "Datasets"], [
    ["1. Factores internos", "Presión académica, ansiedad, salud mental y hábitos personales", "Academic Stress · Student Anxiety (GAD-7) · Student Mental Health Survey · Student Habits vs Performance*"],
    ["2. Hábitos digitales", "Uso de redes sociales, sueño y estilo de vida", "Social Media and Mental Health (SMMH) · Social Media / Sleep / Productivity* · Mental Health Lifestyle*"],
    ["3. Percepción emocional", "El estrés expresado en el lenguaje (texto) y un perfil de riesgo", "Dreaddit (entrenamiento y prueba) · Depression Student"],
    ["4. Validación psicológica", "Escalas clínicas validadas y búsqueda de ayuda", "DASS-42 · Mental Health Dataset"],
  ], [2000, 3000, 4070], { primeraNegrita: true }),
  nota("* Datasets que el análisis exploratorio identificó como sintéticos (ver 1.6)."),
  p("Todos los datasets son **públicos** (Kaggle y GitHub; los enlaces están en Documentacion y entrega\\Enlaces.txt). Al explicar la selección conviene destacar tres ideas: (1) **diversidad de naturaleza** — encuestas, escalas clínicas y texto libre; (2) **diversidad de tamaño** — desde 87 hasta 261.328 registros; (3) **relación directa con el malestar psicológico** en estudiantes o jóvenes, aunque no siempre en población estrictamente estudiantil (ver 1.7)."),
  h2("1.5 Inventario de las fuentes"),
  tabla(["Id", "Dataset (autor en Kaggle/GitHub)", "Bloque", "Registros", "Variable objetivo nativa", "Uso"], [
    ["1", "Academic Stress (poushal02)", "1", "140", "Índice de estrés 1-5", "Incluido"],
    ["2", "Student Anxiety GAD-7 (petalme)", "1", "13.464", "GAD-7 total 0-21", "Incluido"],
    ["3", "Mental Health Survey (abdullahashfaqvirk)", "1", "87", "Depresión 1-5", "Incluido"],
    ["4", "Student Habits vs Performance (abhi88377)", "1", "1.000", "Salud mental 1-10", "Excluido*"],
    ["5", "Social Media / Sleep / Productivity (jayjoshi37)", "2", "11.000", "Estrés en 3 niveles", "Excluido*"],
    ["6", "Social Media and Mental Health (souvikahmed071)", "2", "481", "Sentirse deprimido 1-5", "Incluido"],
    ["7", "Mental Health Lifestyle (datafit17)", "2", "3.000", "Estrés en 3 niveles", "Excluido*"],
    ["8-9", "Dreaddit, entrenamiento y prueba (payaldhokane)", "3", "2.834 + 715", "Etiqueta estrés 0/1", "Incluido"],
    ["10", "Depression Student (prajwalg26)", "3", "502", "Depresión Sí/No", "Incluido, con alerta"],
    ["11", "DASS-42 (lucasgreenwell)", "4", "39.767", "Subescala de estrés 14-56", "Incluido"],
    ["12", "Mental Health Dataset (chanchal24)", "4", "261.328", "Estrés creciente; tratamiento", "Incluido"],
    ["", "**Total**", "", "**334.318**", "", "9 incluidos"],
  ], [500, 3150, 750, 1150, 2120, 1400], { centrar: [0, 2, 3] }),
  nota("Dreaddit se cuenta como un dataset con dos ficheros (ids 8 y 9). El DASS-42 tenía 39.775 respuestas: se eliminaron 8 con edades imposibles. Dreaddit tenía 2.838 textos de entrenamiento: se excluyeron 4 corruptos («#NAME?»)."),
  h2("1.6 Datos reales y datos sintéticos"),
  p("Un resultado importante de la fase exploratoria fue detectar que **tres datasets son sintéticos**, es decir, generados por un programa y no recogidos de personas reales. Las pistas fueron:"),
  vi("**Distribuciones uniformes perfectas:** la salud mental de Student Habits se reparte igual en los 10 valores; las cinco condiciones de Mental Health Lifestyle tienen casi la misma frecuencia (≈ 570-630 cada una)."),
  vi("**Clases exactamente equilibradas:** en Social Media / Sleep, los tres niveles de estrés tienen ≈ 33 % cada uno, algo que no ocurre en poblaciones reales."),
  vi("**Correlaciones nulas** (entre −0,02 y +0,02) donde la evidencia clínica espera relación, por ejemplo entre sueño y estrés."),
  p("**Decisión:** se cargan en la base de datos (sirven como caso de estudio de calidad del dato y para la capa descriptiva), pero **se excluyen de todo el análisis y del modelado**. La política queda grabada en el propio modelo (columna `uso_modelado` = «excluido»), así que es auditable. Esta decisión responde además a una advertencia de la tutora: entrenar modelos con datos sintéticos «resta validez científica»."),
  h2("1.7 Enfoque metodológico: análisis en paralelo con un constructo común"),
  p("Las fuentes **no comparten un identificador de persona**: no hay forma de saber que el autor de un post de Reddit es el mismo que respondió una encuesta. Por eso no se fusionan registros. En su lugar:"),
  vi("Cada dataset se analiza y se modela **por separado**, con su propia variable objetivo."),
  vi("Todas las variables objetivo se llevan a un **constructo común: el nivel de estrés Bajo / Moderado / Alto**, con un criterio explícito por fuente (por ejemplo, GAD-7 ≥ 10 es Alto; en el DASS-42, 40-56 es Alto)."),
  vi("Todas las fuentes comparten **dimensiones conformes**: género, rango de edad y nivel educativo, con un valor «No reportado» para las que no recogen el dato."),
  p("Ese diseño, que se detalla en la Parte 3, es lo que convierte once análisis sueltos en **un único análisis multidimensional**."),
  p("**Poblaciones:** no todas son estrictamente estudiantiles, y así se reconoce. Anxiety viene de jugadores online (se filtran los estudiantes: 9.302); el DASS-42 es población general (se usa la franja de 18-25 años como aproximación: 23.039); Mental Health Dataset se filtra a estudiantes (54.207); Dreaddit es texto de Reddit."),
  h2("Cifras para memorizar"),
  tabla(["Cifra", "Qué es"], [
    ["11 datasets · 12 ficheros", "Dreaddit viene en entrenamiento y prueba"],
    ["4 bloques", "Factores internos, hábitos digitales, percepción emocional, validación psicológica"],
    ["334.318", "Registros cargados en total"],
    ["319.318", "Registros de las 9 fuentes con señal real (sin los 15.000 sintéticos)"],
    ["3 sintéticos", "Student Habits, Social Media/Sleep y Mental Health Lifestyle"],
    ["Bajo / Moderado / Alto", "Constructo común de nivel de estrés"],
  ], [2700, 6370], { primeraNegrita: true }),
  h2("Qué mostrar en pantalla"),
  vi("Diapositiva con los 4 bloques y sus datasets (tabla 1.4)."),
  vi("Diagrama de arquitectura (Figura 1) para anticipar el recorrido."),
  vi("En el Power BI: en **Confianza**, clic derecho en un dataset → Obtener detalles. Su ficha muestra su calidad, su uso y el criterio con que define Bajo / Moderado / Alto."),
  h2("Preguntas probables del tribunal"),
  ...preguntas([
    ["¿Por qué tantos datasets y no uno solo, más completo?", "Porque no existe una fuente pública que mida a la vez lo académico, lo digital, lo emocional y lo clínico. Cada bloque aporta un ángulo distinto del mismo fenómeno, y el valor del proyecto está en contrastarlos. Además, varias fuentes permiten comprobar si un patrón se repite (por ejemplo, la brecha de género aparece en 5 de 6 fuentes)."],
    ["¿Por qué no unir los datasets en una sola tabla?", "Porque no comparten identificador de persona: unir registros de distintas fuentes sería inventar relaciones. Se integran de forma correcta, por dimensiones comunes (género, edad, nivel educativo) y por un constructo común de nivel de estrés, sin mezclar personas."],
    ["¿Cómo supisteis que los tres datasets eran sintéticos?", "Por tres señales estadísticas: distribuciones uniformes perfectas, clases exactamente equilibradas y correlaciones prácticamente nulas (|r| ≤ 0,02) donde la literatura clínica espera relación, como entre sueño y estrés. No lo dice la fuente: lo detectamos nosotros en el análisis exploratorio."],
    ["Si son sintéticos, ¿por qué los cargasteis?", "Porque su detección es un resultado legítimo de calidad del dato y sirven para la capa descriptiva, siempre rotulados. Pero ninguna medida de análisis ni ningún modelo los usa: la exclusión está en la propia base de datos (uso_modelado = «excluido»)."],
    ["¿Son realmente estudiantes?", "No en todas las fuentes, y lo documentamos como limitación. Filtramos estudiantes donde la fuente lo permite (Anxiety, Mental Health Dataset), usamos la franja de 18-25 años como aproximación en el DASS-42, y advertimos que Dreaddit es texto de Reddit sobre temas sobre todo relacionales y clínicos."],
  ]),
  caja("Transición a la Parte 2", "«Con los datos elegidos, el primer paso fue entenderlos: ¿qué dice cada fuente y cuánto podemos fiarnos de ella? Eso es lo que hicimos en el análisis exploratorio y de calidad.»", "EAF4F3", TEAL),
];

// ---------------- PARTE 2
const parte2 = [
  ...portadaParte(2, "Análisis exploratorio y calidad del dato", "Entrega 1 · Objetivo 1", 4,
    ["Que el análisis exploratorio se hizo con **una misma plantilla en todas las fuentes**, para que los resultados sean comparables.",
      "Los **cuatro patrones** que aparecen en varias fuentes a la vez.",
      "Que la calidad del dato se trató como un **resultado**: **49 reglas** ejecutables, sin errores, y decisiones documentadas para cada incidencia."]),
  h2("2.1 Cómo se hizo: una plantilla común de cinco pasos"),
  p("Todo el análisis se programó en **Python** (pandas, matplotlib y seaborn), con un notebook por bloque y otro para las reglas de calidad. A cada dataset se le aplicó la misma plantilla:"),
  num("**Carga e inventario:** filas, columnas, tipos de variable y particularidades de lectura (codificación, separadores).", "pasos"),
  num("**Calidad de datos:** nulos, duplicados, valores anómalos y columnas redundantes, con una decisión documentada para cada incidencia.", "pasos"),
  num("**Análisis univariante:** distribución de la variable objetivo (estrés, depresión o ansiedad) y de las explicativas principales.", "pasos"),
  num("**Análisis bivariante:** correlaciones de Pearson y tablas de contingencia frente a la variable de malestar.", "pasos"),
  num("**Síntesis:** de tres a cinco conclusiones por dataset, incluida su calidad y su valor explicativo.", "pasos"),
  p("Para el texto de Dreaddit, los pasos 3 y 4 se adaptaron: equilibrio de clases, longitud de los posts, subreddit de origen y comparación de señales del lenguaje (sentimiento y categorías del diccionario psicolingüístico **LIWC**) entre posts con y sin estrés."),
  tabla(["Notebook", "Contenido"], [
    ["01 · Bloque 1", "EDA de 4 datasets de factores internos (4 figuras)"],
    ["02 · Bloque 2", "EDA de 3 datasets de hábitos digitales (3 figuras)"],
    ["03 · Bloque 3", "EDA textual de Dreaddit y perfil de Depression Student (3 figuras)"],
    ["04 · Bloque 4", "Subescalas del DASS-42 según su manual oficial, desglose demográfico y búsqueda de tratamiento (3 figuras)"],
    ["05 · Reglas de calidad", "49 reglas como código, con estado OK / AVISO / ERROR y acción correctiva; exporta el resultado a CSV"],
  ], [2300, 6770], { primeraNegrita: true }),
  h2("2.2 Hallazgos por bloque"),
  h3("Bloque 1 — Factores internos"),
  vi("**Academic Stress (140):** más del 60 % se sitúa en los niveles de estrés 4-5; la mediana es 4 en todas las etapas educativas."),
  vi("**Anxiety GAD-7 (9.302 estudiantes):** la ansiedad se relaciona con menos satisfacción vital (r = −0,40) y más ansiedad social (r = +0,44), un patrón coherente con la literatura clínica."),
  vi("**Mental Health Survey (87):** el **aislamiento social** es el predictor más fuerte de la depresión de todo el proyecto (**r = 0,71**), seguido de la inseguridad ante el futuro (0,47) y la carga académica (0,38)."),
  vi("**Student Habits (1.000):** salud mental con distribución uniforme perfecta → sintético."),
  h3("Bloque 2 — Hábitos digitales"),
  vi("**SMMH (481):** no importa cuánto tiempo se pasa en redes, sino **cómo se usan**: preocupación (r = 0,59), dificultad de concentración (0,51), comparación social (0,42)."),
  vi("**Social Media/Sleep (11.000)** y **Lifestyle (3.000):** correlaciones ≈ 0 y clases equilibradas → sintéticos."),
  ...imagen("figuras/eda/b2_2_smmh_corr.png", 470, "Figura 2. SMMH: correlación de cada comportamiento digital con «sentirse deprimido/a». Manda el patrón de uso ansioso, no el tiempo."),
  h3("Bloque 3 — Percepción emocional"),
  vi("**Dreaddit (2.838 + 715 textos):** clases casi equilibradas (1.488 con estrés, 1.350 sin estrés). Los posts con estrés usan **2,5 veces más vocabulario de ansiedad** (LIWC 1,28 frente a 0,51 en los 2.838 textos de entrenamiento; con entrenamiento y prueba son 1,31 frente a 0,51, las 2,58 veces del KPI 5) y tienen un tono más negativo (sentimiento −0,02 frente a +0,10)."),
  vi("**Depression Student (502):** el 73 % de quienes reportan pensamientos suicidas presenta depresión, frente al 26 % de quienes no; la presión académica es un 57 % mayor en el grupo con depresión."),
  h3("Bloque 4 — Validación psicológica"),
  vi("**DASS-42 (23.039 de 18-25 años):** medias de 35,0 en depresión, 30,4 en ansiedad y 35,2 en estrés (escala 14-56), es decir, malestar moderado-alto. Las mujeres puntúan más en ansiedad (31,0 frente a 28,1) y a menor nivel educativo, más malestar."),
  vi("**Mental Health Dataset (54.207 estudiantes):** buscar tratamiento **no depende del estrés** (48-51 % en todos los niveles), pero **sí de los antecedentes familiares** (72,4 % frente a 35,1 %)."),
  h2("2.3 Los cuatro patrones transversales"),
  p("El análisis en paralelo permitió encontrar patrones que se repiten en varias fuentes, sin necesidad de fusionarlas:"),
  tabla(["Patrón", "Evidencia"], [
    ["1. La presión académica es uno de los ejes del estrés", "Más del 60 % en niveles altos (Bloque 1); +57 % de presión en el grupo con depresión (Bloque 3, Depression Student, con alerta); malestar moderado-alto en una escala clínica (Bloque 4)"],
    ["2. El aislamiento y el uso ansioso de redes se asocian con más malestar", "Aislamiento r = 0,71 (Bloque 1); preocupación r = 0,59 y comparación social r = 0,42 (Bloque 2)"],
    ["3. El lenguaje refleja el estrés", "2,5 veces más vocabulario de ansiedad (2,58 en el KPI 5) y tono más negativo en los posts con estrés (Bloque 3)"],
    ["4. Hay una brecha entre malestar y búsqueda de ayuda", "Más estrés no aumenta la búsqueda de tratamiento; los antecedentes familiares la duplican (Bloque 4)"],
  ], [3300, 5770], { primeraNegrita: true }),
  caja("La historia que cuentan los cuatro patrones", "La presión académica se asocia con el malestar, que **se expresa en el lenguaje**, **va unido al aislamiento** y al uso problemático de redes, y **rara vez termina en una petición de ayuda**. De ahí el valor práctico del proyecto: detectar el estrés por vías indirectas (como el lenguaje) puede llegar donde la persona no pide ayuda."),
  espacio(),
  h2("2.4 Calidad del dato: 49 reglas"),
  p("Las incidencias del análisis exploratorio se convirtieron en **49 reglas de calidad ejecutables** en Python. Cada regla informa cuántos registros evalúa, cuántos incumplen, el porcentaje, el estado y la acción correctiva. Resultado: **39 reglas superadas, 10 avisos documentados y 0 errores**."),
  p("Las reglas encontraron dos problemas que el análisis exploratorio no había visto, ambos en Dreaddit: **4 textos corruptos** que decían literalmente «#NAME?» (un error de Excel heredado de la fuente), que se excluyen, y que los ficheros de entrenamiento y prueba tenían **las mismas 116 columnas en distinto orden**, lo que obliga a alinearlas por nombre."),
  tabla(["Dataset", "Incidencia", "Decisión"], [
    ["Anxiety", "Codificación latin1; población de jugadores online", "Lectura con latin1; filtro a estudiantes documentado"],
    ["Student Habits", "9,1 % de nulos en estudios de los padres; señal sintética", "Uso restringido a validación técnica"],
    ["Lifestyle", "19,8 % de nulos en la condición de salud mental", "Recodificados como «Ninguna»; uso técnico"],
    ["Dreaddit", "4 textos «#NAME?»; columnas en distinto orden", "Excluir los 4 textos (regla R7); alinear por nombre (R6)"],
    ["DASS-42", "Edades imposibles; separador tabulador", "Filtro 13-90 años (8 registros fuera); subescalas según el manual oficial"],
    ["Mental Health Dataset", "Columna duplicada; nulos en autoempleo; 67 % de filas idénticas", "Columna eliminada; filtro a estudiantes; filas conservadas con prueba de robustez"],
  ], [2000, 3600, 3470], { primeraNegrita: true }),
  h2("2.5 Diccionario de datos"),
  p("Un Excel con **13 hojas**: un índice con el inventario de las fuentes (bloque, filas, columnas, nulos, duplicados, descripción) y una hoja por dataset con cada columna: tipo, nulos, valores únicos, mínimo, máximo, media, valores más frecuentes, significado y regla de calidad que la vigila. Las 172 columnas del DASS-42 y las 116 de Dreaddit quedan todas documentadas."),
  h2("Cifras para memorizar"),
  tabla(["Cifra", "Qué es"], [
    ["r = 0,71", "Aislamiento social y depresión: el predictor más fuerte del proyecto"],
    ["r = 0,59", "Preocupación y sentirse deprimido en redes sociales (patrón de uso)"],
    ["× 2,5", "Vocabulario de ansiedad en posts con estrés frente a sin estrés"],
    ["72 % frente a 35 %", "Búsqueda de tratamiento con y sin antecedentes familiares"],
    ["48-51 %", "Búsqueda de tratamiento en cualquier nivel de estrés (no cambia)"],
    ["49 reglas · 39 OK · 10 avisos · 0 errores", "Resultado de la calidad del dato"],
    ["13 hojas", "Diccionario de datos"],
  ], [3000, 6070], { primeraNegrita: true }),
  h2("Qué mostrar en pantalla"),
  vi("La figura de SMMH (Figura 2) o la de señales de Dreaddit, para ilustrar los patrones 2 y 3."),
  vi("La tabla de los cuatro patrones transversales."),
  vi("En el Power BI: página **Confianza** (reglas por dimensión y estado, completitud por dataset)."),
  h2("Preguntas probables del tribunal"),
  ...preguntas([
    ["¿Correlación implica causalidad? ¿Podéis decir que el aislamiento causa depresión?", "No. Son asociaciones en datos transversales, y así se presentan. Lo que sí podemos decir es que el patrón aparece de forma consistente en varias fuentes, lo que lo hace más robusto que un resultado aislado."],
    ["El Mental Health Dataset tiene un 67 % de filas duplicadas. ¿No sesga eso el hallazgo?", "Son 175.284 filas idénticas de 261.328. Sin identificador ni fecha no se puede saber si son respuestas repetidas o personas con el mismo perfil, así que las conservamos y repetimos el cálculo sin ellas. Con antecedentes familiares, el tratamiento pasa del 72,4 % al 65,7 %; sin ellos, del 35,1 % al 36,6 %; y frente al estrés sigue plano (47-50 %). La brecha baja a unos 29 puntos, pero el hallazgo se mantiene."],
    ["¿Qué es una regla de calidad? Poned un ejemplo.", "Una comprobación automática sobre los datos con un estado y una acción. Por ejemplo, R7 detecta los textos de Dreaddit que son «#NAME?» y los excluye; otra comprueba que la edad esté entre 13 y 90 años; otra acota las horas de juego a 112 por semana."],
    ["¿Por qué Pearson con escalas Likert?", "Para una primera exploración homogénea en todas las fuentes, tratando las escalas de 1 a 5 como ordinales aproximadamente continuas. Para las categóricas usamos tablas de contingencia. Los modelos del Objetivo 2 no dependen de ese supuesto."],
    ["¿Cuál es el hallazgo más relevante del análisis exploratorio?", "La brecha entre malestar y ayuda: tener más estrés no hace que se busque más tratamiento, pero tener antecedentes familiares lo duplica. Sugiere una barrera de acceso o estigma, y tiene implicaciones prácticas directas."],
    ["Si había avisos, ¿por qué decís que la calidad es buena?", "Porque ninguna regla dio error, y los 10 avisos son incidencias conocidas con un tratamiento decidido (por ejemplo, nulos que se recodifican o registros que se excluyen). La limitación real es otra: la completitud demográfica, que se trata en la Parte 3."],
  ]),
  caja("Transición a la Parte 3", "«Entender cada fuente por separado no basta: había que poder analizarlas juntas. Para eso diseñamos el modelo de datos, que además tuvimos que rehacer tras la retroalimentación de la tutora.»", "EAF4F3", TEAL),
];

// ---------------- PARTE 3
const parte3 = [
  ...portadaParte(3, "Modelo de datos, retroalimentación, ETL y KPIs", "Entregas 1 y 2", 5,
    ["Cómo la **retroalimentación de la tutora** transformó un modelo de silos en un modelo **integrado con dimensiones conformes**.",
      "Que gracias a ello un filtro como **«mujeres de 18 a 25 años con estrés Alto»** funciona sobre todas las fuentes a la vez.",
      "Que el **datawarehouse** y los **6 KPIs** se calculan con un ETL reproducible y con histórico."]),
  h2("3.1 Primer modelo relacional (v1)"),
  p("En la Entrega 1 la base de datos se implementó en **MySQL** (XAMPP, MariaDB y phpMyAdmin) con **15 tablas**: tres dimensiones de metadatos (bloque, dataset y subreddit) y una tabla de hechos por dataset. Dos decisiones de diseño: Dreaddit entrenamiento y prueba comparten tabla (con un campo de partición) y el DASS-42 se normaliza en dos tablas, respondente e ítem, con relación 1 a N. Las reglas de calidad pasaron al modelo como restricciones (CHECK y ENUM)."),
  p("Siguiendo el enfoque en paralelo, las tablas de hechos **solo se relacionaban con las dimensiones de metadatos**."),
  h2("3.2 La retroalimentación de la tutora"),
  p("La tutora valoró la ambición del proyecto, pero señaló problemas serios de arquitectura:"),
  tabla(["Observación de la tutora", "Qué significaba"], [
    ["Claves llamadas registro_id, poco legibles", "Los identificadores no decían qué entidad representaban"],
    ["Hechos vinculados solo a dimensiones de metadatos: «silos insalvables»", "Sin dimensiones comunes, «en Power BI será imposible aplicar un filtro global de Mujeres de 18 a 25 años»"],
    ["Riesgo de que el TFM se fragmente en 4 o 5 mini-proyectos", "Faltaba una arquitectura que explicara cómo conviven las fuentes"],
    ["Falta un planteamiento de qué se mide en la capa global", "Cada fuente tenía su propia escala de estrés"],
    ["Los datos sintéticos restan validez científica al modelado", "No se pueden usar para entrenar modelos"],
  ], [4200, 4870]),
  h2("3.3 La respuesta: modelo v2"),
  tabla(["Cambio", "Cómo se resolvió"], [
    ["Claves legibles", "Cada clave describe su entidad: id_encuesta_estres, id_respondente_dass, id_fragmento_post…"],
    ["Dimensiones conformes", "dim_genero, dim_rango_edad, dim_nivel_educativo y dim_nivel_estres, compartidas por 11 de las 12 tablas de hechos con claves foráneas reales (la duodécima, b4_dass_item, guarda las respuestas por ítem del DASS-42 y cuelga de b4_dass_respondente). Un miembro «No reportado» (id 0) para las fuentes sin el dato, sin nulos"],
    ["Constructo común", "dim_nivel_estres (Bajo / Moderado / Alto) y la tabla de gobierno dim_mapeo_estres, que documenta el criterio de cada fuente"],
    ["Política de sintéticos", "Columna uso_modelado en dim_dataset: incluido / excluido, consultable y auditable"],
    ["Capa de consumo en estrella", "6 vistas que aplanan el modelo para Power BI: una tabla de hechos única (vw_hechos_estres, 334.318 filas) y 5 dimensiones"],
  ], [2300, 6770], { primeraNegrita: true }),
  p("El modelo v2 tiene **20 tablas: 8 dimensiones y 12 tablas de hechos**. El resultado es una arquitectura **hub-and-spoke** (centro y radios): cada fuente conserva su detalle, pero todas convergen en las mismas dimensiones y en el mismo constructo."),
  h3("Cómo se lleva cada fuente al nivel Bajo / Moderado / Alto"),
  tabla(["Fuente", "Variable nativa", "Criterio"], [
    ["Academic Stress", "Índice 1-5", "1-2 Bajo · 3 Moderado · 4-5 Alto"],
    ["Anxiety", "GAD-7 (0-21)", "0-4 · 5-9 · 10-21 (umbrales clínicos)"],
    ["MH Survey / SMMH", "Likert 1-5", "1-2 · 3 · 4-5"],
    ["Dreaddit", "Etiqueta 0/1", "0 Bajo · 1 Alto (etiquetado manual)"],
    ["Depression Student", "Sí / No", "No Bajo · Sí Alto"],
    ["DASS-42", "Estrés (14-56)", "14-28 · 29-39 · 40-56 (baremos DASS)"],
    ["Mental Health Dataset", "Estrés creciente", "No Bajo · Quizá Moderado · Sí Alto"],
  ], [2700, 2500, 3870], { primeraNegrita: true }),
  h3("La prueba: el filtro que la tutora decía imposible"),
  p("Con los datos cargados, una sola consulta sobre la vista de hechos devuelve las **mujeres de 18 a 25 años con estrés Alto en 7 fuentes de los 4 bloques: 7.446 casos** (6.799 de ellos del DASS-42). Las fuentes que faltan lo hacen por una razón documentada: Dreaddit es anónimo y el Mental Health Dataset no registra la edad."),
  ...imagen("figuras/diagramas/corregidos/esquema_estrella_powerbi_ERD.png", 560, "Figura 3. Capa de consumo en estrella: una tabla de hechos que reúne los 12 ficheros (11 tablas de hechos: Dreaddit comparte tabla y b4_dass_item no entra) y las dimensiones conformes."),
  h2("3.4 Ingesta: 334.318 registros"),
  p("El notebook 07 lee los 12 CSV, calcula fila a fila las claves de las dimensiones conformes (armonizando, por ejemplo, el género escrito en inglés, en códigos 1/2/3 o en texto libre), aplica las reglas de calidad y carga **334.318 registros**. Quitando los 15.000 de los sintéticos quedan **319.318**, la cifra base de todo el análisis."),
  h2("3.5 ETL y datawarehouse (Entrega 2)"),
  p("El notebook 08 lee de MySQL, transforma con pandas y escribe en **tablas nuevas del datawarehouse**. Al empezar vacía sus tablas, así que se puede relanzar sin duplicar datos. Son cinco transformaciones de tipos distintos:"),
  tabla(["#", "Transformación", "Tipo", "Filas", "Resultado destacado"], [
    ["T1", "Registros de las 9 fuentes reales", "Integración", "319.318", "La validación psicológica aporta el 94 % del volumen"],
    ["T2", "Prevalencia por bloque × género × edad", "Agregación", "49", "Estrés Alto entre 14,7 % y 52,3 % en los grupos grandes"],
    ["T3", "Señales del lenguaje por subreddit", "Resumen estadístico", "20", "En los 10 subreddits, más ansiedad y peor tono con estrés"],
    ["T4", "DASS 18-25 por género × estudios", "Pivote + umbral clínico", "12", "«Otro» con secundaria: 50 % en estrés severo"],
    ["T5", "Tratamiento por estrés × antecedentes", "Contingencia", "6", "≈ 35 % sin antecedentes frente a ≈ 72 % con ellos"],
  ], [500, 2900, 1700, 900, 3070], { centrar: [0, 3] }),
  p("El datawarehouse es un **esquema en estrella**: sus tablas de hechos solo guardan claves hacia las mismas dimensiones conformes y sus medidas. Las claves foráneas son restricciones reales de MySQL, así que no puede haber registros huérfanos (el notebook comprueba **14 relaciones con 0 huérfanos**)."),
  ...imagen("figuras/diagramas/corregidos/dwh_estrella_ERD.png", 590, "Figura 4. Datawarehouse en estrella de la Entrega 2."),
  h2("3.6 Los 6 KPIs"),
  p("Se calculan en Python y se guardan en `dwh_kpi_resultados` con su fecha: **cada ejecución añade una fila por KPI, nunca se sobrescribe**. Así hay histórico y trazabilidad (la tutora lo valoró en la Entrega 2). La definición de cada uno está en `dwh_kpi_catalogo` y en el Word de KPIs."),
  tabla(["KPI", "Valor", "Lectura"], [
    ["1. Tasa de estrés Alto global", "33,68 %", "Uno de cada tres registros está en estrés Alto"],
    ["2. Brecha de género en ansiedad (DASS, 18-25)", "2,89 puntos", "Mujeres 31,0 frente a hombres 28,1"],
    ["3. Índice de riesgo crítico", "72,69 %", "Con pensamientos suicidas, el 73 % presenta depresión (con nota de validez: Depression Student)"],
    ["4. Tasa de búsqueda de tratamiento", "49,41 %", "La mitad ha buscado tratamiento"],
    ["5. Poder discriminante LIWC", "2,58", "2,58 veces más vocabulario de ansiedad en textos con estrés (entrenamiento y prueba)"],
    ["6. Cobertura demográfica", "17,01 %", "Solo el 17 % de los registros tiene género y edad a la vez"],
  ], [3500, 1300, 4270], { primeraNegrita: true, centrar: [1] }),
  h2("Cifras para memorizar"),
  tabla(["Cifra", "Qué es"], [
    ["15 → 20 tablas", "Modelo v1 y modelo v2 (8 dimensiones + 12 hechos)"],
    ["4 dimensiones conformes", "Género, rango de edad, nivel educativo y nivel de estrés"],
    ["7.446", "Mujeres de 18-25 años con estrés Alto, en 7 fuentes, con una sola consulta"],
    ["334.318 → 319.318", "Registros cargados y registros de las fuentes reales"],
    ["T1-T5 · 14 relaciones · 0 huérfanos", "ETL y comprobación de integridad"],
    ["33,68 % · 17 %", "KPI de estrés Alto y KPI de cobertura demográfica"],
  ], [3200, 5870], { primeraNegrita: true }),
  h2("Qué mostrar en pantalla"),
  vi("Antes y después: diagrama del modelo v1 junto al de la capa en estrella (Figura 3)."),
  vi("La tabla de criterios Bajo / Moderado / Alto."),
  vi("En el Power BI: en el **Explorador**, aplicar en vivo el filtro **Femenino + 18-25** y ver cómo cambian la gráfica y el árbol; en **Resumen**, pasar el ratón por un KPI para ver su histórico."),
  h2("Preguntas probables del tribunal"),
  ...preguntas([
    ["¿Qué es una dimensión conforme?", "Una dimensión que comparten varias tablas de hechos con el mismo significado y los mismos valores. Como todas las fuentes apuntan a la misma tabla de género, de edad y de nivel educativo, un filtro sobre ellas actúa a la vez sobre todas."],
    ["¿Para qué sirve el valor «No reportado»?", "Para que las fuentes que no recogen un dato (Dreaddit es anónimo, el Mental Health Dataset no tiene edad) puedan conformarse igual, sin nulos en las claves foráneas. Además, su porcentaje mide la cobertura real de cada dimensión."],
    ["¿Cómo comparáis el estrés si cada fuente lo mide distinto?", "Con un constructo común de tres niveles y un criterio explícito por fuente, basado en baremos clínicos cuando existen (GAD-7, DASS). Está documentado en la tabla dim_mapeo_estres. Por eso comparamos tendencias dentro de cada fuente y no niveles absolutos entre fuentes."],
    ["¿Por qué vistas para la estrella y no tablas nuevas?", "Porque la base de datos conserva su normalización (correcta para almacenar) y las vistas la aplanan para el consumo analítico sin duplicar datos. Power BI trabaja mejor con una estrella que con un copo de nieve."],
    ["¿Por qué la cobertura demográfica es solo del 17 %?", "Porque es exigente: cuenta los registros con género y edad a la vez, y la fuente más grande (Mental Health Dataset, 261.328) no registra la edad, y Dreaddit es anónimo. Es un KPI de calidad que advierte del alcance de los filtros demográficos."],
    ["¿Qué aporta guardar el histórico de los KPIs?", "Trazabilidad: cada ejecución del ETL queda registrada con su fecha. Las tres ejecuciones dan los mismos valores, lo que demuestra que el cálculo es reproducible; y con datos nuevos permitiría seguir la evolución."],
  ]),
  caja("Transición a la Parte 4", "«Con los datos integrados y los indicadores calculados, la siguiente pregunta era si se puede anticipar el estrés: ¿qué capacidad predictiva tienen estos datos?»", "EAF4F3", TEAL),
];

// ---------------- PARTE 4
const parte4 = [
  ...portadaParte(4, "Modelado predictivo y procesamiento del lenguaje", "Objetivo 2 (notebook 09)", 5,
    ["Que se modeló **con rigor**: métrica adecuada (AUC), comparación con un baseline, prevención de fugas de datos y sin sintéticos.",
      "Que hay **señal predictiva real pero moderada** (AUC 0,73-0,84) y que **un modelo simple basta**.",
      "Que un resultado **demasiado perfecto** (Depression Student) se trató como una **alerta**, no como un éxito."]),
  h2("4.1 Integración con el modelo de datos"),
  p("Cada dataset se modela por separado, pero el modelado está conectado con la estrella en tres puntos: (1) **la política se lee de la base de datos**: el notebook consulta `uso_modelado` y solo modela las fuentes «incluido»; (2) **los resultados vuelven al datawarehouse** (`dwh_modelo_resultados`); y (3) esa tabla es una **segunda tabla de hechos** que comparte la dimensión de dataset con los registros (una **constelación**), de modo que en Power BI un mismo filtro actúa sobre registros y modelos."),
  h2("4.2 Diseño metodológico"),
  tabla(["Decisión", "Qué se hizo", "Por qué"], [
    ["Fuentes", "9 fuentes «incluido» → 8 tareas (Dreaddit entrenamiento y prueba son una)", "Los sintéticos restan validez científica"],
    ["Algoritmos", "Baseline, Regresión Logística, Random Forest y XGBoost. En texto, además TF-IDF con Regresión Logística, SVM y Naive Bayes, y un híbrido con LIWC", "Del más simple al más complejo, para ver si la complejidad aporta"],
    ["Evaluación", "Menos de 1.000 filas: validación cruzada estratificada 5×3 (15 evaluaciones). 1.000 o más: hold-out 80/20. Dreaddit: su partición original", "Con 87 filas, una única partición es inestable"],
    ["Métrica principal", "AUC; F1 y Accuracy siempre frente al baseline", "El Accuracy engaña con clases desequilibradas"],
    ["Fuga de datos", "Fuera las variables que construyen el objetivo: ítems GAD-7 y DASS, «anxiety» en MH Survey, confidence y subreddit en Dreaddit", "Evita resultados triviales"],
    ["Ética", "Religión, orientación sexual y raza no se usan como predictores", "No modelar atributos sensibles"],
    ["Industrialización", "Pipeline completo (preprocesado + modelo) guardado en .pkl con su metadata", "Se puede puntuar datos nuevos sin reentrenar"],
  ], [1800, 4500, 2770], { primeraNegrita: true }),
  h3("Cómo leer las métricas"),
  vi("**AUC:** probabilidad de que el modelo puntúe más alto un caso positivo que uno negativo. 0,5 es el azar; 1, la separación perfecta."),
  vi("**F1:** equilibrio entre precisión y exhaustividad de la clase de interés."),
  vi("**Baseline:** predecir siempre la clase más frecuente. Es el suelo que cualquier modelo debe superar."),
  vi("**Brecha:** accuracy de entrenamiento menos accuracy de prueba. Por encima de ≈ 0,15 indica sobreajuste."),
  h2("4.3 Feature engineering"),
  p("En cada fuente se crearon variables derivadas con sentido de negocio, por ejemplo: `presion_total` (pares + hogar + competencia) en Academic Stress; `bienestar` (satisfacción − aislamiento) en MH Survey; `uso_ansioso` e `impacto_social` en SMMH; las cinco dimensiones de personalidad **Big Five** a partir del test TIPI en el DASS-42; `vulnerabilidad` (antecedentes + historial) en Mental Health Dataset. Varias de ellas quedaron entre las variables más importantes de su modelo."),
  h2("4.4 Resultados por fuente"),
  tabla(["Fuente", "Mejor modelo", "Accuracy", "Baseline", "AUC", "Brecha"], [
    ["Depression Student ⚠", "Regresión Logística", "0,979", "0,502", "0,998", "0,012"],
    ["Dreaddit (texto)", "Híbrido TF-IDF + LIWC", "0,748", "0,516", "0,838", "0,085"],
    ["SMMH", "Random Forest", "0,732", "0,541", "0,797", "0,237"],
    ["MH Survey", "XGBoost", "0,625", "0,448", "0,785", "0,375"],
    ["Mental Health Dataset", "XGBoost", "0,718", "0,506", "0,770", "−0,003"],
    ["Anxiety GAD-7", "Regresión Logística", "0,730", "0,827", "0,765", "0,005"],
    ["DASS-42", "XGBoost", "0,578", "0,357", "0,763", "0,032"],
    ["Academic Stress ⚠", "Random Forest", "0,381", "0,400", "0,729", "0,358"],
  ], [2300, 2300, 1100, 1100, 1100, 1170], { primeraNegrita: true, centrar: [2, 3, 4, 5], resaltar: (f) => f[0].includes("⚠") ? "FBEAE6" : undefined }),
  nota("⚠ Fuentes con alerta: Depression Student (resultado demasiado perfecto) y Academic Stress (140 registros, sobreajuste fuerte). Valores guardados en el datawarehouse (dwh_modelo_resultados), los mismos que muestran el Power BI, la web y la memoria."),
  ...imagen("figuras/modelado/resumen_auc_por_dataset.png", 520, "Figura 5. AUC del mejor modelo por fuente."),
  h3("Lo que dicen los modelos (y confirma el Objetivo 1)"),
  vi("**Anxiety:** la trampa del Accuracy. El baseline acierta el 83 % sin detectar un solo caso (F1 = 0). La Regresión Logística logra F1 0,45 y AUC 0,76 sin sobreajuste: **gana el modelo más simple**. Pesan la ansiedad social y la satisfacción vital."),
  vi("**MH Survey:** el aislamiento es la variable más importante, y `bienestar` la segunda."),
  vi("**SMMH:** ni el tiempo diario ni las plataformas están entre las variables principales: **importa el patrón de uso, no cuánto**."),
  vi("**DASS-42:** solo con perfil y personalidad, AUC 0,76; la **estabilidad emocional** pesa el triple que cualquier otro rasgo."),
  vi("**Mental Health Dataset:** los **antecedentes familiares** encabezan la importancia y el estrés creciente no aparece entre las primeras: el modelo reproduce la brecha de ayuda."),
  h2("4.5 NLP: detectar el estrés en el texto"),
  p("Sobre Dreaddit (2.834 textos de entrenamiento y 715 de prueba) se compararon tres enfoques: las **105 variables psicolingüísticas** ya calculadas (LIWC, afecto, legibilidad, sentimiento), **TF-IDF** de palabras y pares de palabras con tres clasificadores, y un **híbrido**. No se eliminaron las palabras vacías porque los pronombres («I», «me») son señal de estrés."),
  vi("Los tres enfoques rinden parecido: **AUC 0,82-0,84** frente a 0,50 del azar; el híbrido es el mejor (0,838), pero las diferencias de 0,01 no son concluyentes con 715 textos."),
  vi("El modelo detecta el **78 %** de los textos con estrés y descarta bien el 71 % de los que no lo tienen."),
  vi("Las palabras que más empujan hacia «estrés» son **me, my, feel, because, just, am**: lenguaje centrado en uno mismo, un marcador clásico de rumiación."),
  vi("**Despliegue:** LIWC es un diccionario con licencia, así que el mejor modelo no puede usarse sobre texto nuevo. Por eso se guardó también un modelo **solo con el texto** (TF-IDF + Regresión Logística, AUC 0,82)."),
  h2("4.6 La alerta: un resultado demasiado perfecto"),
  p("En Depression Student la Regresión Logística obtiene **AUC 0,998** y 98 % de acierto, algo no creíble en datos de encuesta. Para distinguir entre una fuga de datos y otra causa, se midió el AUC de cada variable por separado: **ninguna pasa de 0,77** (la presión académica), un árbol de profundidad 2 llega a 0,83 y uno de profundidad 4 a 0,90. Es decir, ninguna columna delata la etiqueta, pero **una combinación lineal la reproduce casi sin error**: el patrón típico de una etiqueta generada por una fórmula."),
  p("**Decisión:** no se afirma que el dataset sea sintético, pero se reporta **con cautela** y no se usa como evidencia sustantiva; queda marcado como alerta en el informe. Excluirlo solo requiere un cambio en la base de datos (uso_modelado = «excluido»), que se propaga a la estrella, a Power BI y al notebook. **Decisión del grupo (05/12/2026): se mantiene incluido, con alerta.** Es un indicio, no una prueba (no tiene las señales de los sintéticos), así que excluirlo sería tan discutible como mantenerlo; el AUC medio y el rango ya se calculan sin él y el KPI 3, que solo sale de esta fuente, se presenta como indicador ilustrativo."),
  h2("4.7 Conclusiones del modelado"),
  vi("**Señal real pero moderada:** AUC entre 0,73 y 0,84 en las 7 fuentes con señal real (todas menos Depression Student); media de 0,786 sin las 2 fuentes con alerta (Depression Student y Academic Stress). Se puede anticipar el estrés mejor que el azar, no predecirlo con precisión individual."),
  vi("**Ningún algoritmo domina:** XGBoost gana 3 tareas, la Regresión Logística 3 y Random Forest 2, muchas veces dentro del ruido. La Regresión Logística queda a menos de 0,015 de AUC del mejor en todas y es la que menos sobreajusta en 7 de 8."),
  vi("**Un resultado demasiado bueno es una alerta**, no un éxito."),
  vi("**Limitaciones:** cuatro tareas con menos de 600 registros; poblaciones no siempre estudiantiles; sin deep learning, búsqueda de hiperparámetros ni ajuste de umbrales; **modelos de investigación, no de diagnóstico clínico**."),
  h2("Cifras para memorizar"),
  tabla(["Cifra", "Qué es"], [
    ["8 tareas · 9 fuentes", "Dreaddit entrenamiento y prueba forman una tarea"],
    ["AUC 0,73-0,84", "Rango del mejor modelo en las 7 fuentes con señal real (sin Depression Student); la media de 0,786 excluye también Academic Stress"],
    ["0,786", "AUC medio sin las 2 fuentes con alerta"],
    ["0,838 · 0,82", "NLP: modelo híbrido · modelo solo texto"],
    ["0,998", "Depression Student: demasiado perfecto → alerta"],
    ["< 0,015", "Distancia de la Regresión Logística al mejor modelo"],
  ], [2700, 6370], { primeraNegrita: true }),
  h2("Qué mostrar en pantalla"),
  vi("La tabla de resultados por fuente o la Figura 5."),
  vi("En el Power BI: página **Señales** (AUC del mejor modelo por fuente y alertas). La comparación de los tres algoritmos está en el Word de insights."),
  h2("Preguntas probables del tribunal"),
  ...preguntas([
    ["¿Por qué usáis el AUC y no el Accuracy?", "Porque el Accuracy engaña cuando una clase domina. En Anxiety, predecir siempre «no hay ansiedad alta» acierta el 83 % sin detectar ningún caso. El AUC mide si el modelo ordena bien los casos, independientemente del umbral."],
    ["¿Qué es una fuga de datos y cómo la evitasteis?", "Usar como predictor algo que contiene la respuesta. Por ejemplo, el total GAD-7 es la suma de sus ítems: si los ítems entran como variables, el modelo acierta trivialmente. Excluimos las variables que construyen el objetivo en cada fuente."],
    ["¿Por qué no usasteis deep learning?", "Con datos tabulares de 87 a 54.000 filas, la regresión y los árboles son el punto de partida estándar y, de hecho, el modelo más simple igualó a los complejos. El deep learning queda como línea futura, sobre todo para el texto."],
    ["¿Por qué validación cruzada en unas fuentes y hold-out en otras?", "Por el tamaño. Con menos de 1.000 filas, una única partición da resultados muy variables, así que repetimos 5 particiones 3 veces (15 evaluaciones). Con muchas filas, una partición 80/20 es estable."],
    ["Si Depression Student es sospechoso, ¿por qué no lo excluisteis?", "Porque tenemos un indicio, no una prueba: no podemos afirmar que sea sintético. Decidimos mantenerlo con una alerta y no usarlo como evidencia: el AUC medio (0,786) y el rango ya se calculan sin él, y el KPI 3 se presenta como indicador ilustrativo. Excluirlo, si se confirmara que es sintético, es un único cambio en la base de datos que se propaga a todo."],
    ["¿Se podrían usar estos modelos para diagnosticar?", "No. Son modelos de investigación con señal moderada, sobre poblaciones no siempre estudiantiles y con datos autorreportados. Sirven para entender qué factores pesan y para priorizar, no para decidir sobre una persona."],
  ]),
  caja("Transición a la Parte 5", "«Todo este trabajo solo es útil si alguien puede explorarlo. La última fase fue convertirlo en un informe de Power BI accesible en local, en la nube y desde el navegador.»", "EAF4F3", TEAL),
];

// ---------------- PARTE 5
const INSIGHTS = [
  ["1", "Buscar ayuda depende de los antecedentes familiares, no del nivel de estrés", "≈ 72 % frente a ≈ 35 %, igual en los tres niveles", "Señales"],
  ["2", "Las mujeres reportan más estrés que los hombres en casi todas las fuentes", "39,1 % frente a 32,0 %; 5 de 6 fuentes", "Explorador · Factores"],
  ["3", "El estrés Alto disminuye con la edad", "48,3 % (<18) → 18,0 % (>50)", "Explorador · Factores"],
  ["4", "A más nivel educativo, menos estrés Alto y severo", "34,2 % → 29,8 % → 26,4 %", "Explorador"],
  ["5", "El lenguaje delata el estrés, sobre todo fuera de los foros de ansiedad", "Ratio LIWC 2,58; 4,83 en r/stress", "Señales"],
  ["6", "El porcentaje global lo marca una sola fuente: se comparan tendencias, no niveles", "Una fuente = 81,8 % de los registros", "Resumen · Factores"],
  ["7", "La señal predictiva es real pero moderada, y dos fuentes exigen cautela", "AUC medio 0,786; 2 con alerta", "Señales"],
  ["8", "Los datos son de buena calidad, pero la completitud demográfica limita los cruces", "39 de 49 reglas, 0 errores; edad en el 20,7 %", "Confianza"],
  ["9", "Un modelo simple basta: la Regresión Logística iguala a los complejos", "A menos de 0,015 de AUC del mejor", "Señales"],
];
const parte5 = [
  ...portadaParte(5, "Power BI, nube, servicio web e insights", "Entrega 3 · Objetivo 3", 5 + 1,
    ["Que el informe se **rediseñó tras la retroalimentación de la tutora**: de 11 pestañas a **5 páginas sin scroll**, una por pregunta, con un **Explorador** que permite verlo todo desde una sola página.",
      "Que el mismo informe funciona **en local, en la nube (Supabase) y como web pública**, con **las mismas cifras** en todos.",
      "Los **9 insights** y cómo se encontraron, y las conclusiones del proyecto."]),
  h2("5.1 Arquitectura de la Entrega 3"),
  p("No se rehizo nada para Power BI: el informe consume la capa en estrella y el datawarehouse que ya existían. La versión en la nube es una copia de esas mismas tablas y vistas en PostgreSQL. Por eso las cifras coinciden en **MySQL, Supabase, los dos Power BI y el servicio web**."),
  tabla(["Capa", "Tecnología", "Papel"], [
    ["Origen", "12 ficheros públicos, 334.318 registros", "Sin cambios; los sintéticos se cargan pero las medidas los excluyen"],
    ["Base local", "MySQL (XAMPP): modelo v2, estrella y datawarehouse", "Fuente de verdad"],
    ["Base en la nube", "Supabase (PostgreSQL): 19 tablas y 8 vistas (capa en estrella, datawarehouse y resultados; sin las tablas de origen b1_* a b4_*)", "Fuente del Power BI entregado y del servicio web"],
    ["Visualización", "Power BI Desktop (proyecto .pbip guardado como .pbix)", "Informe de 5 páginas sin scroll, en local y en la nube"],
    ["Servicio web", "HTML único con los datos incrustados y API de solo lectura", "Acceso público sin instalar nada"],
    ["Código", "Repositorio público en GitHub, ramas por entrega, GitHub Actions", "Reproducibilidad y mantenimiento"],
  ], [1700, 3700, 3670], { primeraNegrita: true }),
  h2("5.2 Power BI en local"),
  vi("Se construyó como **proyecto .pbip**: el modelo se guarda en TMDL y las páginas en PBIR, formatos de texto que se pueden versionar en git y generar con scripts (las páginas, los parámetros del Explorador, los iconos y el fondo se generan por código)."),
  vi("**Conexión:** el conector de Power BI no admite el MySQL de XAMPP sin cifrado (exige un modo SSL que ya no soporta). Solución: un script exporta **18 CSV** desde MySQL y el informe los lee. MySQL sigue siendo la fuente de verdad."),
  vi("**Modelo semántico:** 20 tablas (18 de datos y 2 parámetros de campo), 18 relaciones uno a varios, **56 medidas DAX** y 2 columnas calculadas. Todas las medidas de volumen filtran `uso_modelado = \"incluido\"`, así que los sintéticos nunca cuentan."),
  vi("**Constelación:** la dimensión de dataset filtra a la vez registros, modelos, reglas de calidad y fuentes."),
  h2("5.3 Power BI en la nube (Supabase)"),
  vi("**Por qué:** para que el informe no dependa de un MySQL instalado en cada equipo. El entregable principal es **TFM_Estres_supabase.pbix**."),
  vi("**Migración automatizada:** un script crea el esquema en PostgreSQL con 6 ficheros SQL, copia los datos desde MySQL y crea el usuario de solo lectura. Se puede repetir siempre que cambien los datos."),
  vi("**Validación:** compara las filas de cada tabla y **7 cifras de control** con MySQL: 7 de 7, y 20 de 20 objetos con las mismas filas (las 19 tablas y la vista `vw_fuentes`)."),
  vi("**Textos corregidos:** en Supabase se añadieron las tildes y «Sí» en lugar de «Yes»; por eso el entregable es la versión de la nube."),
  vi("**Seguridad:** Power BI se conecta con el usuario **tfm_lector**, que solo puede leer; las credenciales están en un fichero .env que nunca se sube al repositorio."),
  vi("**Siempre activo:** el plan gratuito pausa los proyectos inactivos; una tarea de GitHub Actions consulta la base cada día (las cuatro vistas públicas, con su recuento)."),
  vi("El .pbix **se abre con los datos incluidos, sin credenciales**; solo hacen falta para pulsar «Actualizar»."),
  h2("5.4 El informe: rediseño tras la retroalimentación"),
  p("La primera versión tenía **11 pestañas**, y cuatro de ellas obligaban a hacer scroll. La tutora la calificó con un **7,5** y señaló tres problemas: pestañas con scroll, demasiados datos y demasiadas pestañas. Pidió «centrar el tiro» o hacer algo versátil que permitiera explorar sin pasar por tantas pestañas. La versión 2 responde a las dos cosas:"),
  tabla(["Lo que pidió la tutora", "Cómo se resolvió"], [
    ["Sin pestañas con scroll", "Las 5 páginas miden 1280 × 720 y caben enteras en pantalla"],
    ["Menos pestañas", "De 11 a 5, una por pregunta. El detalle sale a demanda: la ficha del dataset (clic derecho → Obtener detalles) y los tooltips (pasar el ratón)"],
    ["Menos datos", "Pocos gráficos por página, con títulos que dicen el hallazgo («Buscar ayuda depende de los antecedentes familiares, no del estrés»)"],
    ["Algo versátil para explorar", "El Explorador: dos selectores (parámetros de campo) eligen qué ver (género, edad, estudios, bloque o fuente) y qué medir (% Alto, % Moderado o registros), sin cambiar de página"],
    ["Un diseño mejor", "Menú lateral con icono por página, cabecera blanca con el título y la fuente de los datos, y paneles blancos sobre fondo gris liso. Los paneles van dibujados en la imagen de fondo, así que no hay bordes dobles y todo queda alineado"],
  ], [2700, 6370], { primeraNegrita: true }),
  espacio(),
  tabla(["Página", "Pregunta", "Contenido"], [
    ["Resumen", "¿Qué encontramos?", "Los 6 KPIs (al pasar el ratón, su definición y su histórico), los 4 hallazgos con un botón a su página y el nivel de estrés por bloque"],
    ["Explorador", "¿Quién tiene más estrés?", "Los dos selectores, los filtros de bloque, género, edad y estudios, y el árbol de descomposición"],
    ["Señales", "¿Qué lo explica y se puede detectar?", "El lenguaje (LIWC por foro), la búsqueda de ayuda frente a los antecedentes y el AUC de los modelos con sus alertas"],
    ["Factores", "¿Qué eleva la probabilidad de estrés Alto?", "Los influenciadores clave (inteligencia artificial de Power BI): qué valores de género, edad, estudios y bloque multiplican la probabilidad de cada nivel de estrés"],
    ["Confianza", "¿Podemos fiarnos de los datos?", "Las reglas de calidad por dimensión, la completitud por dataset y cómo leerla"],
  ], [1500, 2600, 4970], { primeraNegrita: true }),
  p("Los influenciadores clave se probaron primero dentro de Señales, pero allí solo se veían uno o dos factores y había que bajar dentro del visual. Por eso tienen una página propia, Factores, donde se ven seis sin bajar. La versión entregada se conserva como copia de seguridad, y las cifras no cambian: el rediseño solo afecta a la presentación."),
  ...imagenSi("figuras/powerbi/v2/p0_resumen.png", 560, "Figura 6. Página Resumen: el menú lateral, los 6 KPIs y los 4 hallazgos."),
  h2("5.5 Los 9 insights"),
  p("Todos se obtuvieron con el mismo método: **detectar** un patrón en un gráfico, **aislarlo** con los filtros y el árbol de descomposición, **descartar el efecto composición** (comprobarlo dentro de cada fuente, porque tienen tamaños muy distintos) y **contrastarlo** con el datawarehouse, los KPIs, los modelos y el SQL."),
  tabla(["#", "Insight", "Dato clave", "Página"], INSIGHTS, [400, 4300, 3070, 1300], { centrar: [0] }),
  caja("Cómo leer las cifras (insight 6)", "Cada fuente define «Alto» con su propio criterio, y la mayor (Mental Health Dataset) es el **81,8 %** de los registros. Por eso el 33,7 % global no es una prevalencia: el informe **compara tendencias dentro de cada fuente**, no niveles absolutos entre fuentes. Decirlo antes de que lo pregunte el tribunal demuestra dominio."),
  espacio(),
  ...imagenSi("figuras/powerbi/v2/p1_explorador.png", 560, "Figura 7. Explorador: «Ver por» y «Medir» cambian la gráfica, y el árbol de descomposición desglosa el estrés Alto."),
  h2("5.6 Analítica avanzada (parte opcional de la rúbrica)"),
  vi("Los modelos del Objetivo 2 se ven en la página Señales, con sus alertas."),
  vi("Los **parámetros de campo** del Explorador dejan elegir el eje y la medida de la gráfica principal, en lugar de tener una página por cada combinación."),
  vi("El **árbol de descomposición** (inteligencia artificial de Power BI) busca solo los cortes con más estrés."),
  vi("Los **influenciadores clave** (página Factores) estiman qué valores multiplican la probabilidad de estrés Alto: «Rango de edad es <18» 1,51x y «Género es Otro» 1,66x. Los dos primeros, «Género es No reportado» (1,70x) y «Bloque es Percepción emocional» (1,68x), describen fuentes y no personas: es el efecto composición del insight 6."),
  h2("5.7 Servicio web y calidad del dato"),
  p([...md("El informe se publicó como **servicio web público** ("), enlace(URL_WEB, URL_WEB), ...md("): un único HTML que reproduce el informe con los mismos datos, filtros y medidas, sin instalar Power BI ni tener credenciales. Incluye una pestaña Arquitectura con los diagramas y 4 consultas en vivo a la API de Supabase (catálogo 12 filas, KPIs 6, modelos 8, reglas 49), que solo permite leer vistas agregadas.")], { alignment: AlignmentType.LEFT }),
  p("La **calidad y el gobierno del dato** se organizan según las áreas del marco **DAMA-DMBOK**: calidad (49 reglas y 17 controles), metadatos y linaje (ficha de cada dataset y catálogo de KPIs), datos de referencia (dimensiones conformes, completitud medida: género 95,6 %, edad 20,7 %, estudios 15,3 %), seguridad (usuario de solo lectura, credenciales fuera del repositorio) y aptitud de uso (sintéticos excluidos, alertas visibles)."),
  h2("5.8 Cierre: conclusiones, limitaciones y trabajo futuro (1 minuto)"),
  h3("Conclusiones"),
  num("**La presión académica y el aislamiento** se asocian con más estrés estudiantil, y en redes **importa el patrón de uso, no el tiempo**.", "concl"),
  num("**El lenguaje delata el estrés**: se detecta en texto con un AUC de 0,84.", "concl"),
  num("**Más estrés no lleva a pedir más ayuda**: lo que la mueve son los antecedentes familiares.", "concl"),
  num("**Mujeres, menores de 18 y personas con menos estudios** concentran más estrés Alto: son colectivos prioritarios.", "concl"),
  num("**La señal predictiva es real pero moderada**, y un modelo simple basta.", "concl"),
  num("Es posible **integrar fuentes heterogéneas sin identificador común** con dimensiones conformes y un constructo común, y llevarlo de una base local a la nube y a la web con las mismas cifras.", "concl"),
  h3("Limitaciones"),
  vi("Datos autorreportados y transversales: asociaciones, no causas."),
  vi("Poblaciones no siempre estudiantiles; cada fuente define el estrés con su criterio."),
  vi("Solo el 17 % de los registros tiene género y edad a la vez."),
  vi("Modelos de investigación, no de diagnóstico."),
  h3("Trabajo futuro"),
  vi("Datos longitudinales con un identificador común (por ejemplo, una encuesta propia en una universidad)."),
  vi("Cargar las respuestas por ítem del DASS-42 (`b4_dass_item` está vacía)."),
  vi("Deep learning para el texto y ajuste de umbrales; matriz de responsabilidades (RACI), glosario y monitorización automática de las reglas."),
  h2("Cifras para memorizar"),
  tabla(["Cifra", "Qué es"], [
    ["5 + 3 páginas", "Páginas visibles (antes 11) y ocultas (ficha del dataset y dos tooltips)"],
    ["7,5 · 9,7 · 7,5", "Notas de las entregas 1, 2 y 3; la de la Entrega 3 llevó al rediseño"],
    ["20 tablas · 18 relaciones · 56 medidas", "Modelo semántico de Power BI (con los 2 parámetros del Explorador)"],
    ["18 CSV", "Exportados de MySQL para la versión local"],
    ["19 tablas · 8 vistas", "Esquema en Supabase"],
    ["7 de 7 · 20 de 20", "Cifras de control y objetos iguales entre MySQL y Supabase (19 tablas + vw_fuentes)"],
    ["9 insights", "Documentados con su método y capturas"],
    ["81,8 %", "Peso de la mayor fuente en los registros (por qué no comparar niveles)"],
  ], [3300, 5770], { primeraNegrita: true }),
  h2("Qué mostrar en pantalla"),
  vi("**Demostración en vivo** del .pbix: Resumen (pasar el ratón por un KPI) → botón «Explorar» → Ver por «Rango de edad» y filtro Femenino → clic derecho en un dataset → Obtener detalles."),
  vi("Plan B: el **servicio web** o el PDF del informe abiertos en otra pestaña."),
  h2("Preguntas probables del tribunal"),
  ...preguntas([
    ["¿Qué aporta vuestro Power BI que no haga un Excel con filtros?", "Un modelo de datos en constelación con dimensiones compartidas, un Explorador con parámetros de campo para elegir qué ver y qué medir, detalle por clic, tooltips de página, el árbol de descomposición y los influenciadores clave (los dos visuales de inteligencia artificial de Power BI), sobre 319.318 registros de 9 fuentes."],
    ["La tutora criticó el diseño. ¿Qué cambiasteis?", "Pasamos de 11 pestañas, algunas con scroll, a 5 páginas que caben en pantalla, una por pregunta. Lo que antes ocupaba varias pestañas (panorama, demografía, DASS y exploración) está ahora en un solo Explorador con dos selectores, y el detalle sale a demanda con la ficha del dataset y los tooltips. Además, cambiamos el aspecto: menú lateral, cabecera blanca y paneles limpios, con menos bordes y más aire. Las cifras no cambiaron: solo la forma de presentarlas."],
    ["¿Por qué Supabase y no publicar en Power BI Service?", "Para tener una base de datos real en la nube, independiente del equipo de cada persona, con un usuario de solo lectura y una API pública. El mismo modelo sirve al Power BI y al servicio web, y el plan gratuito basta para el proyecto."],
    ["¿Cómo garantizáis que las cifras son correctas?", "Con validaciones automáticas: 7 cifras de control y el número de filas de las 20 tablas y vistas coinciden entre MySQL y Supabase, y las mismas medidas dan los mismos valores en Power BI y en la web. Además, el histórico de KPIs muestra que el cálculo es reproducible."],
    ["¿Es seguro publicar los datos?", "La tutora accede con un usuario que solo puede leer; la API pública solo expone vistas agregadas, sin registros individuales; las credenciales nunca se suben al repositorio. Además, los datos de origen son públicos y anónimos."],
    ["¿Por qué el 33,7 % de estrés Alto no es la prevalencia real?", "Porque cada fuente define «Alto» con su propio criterio y una sola fuente aporta el 81,8 % de los registros. Por eso comparamos tendencias dentro de cada fuente (insight 6)."],
    ["¿Qué recomendaríais a una universidad?", "Priorizar a los colectivos con más estrés (mujeres, menores de 18, menos estudios), trabajar el aislamiento y el uso ansioso de redes, y acercar la ayuda a quien no tiene antecedentes familiares, porque es quien menos la pide aunque la necesite."],
  ]),
];

// ---------------- Preguntas transversales y anexos
const transversales = [
  h1("Preguntas transversales (para todo el grupo)"),
  p("Preguntas sobre el proyecto en conjunto. Como todas las demás, las responde la persona a la que se le pregunte; los demás solo complementan si aportan algo nuevo."),
  ...preguntas([
    ["¿Qué es lo más original del proyecto?", "La integración de fuentes heterogéneas sin identificador común mediante dimensiones conformes y un constructo común, el tratamiento de la calidad del dato como resultado (detectar sintéticos y un dataset sospechoso) y la arquitectura completa: de MySQL local a la nube, al Power BI y a un servicio web, con las mismas cifras y todo versionado en GitHub."],
    ["¿Qué haríais diferente si empezarais de nuevo?", "Buscar o recoger datos con un identificador común y longitudinales, para estudiar causas y evolución; diseñar las dimensiones conformes desde el principio (llegaron tras la retroalimentación); diseñar el informe por preguntas desde la primera versión; fijar las versiones de las librerías desde el primer día; y priorizar fuentes estrictamente estudiantiles."],
    ["¿Qué aprendisteis de la retroalimentación de la tutora?", "Que sin dimensiones comunes un proyecto con muchas fuentes se fragmenta. La corrección (modelo v2, constructo común, política de sintéticos) es lo que permitió el informe unificado de la Entrega 3."],
    ["¿Cómo os organizasteis como grupo?", "Repartimos las tareas por áreas, con un responsable y un apoyo en cada una (tabla de reparto de la memoria, apartado 3.3), pero todo pasó por todo el grupo: revisábamos juntos cada entrega, el Power BI y el repositorio fueron trabajo de todos, y trabajábamos con unas cifras oficiales comunes y un registro de cambios. Por eso cualquiera de nosotros puede explicar cualquier parte. Usamos un repositorio en GitHub con una rama por entrega."],
    ["¿Cuánto costaría hacer este proyecto?", "En licencias, nada: todas las herramientas son gratuitas (Python, MySQL, Power BI Desktop, Supabase y GitHub). El coste es el tiempo: el TFM vale 10 ECTS, unas 250 horas por persona y 1.250 para el grupo (Real Decreto 1125/2003). A una tarifa de referencia de 13,17 €/hora, la de un analista de datos junior, serían unos 16.460 €."],
    ["¿Cuál es la utilidad práctica?", "Ayudar a servicios de bienestar universitarios a priorizar colectivos y factores, y apoyar la detección temprana por vías indirectas, como el lenguaje, justo donde la persona no pide ayuda."],
    ["¿Qué limitación os preocupa más?", "La comparabilidad entre fuentes: cada una mide el estrés a su manera y con poblaciones distintas. Lo mitigamos comparando tendencias dentro de cada fuente y documentando el criterio de cada una."],
  ]),
];

// Los anexos ya son material de consulta: sin notas al pie
notasActivas = false;
const chuleta = [
  h1("Anexo A. Chuleta de cifras"),
  p("Las cifras oficiales del proyecto. Usad siempre estas, con los mismos redondeos."),
  tabla(["Ámbito", "Cifra", "Qué es"], [
    ["Datos", "11 datasets · 12 ficheros · 4 bloques", "Dreaddit en entrenamiento y prueba"],
    ["Datos", "334.318 · 319.318", "Registros cargados · registros de las 9 fuentes reales"],
    ["Datos", "3 sintéticos (15.000 registros)", "Student Habits, Social Media/Sleep, Lifestyle"],
    ["Proyecto", "1.250 horas · 16.460 €", "Horas estimadas (10 ECTS × 25 h × 5 personas) y coste a 13,17 €/hora"],
    ["Calidad", "49 reglas: 39 OK, 10 avisos, 0 errores", "Reglas de calidad del dato"],
    ["Calidad", "17 controles: 14 OK, 3 avisos", "Carga, ETL, migración, seguridad e informe"],
    ["Calidad", "Género 95,6 % · edad 20,7 % · estudios 15,3 %", "Completitud de las dimensiones"],
    ["Modelo", "20 tablas (8 dim. + 12 hechos)", "Modelo relacional v2 en MySQL"],
    ["Modelo", "6 vistas en estrella", "Capa de consumo para Power BI"],
    ["Modelo", "19 tablas + 8 vistas", "Esquema en Supabase"],
    ["Modelo", "7.446", "Mujeres 18-25 con estrés Alto, en 7 fuentes"],
    ["KPIs", "33,68 % · 2,89 · 72,69 % · 49,41 % · 2,58 · 17,01 %", "Estrés Alto · brecha ansiedad · riesgo crítico · tratamiento · LIWC · cobertura"],
    ["EDA", "r = 0,71 · 0,59 · 0,42", "Aislamiento–depresión · preocupación · comparación social"],
    ["EDA", "72,4 % frente a 35,1 %", "Tratamiento con y sin antecedentes familiares"],
    ["Modelos", "8 tareas · AUC 0,73-0,84 · media 0,786", "Rango en las 7 fuentes con señal real (sin Depression Student); media sin las 2 alertas (Depression Student y Academic Stress)"],
    ["Modelos", "0,838 · 0,82 · 0,998", "NLP híbrido · NLP solo texto · Depression Student"],
    ["Power BI", "5 + 3 páginas · 20 tablas · 56 medidas", "Informe (versión 2) y modelo semántico"],
    ["Insights", "9 · 81,8 %", "Insights · peso de la mayor fuente"],
    ["Agente", "0-4 Bajo · 5-9 Moderado · 10-21 Alto", "Cortes de la GAD-7 en el constructo común (máximo 21 puntos)"],
    ["Agente", "13.464 · AUC 0,797 · n = 481", "Respuestas de la fuente GAD-7 · modelo SMMH (Random Forest) del segundo indicador"],
    ["Agente", "9 herramientas · 58 pruebas · 0 €", "Herramientas de solo lectura del MCP (el chat añade guardar_resultado) · pruebas automáticas · coste"],
  ], [1400, 3800, 3870], { primeraNegrita: true }),
];

const glosario = [
  h1("Anexo B. Glosario"),
  p("Las mismas definiciones que aparecen en las notas al pie, reunidas por orden alfabético."),
  tabla(["Término", "Significado"], [
    ...GLOSARIO.map(([termino, , def]) => [termino, def]),
    ["Brecha (sobreajuste)", "Accuracy de entrenamiento menos accuracy de prueba. Por encima de 0,15 indica sobreajuste."],
  ].sort((x, y) => x[0].localeCompare(y[0], "es")), [2300, 6770], { primeraNegrita: true }),
];

const fuentes = [
  h1("Anexo C. Dónde está cada cosa"),
  p("Rutas desde la carpeta **Documentacion y entrega\\Entrega\\**, para repasar el detalle de cada parte."),
  tabla(["Parte", "Documentos de referencia"], [
    ["1", "..\\Plantilla propuesta proyectos_2604_2.pdf · Objetivo1\\Diccionario de datos.xlsx · ..\\Enlaces.txt"],
    ["2", "Objetivo1\\Sintesis objetivo 1 Final.pdf · Objetivo1\\Objetivo1_Desarrollo_Completo.docx · Objetivo1\\figurasObje1 · Objetivo1\\Reglas de Calidad"],
    ["3", "Objetivo1\\Respuesta_Retroalimentacion_EntregaI_v3.pdf · Objetivo1\\Modelo MySQL · Objetivo2\\Sintesis_Entrega2_ETL_KPIs.pdf · Objetivo2\\KPIs_TFM.docx"],
    ["4", "Objetivo2\\Sintesis_Objetivo2_Modelado.pdf · Objetivo2\\Notebooks\\09_modelado_objetivo2.ipynb · Objetivo2\\figuras_modelado"],
    ["5", "Objetivo3\\Sintesis_Entrega3_PowerBI.pdf · Objetivo3\\insights\\v4\\Insights_PowerBI_TFM_Estres_v4.docx (vigente; el entregado es Objetivo3\\insights\\Insights_PowerBI_TFM_Estres.docx) · Objetivo3\\supabase\\powerbi\\Entrega\\TFM_Estres_supabase.pbix"],
    ["Todas", "Memoria\\Finales\\Memoria_TFM_final_v8.pdf (memoria final, la que se entrega) · Memoria\\Diapositivas\\Presentacion_Defensa_TFM_v6.pptx (presentación de la defensa, versión 6; las anteriores se conservan) · Memoria\\Guia\\Guia_Defensa_TFM_v8.pdf (esta guía) · Memoria\\Guia\\Indice_Memoria_TFM.docx (índice de trabajo de la memoria)"],
    ["Agente", "MCP\\especificacion_agente_mcp_vN.md (especificación del agente; la vigente es la de número más alto) · MCP\\enlaces_agente_mcp.md (direcciones y cómo comprobarlo; los códigos de acceso no se escriben) · repositorio, carpeta mcp"],
  ], [900, 8170], { primeraNegrita: true, centrar: [0] }),
  p([t("Repositorio: "), enlace(URL_REPO, URL_REPO), t(" · Servicio web: "), enlace(URL_WEB, URL_WEB), t(" · Agente: "), enlace("https://tfm-agente.onrender.com", "https://tfm-agente.onrender.com")], { alignment: AlignmentType.LEFT, spacing: { before: 160 } }),
];

// ------------------------------------------------------------------ documento
const doc = new Document({
  creator: "Grupo LUHN", title: "Guía del proyecto para la defensa",
  footnotes: NOTAS,
  styles: {
    default: { document: { run: { font: SERIF, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SANS, size: 32, bold: true, color: AZUL }, paragraph: { spacing: { before: 120, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SANS, size: 25, bold: true, color: TINTA }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: SANS, size: 22, bold: true, color: TEAL }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: "vinetas", levels: [
      { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } },
      { level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 260 } } } }] },
    ...["numeros", "obj", "pasos", "concl"].map((reference) => ({ reference, levels: [
      { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 300 } } } }] })),
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1418, right: 1418 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      t("Grupo LUHN · Guía del proyecto para la defensa (versión 8) · ", { size: 16, color: GRIS }), new TextRun({ children: [PageNumber.CURRENT], font: SERIF, size: 16, color: GRIS })] })] }) },
    children: [...portada, ...indice, ...comoUsar, ...resumen, ...historia, ...lineaTiempo, ...parte1, ...parte2, ...parte3, ...parte4, ...parte5,
      ...transversales, ...chuleta, ...glosario, ...fuentes],
  }],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(SALIDA, buf); console.log("OK", SALIDA); });
