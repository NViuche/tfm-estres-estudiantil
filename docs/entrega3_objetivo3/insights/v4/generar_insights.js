// Documento de insights, versión 4: la versión 3 con las correcciones de la revisión de la memoria del 10/12/2026 (Memoria_TFM_final_v3)
// (11 datasets en 12 ficheros). Uso: node generar_insights.js <carpeta_figuras> <salida.docx>
// La versión entregada (../../Insights_PowerBI_TFM_Estres.docx), la versión 2 (../v2) y la versión 3 (../v3) no se modifican.
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, LevelFormat, BorderStyle, Footer, PageNumber, TableOfContents, PageBreak, ExternalHyperlink,
} = require("docx");

const [, , FIG, SALIDA] = process.argv;
const TEAL = "1F6F6B", INK = "264653", GRIS = "5B6B70", CORAL = "C8553D";
const FUENTE = "Arial";
const ANCHO = 9026; // A4 con márgenes de 2,54 cm
const URL_WEB = "https://claude.ai/artifact/7DuVNnNh38qLgELbcKAG8b";  // versión web interactiva del informe

// ---------------------------------------------------------------- piezas
const t = (text, o = {}) => new TextRun({ text, font: FUENTE, ...o });
const p = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [t(runs)], spacing: { after: 120, line: 288 }, ...o });
const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t(text)] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(text)] });
const vineta = (runs) => new Paragraph({ numbering: { reference: "vinetas", level: 0 }, children: Array.isArray(runs) ? runs : [t(runs)], spacing: { after: 60, line: 276 } });
const etiqueta = (nombre, texto) => p([t(nombre + ". ", { bold: true, color: TEAL }), ...(Array.isArray(texto) ? texto : [t(texto)])]);
const b = (text) => t(text, { bold: true });
const enlace = (url) => new ExternalHyperlink({ link: url, children: [t(url, { color: "1F6F6B", underline: {} })] });

let nFig = 0;
// Figura solo si la captura existe (p. ej., la página 8 hasta que se exporte el PDF del informe con ella)
const figuraSi = (archivo, pie) => fs.existsSync(path.join(FIG, archivo)) ? figura(archivo, pie) : [];
function figura(archivo, pie) {
  nFig += 1;
  const datos = fs.readFileSync(path.join(FIG, archivo));
  // Alto según la proporción real de la imagen (cabecera PNG): la página Explorar es más alta que las demás
  const alto = Math.round(600 * datos.readUInt32BE(20) / datos.readUInt32BE(16));
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true,
      children: [new ImageRun({ type: "png", data: datos, transformation: { width: 600, height: alto },
        altText: { title: pie, description: pie, name: archivo } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 },
      children: [t(`Figura ${nFig}. `, { bold: true, size: 18, color: GRIS }), t(pie, { italics: true, size: 18, color: GRIS })] }),
  ];
}

const borde = { style: BorderStyle.SINGLE, size: 4, color: "D9D2C7" };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };
function tabla(anchos, cabecera, filas) {
  const celda = (texto, w, cab, i) => new TableCell({
    width: { size: w, type: WidthType.DXA }, borders: bordes, margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: cab ? { type: ShadingType.CLEAR, fill: "2A7F7F", color: "auto" } : (i % 2 ? { type: ShadingType.CLEAR, fill: "F2F8F7", color: "auto" } : undefined),
    children: [new Paragraph({ spacing: { after: 0 }, children: [t(texto, { size: 19, bold: cab, color: cab ? "FFFFFF" : INK })] })],
  });
  return new Table({
    width: { size: anchos.reduce((a, c) => a + c, 0), type: WidthType.DXA }, columnWidths: anchos,
    rows: [new TableRow({ tableHeader: true, children: cabecera.map((c, j) => celda(c, anchos[j], true, 0)) }),
      ...filas.map((f, i) => new TableRow({ children: f.map((c, j) => celda(c, anchos[j], false, i)) }))],
  });
}

// ---------------------------------------------------------------- contenido
const portada = [
  new Paragraph({ spacing: { before: 2400, after: 120 }, children: [t("TFM · Análisis multidimensional del estrés estudiantil", { size: 24, color: TEAL, bold: true })] }),
  new Paragraph({ heading: HeadingLevel.TITLE, children: [t("Insights del informe de Power BI")] }),
  new Paragraph({ spacing: { after: 600 }, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: TEAL, space: 8 } },
    children: [t("Objetivo 3: explotación de los datos y descubrimiento de insights · versión 4", { size: 26, color: GRIS })] }),
  p([b("Máster en Business Analytics e Inteligencia Artificial"), t(" · UNIE / INESDI")]),
  p([b("Equipo: "), t("Obed Isaí Alvarado Núñez, Roberto Mario Brochero López, Raúl Cervantes Iglesias, Andrés Francisco García Grajales, Santiago Nicolas Viuche Pinilla")]),
  p([b("Fichero Power BI: "), t("TFM_Estres_supabase.pbix (datos en Supabase, esquema tfm)")]),
  p([b("Versión web interactiva: "), enlace(URL_WEB)]),
  p([b("Fecha: "), t("diciembre de 2026 (versión 4: el informe rediseñado tras la retroalimentación de la Entrega 3, con el recuento de fuentes y las correcciones de la memoria final)")]),
  new Paragraph({ children: [new PageBreak()] }),
];

const indice = [
  new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t("Contenido")] }),
  new TableOfContents("Contenido", { hyperlink: true, headingStyleRange: "1-2" }),
  p([t("Si el índice aparece vacío, en Word: clic derecho sobre él → Actualizar campos.", { italics: true, size: 18, color: GRIS })]),
  new Paragraph({ children: [new PageBreak()] }),
];

const resumen = [
  h1("1. Resumen"),
  p("El informe de Power BI reúne 11 datasets públicos (12 ficheros, porque Dreaddit trae uno de entrenamiento y otro de prueba) sobre estrés estudiantil, organizados en 4 bloques (factores internos, hábitos digitales, percepción emocional y validación psicológica). Las 9 fuentes con señal real suman 319.318 registros; los 3 datasets sintéticos se excluyen de las medidas. Cada fuente se compara con las demás a través de un nivel de estrés común (Bajo / Moderado / Alto) y de las dimensiones conformes de género, edad y nivel educativo."),
  p("Explorando el informe encontramos nueve insights. Los cuatro primeros describen a quién afecta más el estrés y quién busca ayuda; los tres siguientes explican cómo deben leerse las cifras y hasta dónde llegan los modelos; el octavo evalúa la calidad de los propios datos y el noveno compara los algoritmos de predicción."),
  tabla([600, 4300, 2826, 1300], ["N.º", "Insight", "Dato clave", "Página"], [
    ["1", "Buscar ayuda depende de los antecedentes familiares, no del nivel de estrés", "≈ 72 % frente a ≈ 35 %, igual en los tres niveles", "Señales"],
    ["2", "Las mujeres reportan más estrés que los hombres en casi todas las fuentes", "39,1 % frente a 32,0 %; en 3 de 4 bloques", "Explorador y Factores"],
    ["3", "El estrés Alto disminuye con la edad", "48,3 % (<18) → 18,0 % (>50)", "Explorador y Factores"],
    ["4", "A más nivel educativo, menos estrés Alto y severo", "34,2 % → 29,8 % → 26,4 %", "Explorador"],
    ["5", "El lenguaje delata el estrés, sobre todo fuera de los foros de ansiedad", "Ratio LIWC 2,58; hasta 4,83 en r/stress", "Señales"],
    ["6", "El porcentaje global lo marca una sola fuente: se comparan tendencias, no niveles", "Mental Health Dataset = 81,8 % de los registros", "Resumen, Explorador y Factores"],
    ["7", "La señal predictiva es real pero moderada, y dos fuentes exigen cautela", "AUC medio 0,786; 2 datasets con alerta", "Señales"],
    ["8", "Los datos de origen son de buena calidad, pero la completitud demográfica limita los cruces", "39 de 49 reglas OK, 0 errores; edad informada en el 20,7 %", "Confianza"],
    ["9", "Un modelo simple basta: la Regresión Logística iguala a los algoritmos complejos sin sobreajustar", "A menos de 0,015 de AUC del mejor en las 8 fuentes", "Señales"],
  ]),
  p(""),
  p([b("Versión web interactiva. "), t("Los insights también pueden comprobarse desde el navegador, sin instalar Power BI: "), enlace(URL_WEB),
    t(". La versión web reproduce las páginas del informe con los mismos datos de Supabase, filtros y medidas; en el Explorador se eligen «Ver por» y «Medir» como en Power BI, el árbol de descomposición se despliega con un clic y un clic sobre cualquier dataset abre su ficha. Incluye además una pestaña con la arquitectura de los datos.")]),
];

const metodo = [
  h1("2. Cómo se exploró el informe"),
  p("Tras la retroalimentación de la Entrega 3, el informe pasó de once pestañas a cinco páginas sin scroll, una por pregunta, con un menú lateral: Resumen (¿qué encontramos?: los 6 KPIs del DWH y los 4 hallazgos principales), Explorador (¿quién tiene más estrés?), Señales (¿qué lo explica y se puede detectar?: lenguaje, búsqueda de ayuda y modelos), Factores (¿qué eleva la probabilidad de estrés Alto?: los influenciadores clave) y Confianza (¿podemos fiarnos de los datos?: reglas de calidad y completitud). El detalle sale a demanda: al pasar el ratón por un KPI aparecen su definición y su histórico; al pasar por un dataset, su resumen; y con clic derecho → Obtener detalles se abre la ficha del dataset, con su criterio de estrés y su mejor modelo. Las cifras no cambiaron respecto a la versión entregada. Cada insight se obtuvo con el mismo procedimiento, que también sirve para reproducirlo:"),
  vineta([b("Detectar. "), t("Un patrón llama la atención en un gráfico o una tarjeta: una diferencia grande entre categorías o una tendencia que se repite.")]),
  vineta([b("Aislar. "), t("En el Explorador, «Ver por» elige el eje de la gráfica (género, rango de edad, nivel educativo, bloque o fuente) y «Medir» la medida (% de estrés Alto, % Moderado o registros); los filtros de bloque, género, edad y estudios comprueban si el patrón se mantiene en cada subgrupo o desaparece. El árbol de descomposición encadena esos cortes (por ejemplo, bloque → género → edad) y su opción «Valor alto» busca por sí sola el corte con más estrés Alto.")]),
  vineta([b("Descartar el efecto composición. "), t("Como las fuentes tienen tamaños muy distintos, un patrón global puede deberse solo a qué fuente aporta cada grupo. Por eso cada insight se verificó también dentro de cada dataset.")]),
  vineta([b("Contrastar. "), t("Se cruzó con las tablas del DWH, los KPIs, los modelos del Objetivo 2 y los influenciadores clave de la página Factores, que estiman qué valores multiplican la probabilidad de estrés Alto. Todas las cifras de este documento coinciden con las calculadas en SQL sobre MySQL y sobre Supabase.")]),
  etiqueta("Cómo leer las cifras", "Cada fuente define «Alto» con su propio criterio nativo (por ejemplo, GAD-7 ≥ 10 o un índice 4–5 sobre 5), mapeado al constructo común. Por eso el informe compara tendencias dentro de cada fuente, no niveles absolutos entre fuentes (insight 6)."),
  ...figura("p0_resumen.png", "Página Resumen: menú lateral, los 6 KPIs del DWH, los 4 hallazgos principales y el nivel de estrés por bloque."),
  p([t("El Explorador sustituye a las antiguas páginas Panorama, Demografía y Explorar. En el árbol de descomposición, la ruta Bloque = Validación psicológica (34,1 %) → Género = Femenino (39,0 %) → Rango de edad = 18-25 (37,6 %) → Nivel educativo muestra en una sola vista tres de los insights de este documento: más estrés en mujeres, que baja con la edad y con los estudios (de 40,4 % en secundaria a 35,0 % en posgrado). El árbol oculta las ramas «No reportado».")]),
  ...figura("p1_explorador.png", "Página Explorador: «Ver por» y «Medir», los filtros y el árbol de descomposición con la ruta Validación psicológica → Femenino → 18-25 → Nivel educativo."),
];

const insights = [
  h1("3. Insights"),

  h2("Insight 1. Buscar ayuda depende de los antecedentes familiares, no del nivel de estrés"),
  etiqueta("Qué muestra", "Entre quienes tienen antecedentes familiares de salud mental, alrededor del 72 % ha buscado tratamiento; entre quienes no los tienen, alrededor del 35 %. Esa diferencia de unos 37 puntos es la misma en los tres niveles de estrés: 35,7 % / 34,6 % / 35,2 % sin antecedentes y 73,2 % / 71,8 % / 72,5 % con antecedentes (Bajo / Moderado / Alto). Sentir más estrés no aumenta la búsqueda de ayuda."),
  etiqueta("Cómo se encontró", "En la página Señales, la tarjeta «% busca tratamiento» marca un 49,4 % global. Al mirar el gráfico «Buscar ayuda depende de los antecedentes, no del estrés», las columnas de cada color tienen prácticamente la misma altura en Bajo, Moderado y Alto, mientras que entre colores la diferencia es enorme."),
  etiqueta("Comprobación", "La tabla dwh_brecha_tratamiento (54.207 respondentes del Mental Health Dataset) confirma que entre niveles de estrés la variación es de 1,1 puntos sin antecedentes y de 1,4 con ellos, y entre grupos con y sin antecedentes está entre 36 y 38 puntos."),
  etiqueta("Qué implica", "Hay una brecha entre malestar y ayuda: 7.751 personas con estrés Alto y sin antecedentes familiares no han buscado tratamiento. Las campañas de detección y orientación deberían dirigirse a ese grupo, que no tiene un referente cercano que normalice pedir ayuda."),
  etiqueta("Cautela", "El Mental Health Dataset es una encuesta amplia, no exclusivamente estudiantil, y su variable de estrés es autopercibida («estrés creciente»: sí / tal vez / no)."),
  ...figura("p2_senales.png", "Página Señales: vocabulario de ansiedad por foro, búsqueda de tratamiento por nivel de estrés y antecedentes, y AUC del mejor modelo por fuente."),

  h2("Insight 2. Las mujeres reportan más estrés que los hombres en casi todas las fuentes"),
  etiqueta("Qué muestra", "El 39,1 % de los registros femeninos está en estrés Alto, frente al 32,0 % de los masculinos. En el DASS-42, la ansiedad media de las mujeres supera en 2,89 puntos a la de los hombres (31,0 frente a 28,1; KPI 2), y el porcentaje de estrés severo es mayor en las mujeres en los tres niveles educativos: 40,4 % frente a 28,2 % (secundaria), 35,8 % frente a 25,5 % (grado) y 35,0 % frente a 23,7 % (posgrado)."),
  etiqueta("Cómo se encontró", "En el Explorador, con «Ver por» = Género y «Medir» = % estrés Alto. Después, aplicando el filtro Bloque uno a uno, la diferencia se mantiene en Factores internos (35,1 % frente a 16,5 %), Hábitos digitales (53,2 % frente a 36,0 %) y Validación psicológica (39,0 % frente a 32,8 %). En el DASS-42, la comparación por estudios y género sale de la tabla dwh_dass_severidad del DWH."),
  etiqueta("Comprobación", "Dentro de cada dataset, las mujeres tienen más estrés Alto en 5 de las 6 fuentes con género informado (Student Anxiety GAD-7: 34 % frente a 16 %; DASS-42: 38 % frente a 27 %; Social Media and Mental Health: 53 % frente a 36 %; Mental Health Dataset: 40 % frente a 33 %; Student Mental Health Survey: 67 % frente a 37 %, con solo 87 registros). La única excepción es Depression Student (49 % frente a 52 %), en el bloque Percepción emocional. Con el filtro de fuente aplicado en el Explorador (Ver por = Género), cada una de estas comparaciones se reproduce en un clic. En la página Factores, los influenciadores clave sitúan «Género es Otro» entre los factores que más elevan la probabilidad de estrés Alto (1,66x)."),
  etiqueta("Qué implica", "La perspectiva de género debe estar presente en cualquier programa de bienestar estudiantil, con atención especial a la ansiedad."),
  etiqueta("Cautela", "El 91 % de los registros masculinos procede del Mental Health Dataset, y la categoría «Otro» (49,3 %) tiene solo 677 registros. Los datos son autorreportados, y parte de la diferencia puede deberse a que las mujeres declaran más el malestar."),
    p("El DASS-42 precisa la diferencia por escalas (tabla dwh_dass_severidad del DWH): entre los 18 y los 25 años, la ansiedad y el estrés separan a mujeres y hombres casi 3 puntos (31,0 frente a 28,1 y 35,7 frente a 32,8, en escalas de 14 a 56), mientras que la depresión apenas los separa (35,1 frente a 34,4). La diferencia de género está en la ansiedad y el estrés, no en el ánimo."),
  
  h2("Insight 3. El estrés Alto disminuye con la edad"),
  etiqueta("Qué muestra", "El porcentaje de estrés Alto baja de forma continua con la edad: 48,3 % en menores de 18, 29,7 % entre 18 y 25, 28,4 % entre 26 y 35, 25,5 % entre 36 y 50 y 18,0 % en mayores de 50."),
  etiqueta("Cómo se encontró", "En el Explorador, con «Ver por» = Rango de edad. Al añadir el filtro Género, la caída se produce en mujeres (de 50,9 % a 20,2 %) y en hombres (de 36,6 % a 15,2 %)."),
  etiqueta("Comprobación", "Casi todos los menores de 18 (7.269 de 7.291) proceden del DASS-42, así que la comparación correcta es dentro de esa fuente. Con el filtro Bloque = Validación psicológica, la tendencia se mantiene: 48,3 % → 35,5 % → 30,0 % → 26,1 % → 18,0 %. En Student Anxiety GAD-7 va en la misma dirección, aunque más suave (18 % entre 18 y 25, 15 % entre 26 y 35). Los influenciadores clave de la página Factores lo confirman: «Rango de edad es <18» multiplica por 1,51 la probabilidad de estrés Alto. En el árbol de descomposición, la ruta Bloque = Validación psicológica → Rango de edad muestra el mismo gradiente."),
  etiqueta("Qué implica", "Los estudiantes más jóvenes son el grupo prioritario. La etapa preuniversitaria y los primeros cursos concentran el mayor riesgo."),
  etiqueta("Cautela", "Solo el 17 % de los registros informa a la vez género y edad (KPI de cobertura demográfica), y la tendencia se apoya sobre todo en una fuente (el DASS-42, una muestra en línea)."),

  h2("Insight 4. A más nivel educativo, menos estrés Alto y severo"),
  etiqueta("Qué muestra", "El estrés Alto baja con el nivel de estudios: 34,2 % (secundaria o menos), 29,8 % (grado universitario) y 26,4 % (posgrado). En el DASS-42, el estrés severo también baja de nivel en nivel, tanto en mujeres como en hombres."),
  etiqueta("Cómo se encontró", "En el Explorador, con «Ver por» = Nivel educativo; el último nivel del árbol de la figura 2 muestra el mismo descenso. El estrés severo del DASS-42 por estudios y género sale de la tabla dwh_dass_severidad del DWH."),
  etiqueta("Comprobación", "La tendencia se repite dentro de las dos fuentes con más registros educativos: DASS-42 (41 % → 32 % → 28 %) y Student Anxiety GAD-7 (18 % → 15 % → 13 %). No es un efecto de mezcla de fuentes."),
  etiqueta("Qué implica", "Las primeras etapas formativas son las más expuestas; el refuerzo en la transición a la universidad es un punto de intervención claro."),
  etiqueta("Cautela", "Nivel educativo y edad están relacionados (a más edad, más estudios), y con los datos disponibles no se pueden separar sus efectos."),

  h2("Insight 5. El lenguaje delata el estrés, sobre todo fuera de los foros de ansiedad"),
  etiqueta("Qué muestra", "En los 3.549 posts de Reddit de Dreaddit, los posts con estrés usan 2,58 veces más vocabulario de ansiedad (LIWC) que los posts sin estrés (KPI 5). La diferencia es mucho mayor en comunidades que no tratan sobre la ansiedad: r/stress (4,83), r/food_pantry (4,45) y r/assistance (4,27), frente a r/anxiety (1,91) y r/almosthomeless (1,80)."),
  etiqueta("Cómo se encontró", "En la página Señales, el gráfico «El lenguaje delata el estrés» muestra que en r/anxiety incluso los posts sin estrés usan mucho vocabulario de ansiedad (1,27), mientras que en el resto ese valor base está entre 0,15 y 0,58. El ratio de cada foro sale de la tabla dwh_nlp_senales del DWH."),
  etiqueta("Comprobación", "El modelo híbrido TF-IDF + LIWC del Objetivo 2 alcanza un AUC de 0,838 en Dreaddit, el mejor de las fuentes sin alertas (página Señales): la señal del lenguaje es aprovechable. El sentimiento medio, en cambio, es casi neutro (0,042) y separa peor."),
  etiqueta("Qué implica", "El vocabulario de ansiedad sirve como señal temprana de estrés justo donde no se espera, en foros de ayuda material o de relaciones, que es donde una alerta aporta más."),
  etiqueta("Cautela", "Algunos subreddits tienen pocos posts (r/stress 78, r/food_pantry 43), y los usuarios de Reddit no son necesariamente estudiantes."),
  
  h2("Insight 6. El porcentaje global lo marca una sola fuente: se comparan tendencias, no niveles"),
  etiqueta("Qué muestra", "El Mental Health Dataset aporta 261.328 de los 319.318 registros (81,8 %), así que el 33,7 % de estrés Alto global coincide prácticamente con su propio valor (33,8 %). Entre fuentes, el porcentaje de estrés Alto va del 17,5 % (Student Anxiety GAD-7) al 63,6 % (Academic Stress)."),
  etiqueta("Cómo se encontró", "En el Explorador, la tarjeta «% estrés Alto» (33,7 %) se compara con la gráfica con «Ver por» = Fuente; con «Medir» = Registros se ve el peso de cada fuente. Al pasar el ratón por un dataset, su resumen muestra que Student Anxiety GAD-7 tiene un 55,3 % de registros en Bajo y Academic Stress solo un 10,7 %."),
  etiqueta("Comprobación", "La diferencia procede del criterio de cada fuente, que la ficha del dataset (clic derecho → Obtener detalles) muestra dataset a dataset: GAD-7 usa un umbral clínico (≥ 10 puntos), mientras que Academic Stress usa un índice autopercibido (4–5 sobre 5) y Depression Student una respuesta Sí / No. No es que unos estudiantes estén mucho más estresados que otros."),
  etiqueta("Qué implica", "Esto valida el diseño del proyecto: un constructo común para poder cruzar fuentes, pero leyendo cada fuente por separado. Para comparar grupos, el informe permite filtrar por bloque en el Explorador, ver cada fuente por separado y abrir la ficha de cada dataset con Obtener detalles. La página Resumen lo recuerda en «Cómo leer este informe»."),
  etiqueta("Lo confirman los influenciadores clave", "En la página Factores, con «Alto» elegido, los dos factores que más elevan la probabilidad de estrés Alto son «Género es No reportado» (1,70x) y «Bloque es Percepción emocional» (1,68x). No describen a las personas sino a las fuentes: las que no informan el género, o las del bloque de percepción emocional, tienen más estrés Alto según su propio criterio. Es el mismo efecto composición, y por eso los influenciadores se leen siempre junto al desglose por dataset. La página lo advierte en «Cómo leer esta página»."),
  etiqueta("Cautela", "Cualquier cifra global debe acompañarse de su desglose por fuente."),
  ...figura("p4_factores.png", "Página Factores: influenciadores clave del estrés Alto (Género es No reportado 1,70x, Bloque es Percepción emocional 1,68x, Género es Otro 1,66x, Rango de edad es <18 1,51x…), con el % de estrés Alto de referencia y cómo leerlos."),

  h2("Insight 7. La señal predictiva es real pero moderada, y dos fuentes exigen cautela"),
  etiqueta("Qué muestra", "En las seis fuentes sin alertas, el mejor modelo de cada una obtiene un AUC de entre 0,763 (DASS-42) y 0,838 (Dreaddit), con una media de 0,786. Dos fuentes tienen alerta: Depression Student (AUC 0,998) y Academic Stress (140 registros, cuya exactitud no supera al baseline)."),
  etiqueta("Cómo se encontró", "En la página Señales, el gráfico «Los modelos detectan el estrés» muestra a Depression Student muy por encima del resto, la tarjeta «AUC medio (sin alertas)» marca 0,786 y la nota «Lectura y cautelas» explica las dos alertas."),
  etiqueta("Comprobación", "Un AUC de 0,998 en datos de encuesta no es creíble: apunta a que la etiqueta se generó con una fórmula a partir de las propias variables. Por eso el KPI 3 de riesgo crítico (72,69 %), calculado sobre Depression Student, se lee con esa advertencia. Los KPIs son reproducibles: las 3 ejecuciones guardadas dan los mismos valores (al pasar el ratón por un KPI del Resumen aparece su histórico)."),
  etiqueta("Qué implica", "Los modelos sirven para investigación y para priorizar, no para diagnóstico clínico. El análisis está en el notebook 09 (machine learning con Python)."),
  etiqueta("Cautela", "Tres tareas tienen menos de 600 registros, así que sus métricas varían mucho entre particiones."),

  h2("Insight 8. Los datos de origen son de buena calidad, pero la completitud demográfica limita los cruces"),
  etiqueta("Qué muestra", "De las 49 reglas de calidad evaluadas sobre los 12 ficheros antes de la carga, 39 se cumplen (79,6 %), 10 dan aviso y ninguna da error. Los avisos se concentran en validez (5) y completitud (4), y cada uno tiene un tratamiento documentado. De los 17 controles de carga, ETL, migración, seguridad e informe, 14 se superan y 3 quedan como avisos conocidos. El problema no está en la calidad de los valores sino en lo que cada fuente recoge: sobre los 334.318 registros, el género está informado en el 95,6 %, pero la edad solo en el 20,7 % y el nivel educativo en el 15,3 %."),
  etiqueta("Cómo se encontró", "En la página Confianza, las tarjetas resumen el resultado de las reglas, y el gráfico «Reglas por dimensión de calidad» muestra dónde se concentran los avisos. En la tabla «Completitud por dataset», la columna Edad del Mental Health Dataset marca un 0,0 %: esa fuente, que aporta el 78 % de los registros, no informa la edad ni los estudios. El registro de controles está en la tabla dwh_calidad_controles del DWH."),
  etiqueta("Comprobación", "Explica el KPI de cobertura demográfica (17,0 %): para tener género y edad a la vez, un registro tiene que venir de una fuente que recoja los dos. Las reglas dejan además rastro en los datos: la partición de entrenamiento de Dreaddit tiene 2.838 filas de origen y 2.834 en los hechos, justo los 4 textos corruptos que detecta la regla R7 y que la carga excluye. Las cifras de completitud coinciden con las calculadas en SQL sobre Supabase."),
  etiqueta("Qué implica", "Las limitaciones de los cruces demográficos (insights 2 a 4) vienen del diseño de las fuentes, no de errores de calidad. Para ampliar el análisis por edad hay que priorizar fuentes que la recojan, y las reglas y los controles deben volver a ejecutarse cada vez que se añada una fuente."),
  etiqueta("Cautela", "Las reglas comprueban que los datos sean completos, válidos y coherentes, no que sean verdaderos: siguen siendo autorreportados. El aviso con más casos es el de validez del DASS-42: 5.192 respondentes (13,1 %) marcaron palabras inexistentes del control de vocabulario, una señal de respuesta poco atenta que se documenta pero no se excluye."),
  ...figura("p3_confianza.png", "Página Confianza: reglas evaluadas, avisos y errores, reglas por dimensión de calidad y completitud por dataset."),

  h2("Insight 9. Un modelo simple basta: la Regresión Logística iguala a los algoritmos complejos sin sobreajustar"),
  etiqueta("Qué muestra", "En las 8 fuentes modeladas, la Regresión Logística queda a menos de 0,015 de AUC del mejor modelo, y en Student Anxiety GAD-7 y Depression Student es la mejor; en Dreaddit gana un híbrido que también usa Regresión Logística. Además es la que menos sobreajusta en 7 de las 8 fuentes (en la otra empata con XGBoost): su exactitud casi no cambia entre entrenamiento y prueba, mientras que Random Forest y XGBoost memorizan en las fuentes pequeñas, con brechas de hasta 0,56 (XGBoost en Academic Stress, 140 registros) y 0,38 (Random Forest en Student Mental Health Survey y en DASS-42)."),
  etiqueta("Cómo se encontró", "La comparación de los tres algoritmos en las 8 fuentes (AUC y sobreajuste) sale del notebook 09 del Objetivo 2 y de la tabla de resultados de los modelos del DWH; la página Señales la resume en «Lectura y cautelas». En la versión entregada tenía sus propios gráficos, que el rediseño agrupó para no recargar el informe."),
  etiqueta("Comprobación", "Diferencia de AUC entre el mejor modelo y la Regresión Logística: 0,014 en Academic Stress y en Student Mental Health Survey, 0,005 en Mental Health Dataset y en Social Media and Mental Health, 0,003 en Dreaddit (frente al modelo híbrido) y 0,001 en DASS-42. La exactitud engaña con clases desbalanceadas: en Student Anxiety GAD-7, XGBoost logra 0,832 de exactitud frente al 0,827 del baseline que siempre predice la clase mayoritaria, aunque su AUC es 0,756. Por eso el informe compara los modelos por AUC."),
  etiqueta("Qué implica", "En un tema sensible como la salud mental conviene un modelo interpretable: los coeficientes de la Regresión Logística explican qué factores pesan, con el mismo rendimiento y sin memorizar los datos."),
  etiqueta("Cautela", "No se ajustaron hiperparámetros, así que Random Forest y XGBoost podrían mejorar con regularización. El AUC de Depression Student (0,998) sigue siendo sospechoso en todos los algoritmos (insight 7)."),
];

const gobierno = [
  h1("4. Calidad y gobierno del dato"),
  p("La página Confianza del informe hace visible el trabajo de calidad y gobierno del dato del proyecto. La tabla resume cómo se cubre cada área del marco DAMA-DMBOK y dónde está la evidencia:"),
  tabla([2300, 6726], ["Área", "Evidencia"], [
    ["Calidad del dato", "49 reglas antes de la carga (notebook 05), validación después de la carga (notebook 07b) y cifras de control que coinciden en MySQL, Supabase y Power BI. Tablas dwh_calidad_reglas y dwh_calidad_controles; las reglas y la completitud, visibles en la página Confianza"],
    ["Metadatos", "Diccionario y fichas técnicas por dataset, catálogo de KPIs con definición, unidad y fuente de cálculo, y guía del informe"],
    ["Linaje", "dim_dataset y tabla_origen identifican el origen de cada registro; dim_mapeo_estres documenta el criterio con el que cada fuente se lleva al nivel común"],
    ["Datos de referencia", "4 dimensiones conformes (género, edad, nivel educativo y nivel de estrés) con el miembro «No reportado» para los vacíos"],
    ["Seguridad y acceso", "Usuario tfm_lector de solo lectura; la API pública solo lee vistas agregadas; credenciales fuera del repositorio"],
    ["Control de cambios", "Versiones en git con ramas por entrega y rama principal protegida; las correcciones quedan trazadas"],
    ["Aptitud de uso", "Datasets sintéticos marcados y excluidos del modelado; alertas de modelos y cautelas declaradas en el informe"],
  ]),
  p(""),
  p("Quedan como trabajo futuro la asignación formal de roles (responsable y custodio de cada fuente), un glosario de negocio único y la monitorización periódica de las reglas. Los datos de salud mental son una categoría especial según el RGPD (art. 9): el proyecto usa solo fuentes públicas anonimizadas y publica únicamente datos agregados."),
];

const limites = [
  h1("5. Limitaciones generales"),
  vineta("Las fuentes son independientes: no comparten personas, así que no se pueden seguir individuos de una a otra."),
  vineta("Varias poblaciones no son estrictamente estudiantiles (Reddit, encuestas generales de salud mental)."),
  vineta("Solo el 17 % de los registros informa a la vez género y edad, de modo que los cruces demográficos trabajan con una submuestra."),
  vineta("Los datos son autorreportados y cada fuente define «Alto» con su propio criterio."),
  vineta("Los 3 datasets sintéticos (distribuciones uniformes, correlaciones ≈ 0) se excluyen de todas las medidas."),
];

const anexo = [
  h1("Anexo. Cómo reproducir los insights"),
  p([t("El fichero "), b("TFM_Estres_supabase.pbix"), t(" lleva los datos dentro y se abre con Power BI Desktop. Para actualizarlo hace falta el usuario de solo lectura de Supabase (tfm_lector). Las mismas rutas pueden seguirse en la versión web ("), enlace(URL_WEB), t("), donde la ficha del dataset se abre con un clic. Ruta de cada insight:")]),
  tabla([700, 2300, 6026], ["Insight", "Página", "Visual y filtro"], [
    ["1", "Señales", "«Buscar ayuda depende de los antecedentes, no del estrés» y tarjeta «% busca tratamiento»"],
    ["2", "Explorador", "Ver por = Género, Medir = % estrés Alto; filtro Bloque uno a uno"],
    ["3", "Explorador", "Ver por = Rango de edad; filtro Bloque = Validación psicológica y filtro Género"],
    ["4", "Explorador", "Ver por = Nivel educativo; último nivel del árbol de descomposición"],
    ["5", "Señales", "«El lenguaje delata el estrés» (LIWC por foro, con y sin estrés)"],
    ["6", "Explorador · Resumen", "Ver por = Fuente con Medir = % estrés Alto y con Medir = Registros; «Cómo leer este informe»"],
    ["7", "Señales · Resumen", "«Los modelos detectan el estrés», tarjeta «AUC medio (sin alertas)» y tooltip del KPI 3"],
    ["8", "Confianza", "Tarjetas de reglas, «Reglas por dimensión de calidad» y columna Edad de «Completitud por dataset»"],
    ["9", "Señales", "Nota «Lectura y cautelas»; detalle completo en el notebook 09 del Objetivo 2"],
    ["2, 3 y 4", "Explorador", "Árbol de descomposición: Bloque → Género → Rango de edad → Nivel educativo, o «Valor alto»"],
    ["2, 3 y 6", "Factores", "Influenciadores clave con «Alto» elegido: «Género es No reportado», «Bloque es Percepción emocional», «Género es Otro» y «Rango de edad es <18»"],
    ["Todos", "Ficha del dataset", "Clic derecho sobre un dataset → Obtener detalles: criterio de estrés, registros, distribución, demografía y mejor modelo"],
  ]),
  p(""),
  p([t("Las capturas proceden del informe rediseñado (versión Supabase, con tildes y «Sí» en los antecedentes familiares), con la ruta de ejemplo desplegada en el árbol del Explorador. La versión entregada en la Entrega 3 se conserva sin cambios.", { italics: true, size: 19, color: GRIS })]),
];

// ---------------------------------------------------------------- documento
const doc = new Document({
  creator: "Equipo TFM estrés estudiantil", title: "Insights del informe de Power BI",
  description: "Objetivo 3: insights del informe de Power BI (versión 4, informe rediseñado)",
  styles: {
    default: { document: { run: { font: FUENTE, size: 22, color: INK } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: FUENTE, size: 56, bold: true, color: INK }, paragraph: { spacing: { before: 0, after: 160 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 32, bold: true, color: TEAL }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FUENTE, size: 25, bold: true, color: INK }, paragraph: { spacing: { before: 320, after: 120 }, keepNext: true, outlineLevel: 1,
        border: { left: { style: BorderStyle.SINGLE, size: 18, color: CORAL, space: 8 } } } },
    ],
  },
  numbering: { config: [{ reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }] },
  features: { updateFields: true },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      t("Insights del informe de Power BI · versión 4 · ", { size: 16, color: GRIS }), new TextRun({ children: [PageNumber.CURRENT], font: FUENTE, size: 16, color: GRIS })] })] }) },
    children: [...portada, ...indice, ...resumen, ...metodo, ...insights, ...gobierno, ...limites, ...anexo],
  }],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(SALIDA, buf); console.log("ok", SALIDA, buf.length, "bytes,", nFig, "figuras"); });
