// Presentación de la defensa del TFM: una sola fuente de contenido para dos salidas.
//   1. docs/memoria_final/Presentacion_Defensa_TFM.pptx (PowerPoint, con notas del orador)
//   2. recursos/presentacion_deck/project/... (diapositivas de la presentación publicada en claude.ai)
// Se cambia el contenido en DIAPOS y se vuelve a ejecutar: node presentacion_defensa.js
// Las cifras salen de la guía de defensa y de .memoria/cifras.md: si cambian allí, se cambian aquí.
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

// En el repositorio, las figuras se leen desde la raíz (3 niveles por encima de esta carpeta).
const ENTREGA = path.resolve(__dirname, "..", "..", "..");
const DECK = path.join(__dirname, "presentacion_deck");
const SALIDA_PPTX = path.join(__dirname, "..", "Presentacion_Defensa_TFM.pptx");
const URL_WEB = "https://claude.ai/artifact/7DuVNnNh38qLgELbcKAG8b";

// Imágenes: ruta local (para el .pptx), url del asset subido a la presentación de claude.ai y tamaño en píxeles
const IMG = {
  arquitectura: ["docs/memoria_final/recursos/figuras/arquitectura_memoria.png", "28ce052cc17fd539a94d2312cad88c3c", 2400, 1180],
  smmh: ["figuras/eda/b2_2_smmh_corr.png", "962f205c1f74c0da5acc189ba901e0da", 1040, 650],
  estrella: ["figuras/diagramas/corregidos/esquema_estrella_powerbi_ERD.png", "a68ec9760fa61dd8555ee9dd0f44084c", 923, 602],
  auc: ["figuras/modelado/resumen_auc_por_dataset.png", "ac889aa03df9fb068f4d463ed5c3185f", 1080, 576],
  resumen: ["figuras/powerbi/v2/p0_resumen.png", "ea31eec0b9cec9113fa0e77fa4c5969b", 1544, 868],
  explorador: ["figuras/powerbi/v2/p1_explorador.png", "b0333ea1d35ec931a2ce526fb3a808fc", 1544, 868],
  senales: ["figuras/powerbi/v2/p2_senales.png", "ff1120f052f933561c10e6753e1082c6", 1544, 868],
  factores: ["figuras/powerbi/v2/p4_factores.png", "120f52578e6d0ca074a70727eaa29158", 1544, 868],
  inesdi: ["powerbi/imagenes/logo_inesdi_blanco.png", "f111f874aac44581716df1f9dbca2c6d", 216, 36],
  unie: ["powerbi/imagenes/logo_unie_blanco.png", "1fb816589bea5805d2bb930866792a9a", 640, 351],
};
const local = (k) => path.join(ENTREGA, IMG[k][0]);
const blob = (k) => "/_blob/" + IMG[k][1];

// Colores (los de la guía de defensa) y tipografías
const C = { oscuro: "0F2A44", claro: "F5F7FA", blanco: "FCFCFB", azul: "1F5C99", teal: "2E7D7A", coral: "B5523B", tinta: "1C2733", suave: "4A5868", linea: "D5DCE4", azulClaro: "BFD3EA" };
const PARTES = {
  1: { quien: "Andrés", apoyo: "Raúl", titulo: "El problema, los objetivos y los datos", min: 5 },
  2: { quien: "Roberto", apoyo: "Raúl y Nicolas", titulo: "Análisis exploratorio y calidad del dato", min: 4 },
  3: { quien: "Obed", apoyo: "Roberto", titulo: "Modelo de datos, ETL y KPIs", min: 5 },
  4: { quien: "Raúl", apoyo: "Nicolas", titulo: "Modelado predictivo y NLP", min: 5 },
  5: { quien: "Nicolas", apoyo: "Andrés y Obed", titulo: "Power BI, nube, web e insights", min: 6 },
};

// ------------------------------------------------------------------ contenido
// tipos: portada, agenda, parte, enunciado, cifras, tarjetas, tabla, imagen, cierre
const DIAPOS = [
  { id: "portada", tipo: "portada",
    notas: "Andrés (apertura, 1 minuto en total con la agenda). Presentar al Grupo LUHN, el título del TFM y a los cinco integrantes. Recordar que la exposición dura 25 minutos y que cada integrante presenta una parte." },
  { id: "agenda", tipo: "agenda", titulo: "Cinco partes, un recorrido: de los datos públicos al informe en la nube",
    notas: "Andrés. Recorrido de la exposición: problema y datos → exploración y calidad → modelo de datos y KPIs → modelos de IA → Power BI e insights. Cada parte termina con la frase de transición a la siguiente." },

  // ---------------- Parte 1
  { id: "p1", tipo: "parte", parte: 1, notas: "Andrés. Parte 1: 4 minutos." },
  { id: "problema", tipo: "enunciado", parte: 1, titulo: "El problema",
    texto: "El estrés estudiantil depende a la vez de la presión académica, del entorno social, de los hábitos digitales y del estado emocional.",
    sub: "Cada fuente pública mide solo una parte, con su propia escala y su propia población. Una sola fuente da una visión parcial.",
    notas: "Andrés. Motivación de la propuesta: comprender qué factores influyen en el estrés y demostrar que combinar varias fuentes da una visión más completa para decidir, por ejemplo, en los servicios de bienestar de una universidad." },
  { id: "objetivos", tipo: "tarjetas", parte: 1, titulo: "Tres objetivos, uno por entrega",
    tarjetas: [["1 · Análisis exploratorio", "EDA por bloque, calidad de cada fuente y patrones entre variables académicas, conductuales y el estrés."],
      ["2 · Modelos de IA y NLP", "Clasificación sobre datos estructurados y procesamiento del lenguaje sobre texto, con un análisis por dataset."],
      ["3 · Business Intelligence", "Informe de Power BI que compara los indicadores de cada bloque de forma interactiva."]],
    notas: "Andrés. Los tres objetivos de la propuesta. Cada uno corresponde a una entrega: Objetivo 1 en la Entrega 1, Objetivo 2 en la Entrega 2 (con el ETL y los KPIs) y Objetivo 3 en la Entrega 3." },
  { id: "bloques", tipo: "tarjetas", parte: 1, titulo: "11 datasets públicos en 4 bloques: el mismo fenómeno desde cuatro ángulos",
    tarjetas: [["Factores internos", "Academic Stress · Student Anxiety (GAD-7) · Mental Health Survey · Student Habits*"],
      ["Hábitos digitales", "Social Media and Mental Health · Social Media / Sleep* · Mental Health Lifestyle*"],
      ["Percepción emocional", "Dreaddit, textos de Reddit (entrenamiento y prueba) · Depression Student"],
      ["Validación psicológica", "DASS-42 (escalas clínicas) · Mental Health Dataset"]],
    pie: "* Sintéticos: se detectaron en el análisis exploratorio y se excluyen del análisis y del modelado.",
    notas: "Andrés. La propuesta partía de tres datasets; al formular el Objetivo 1 se amplió a cuatro bloques. Tres ideas: diversidad de naturaleza (encuestas, escalas clínicas, texto libre), de tamaño (de 87 a 261.328 registros) y relación directa con el malestar en jóvenes. Son 12 ficheros porque Dreaddit viene en entrenamiento y prueba." },
  { id: "sinteticos", tipo: "cifras", parte: 1, titulo: "No todos los datos son fiables: detectamos 3 datasets sintéticos",
    cifras: [["334.318", "registros cargados de 12 ficheros"], ["15.000", "de 3 datasets sintéticos, excluidos"], ["319.318", "registros de 9 fuentes reales: la base del análisis"]],
    texto: "Pistas: distribuciones uniformes perfectas, clases exactamente equilibradas y correlaciones nulas donde la evidencia clínica espera relación. La política queda en el modelo: uso_modelado = «excluido».",
    notas: "Andrés. Detectar los sintéticos es comprobar la fiabilidad de una fuente antes de basar una decisión en ella. Se cargan en la base (caso de estudio de calidad) pero no cuentan en el análisis ni en los modelos. La tutora advirtió que entrenar con sintéticos «resta validez científica»." },
  { id: "enfoque", tipo: "tarjetas", parte: 1, titulo: "Sin identificador común, no se fusiona: se compara con un constructo común",
    tarjetas: [["Análisis en paralelo", "Cada dataset se analiza y se modela por separado, con su propia variable objetivo."],
      ["Constructo común", "Todas las variables se llevan a Bajo / Moderado / Alto con un criterio explícito por fuente (GAD-7 ≥ 10 es Alto)."],
      ["Dimensiones conformes", "Género, rango de edad y nivel educativo compartidos, con «No reportado» cuando la fuente no lo recoge."]],
    notas: "Andrés. No hay forma de saber que el autor de un post es el mismo que respondió una encuesta: unir registros sería inventar relaciones. Ese diseño convierte once análisis sueltos en uno multidimensional. Transición: «Con los datos elegidos, el primer paso fue entender cada fuente y medir su calidad»." },

  // ---------------- Parte 2
  { id: "p2", tipo: "parte", parte: 2, notas: "Roberto. Parte 2: 4 minutos." },
  { id: "plantilla", tipo: "cifras", parte: 2, titulo: "Una plantilla común de 5 pasos y 49 reglas de calidad ejecutables",
    cifras: [["49", "reglas de calidad en Python"], ["39", "superadas"], ["10", "avisos con tratamiento"], ["0", "errores"]],
    texto: "Carga e inventario → calidad → univariante → bivariante → síntesis, en las 12 fuentes. Las reglas encontraron lo que el EDA no vio: 4 textos «#NAME?» en Dreaddit y columnas en distinto orden.",
    notas: "Roberto. Estandarizar el proceso hace comparables los resultados. Las 49 reglas son un plan de control: criterio de aceptación, inspección automática, estado OK / aviso / error y acción correctiva. Los 10 avisos son no conformidades menores con tratamiento definido. Diccionario de datos de 13 hojas." },
  { id: "patrones", tipo: "tabla", parte: 2, titulo: "Cuatro patrones que se repiten en varias fuentes",
    cab: ["Patrón", "Evidencia"],
    filas: [["La presión académica es uno de los ejes del estrés", "Más del 60 % en niveles altos; +57 % de presión con depresión (fuente con alerta)"],
      ["El aislamiento y el uso ansioso de redes se asocian con más malestar", "Aislamiento r = 0,71; preocupación r = 0,59"],
      ["El lenguaje refleja el estrés", "2,5 veces más vocabulario de ansiedad en posts con estrés (2,58 en el KPI 5)"],
      ["Más estrés no lleva a pedir más ayuda", "Tratamiento 48-51 % en todo nivel; 72 % frente a 35 % según antecedentes"]],
    notas: "Roberto. La historia que cuentan: la presión académica se asocia con el malestar, que se expresa en el lenguaje, va unido al aislamiento y al uso problemático de redes, y rara vez termina en una petición de ayuda. Son asociaciones, no causas: lo robusto es que se repiten en varias fuentes. El 2,5 sale de los 2.838 textos de entrenamiento (LIWC 1,28 frente a 0,51); con entrenamiento y prueba es 1,31 frente a 0,51, el 2,58 del KPI 5." },
  { id: "smmh", tipo: "imagen", parte: 2, titulo: "En redes importa cómo se usan, no cuánto tiempo", img: "smmh",
    puntos: ["Preocupación: r = 0,59", "Dificultad de concentración: r = 0,51", "Comparación social: r = 0,42", "El tiempo diario no está entre los factores principales"],
    notas: "Roberto. Figura de Social Media and Mental Health (481 respuestas): correlación de cada comportamiento con «sentirse deprimido/a». Manda el patrón de uso ansioso. Transición: «Entender cada fuente por separado no basta: había que analizarlas juntas, y para eso diseñamos el modelo de datos»." },

  // ---------------- Parte 3
  { id: "p3", tipo: "parte", parte: 3, notas: "Obed. Parte 3: 5 minutos." },
  { id: "retro", tipo: "tabla", parte: 3, titulo: "La retroalimentación de la tutora transformó un modelo de silos",
    cab: ["Lo que señaló la tutora", "Cómo se resolvió en el modelo v2"],
    filas: [["Claves registro_id poco legibles", "Claves que nombran su entidad: id_respondente_dass…"],
      ["Hechos en «silos insalvables»", "4 dimensiones conformes compartidas por las tablas de hechos"],
      ["Sin medida común en la capa global", "dim_nivel_estres y dim_mapeo_estres con el criterio de cada fuente"],
      ["Los sintéticos restan validez", "Columna uso_modelado: incluido / excluido, auditable"]],
    pie: "De 15 tablas (v1) a 20: 8 dimensiones y 12 tablas de hechos, con una capa en estrella de 6 vistas para Power BI.",
    notas: "Obed. Las dimensiones conformes son datos maestros: igual que unos centros de coste comunes permiten consolidar varias unidades de negocio, un género, una edad y unos estudios comunes consolidan las 12 fuentes. Nota de la Entrega 1: 7,5." },
  { id: "filtro", tipo: "imagen", parte: 3, titulo: "El filtro que parecía imposible, en una sola consulta", img: "estrella",
    grande: ["7.446", "mujeres de 18 a 25 años con estrés Alto, en 7 fuentes de los 4 bloques"],
    puntos: ["6.799 de ellas del DASS-42", "Dreaddit es anónimo y Mental Health Dataset no registra la edad"],
    notas: "Obed. La tutora dijo que sin dimensiones comunes sería imposible aplicar en Power BI un filtro global de mujeres de 18 a 25 años. Con la capa en estrella, una consulta lo resuelve. Las fuentes que faltan lo hacen por una razón documentada." },
  { id: "kpis", tipo: "cifras", parte: 3, titulo: "ETL reproducible y 6 KPIs con histórico", cols: 3,
    cifras: [["33,68 %", "estrés Alto global"], ["2,89", "brecha de género en ansiedad (DASS)"], ["72,69 %", "riesgo crítico (ilustrativo)"],
      ["49,41 %", "búsqueda de tratamiento"], ["2,58", "poder discriminante LIWC"], ["17,01 %", "cobertura demográfica"]],
    texto: "ETL en Python (T1-T5) hacia un datawarehouse en estrella: 14 relaciones con 0 huérfanos. Cada ejecución añade una fila por KPI y nunca sobrescribe.",
    notas: "Obed. Los KPIs con histórico son como un cierre mensual: cada cálculo queda fechado; comparar MySQL con Supabase es una conciliación. El KPI 3 sale solo de Depression Student y se presenta como ilustrativo. Nota de la Entrega 2: 9,7. Transición: «Con los datos integrados, la pregunta era si se puede anticipar el estrés»." },

  // ---------------- Parte 4
  { id: "p4", tipo: "parte", parte: 4, notas: "Raúl. Parte 4: 5 minutos." },
  { id: "metodo", tipo: "tarjetas", parte: 4, titulo: "Modelar con rigor: 8 tareas sobre las 9 fuentes reales",
    tarjetas: [["Métrica: AUC", "El Accuracy engaña: en Anxiety el baseline acierta el 83 % sin detectar un caso."],
      ["Siempre frente a un baseline", "Baseline, Regresión Logística, Random Forest y XGBoost: del más simple al más complejo."],
      ["Sin fugas de datos", "Fuera las variables que construyen el objetivo, como los ítems del GAD-7 o del DASS."],
      ["Validación según tamaño", "Menos de 1.000 filas: validación cruzada 5×3. Más: hold-out 80/20."]],
    notas: "Raúl. El AUC es la métrica de las pruebas diagnósticas: la capacidad de distinguir casos con y sin la condición. Por ética no se usan religión, orientación sexual ni raza como predictores. Cada pipeline se guarda en .pkl y los resultados vuelven al datawarehouse." },
  { id: "resultados", tipo: "imagen", parte: 4, titulo: "Señal real pero moderada, y un modelo simple basta", img: "auc",
    grande: ["0,73-0,84", "AUC del mejor modelo en las 7 fuentes con señal real · media 0,786 sin las 2 alertas"],
    puntos: ["La Regresión Logística queda a menos de 0,015 del mejor", "Es la que menos sobreajusta en 7 de 8 tareas"],
    notas: "Raúl. Ningún algoritmo domina: XGBoost gana 3 tareas, la Regresión Logística 3 y Random Forest 2, muchas veces dentro del ruido. Se puede anticipar el estrés mejor que el azar, no predecirlo con precisión individual. La media 0,786 excluye las dos fuentes con alerta." },
  { id: "nlp", tipo: "cifras", parte: 4, titulo: "El lenguaje delata el estrés",
    cifras: [["0,838", "AUC del modelo híbrido TF-IDF + LIWC"], ["0,82", "AUC solo con el texto, desplegable"], ["78 %", "de los textos con estrés detectados"]],
    texto: "Las palabras que más empujan hacia «estrés»: me, my, feel, because, just, am. Lenguaje centrado en uno mismo, un marcador clásico de rumiación.",
    notas: "Raúl. Dreaddit: 2.834 textos de entrenamiento y 715 de prueba. El NLP es análisis de señales aplicado al texto. LIWC tiene licencia, por eso se guardó también un modelo solo con texto. No se quitaron las palabras vacías porque los pronombres son señal." },
  { id: "alerta", tipo: "enunciado", parte: 4, titulo: "Un resultado demasiado perfecto es una alerta", acento: "coral",
    texto: "Depression Student: AUC 0,998. Ninguna variable pasa de 0,77 por sí sola, pero una combinación lineal reproduce la etiqueta casi sin error.",
    sub: "Decisión del grupo: se mantiene con alerta y no se usa como evidencia. El AUC medio y el rango se calculan sin él, y el KPI 3 es ilustrativo. Excluirlo sería un único cambio en la base de datos.",
    notas: "Raúl. Es el patrón típico de una etiqueta generada por una fórmula, pero es un indicio, no una prueba: no tiene las señales de los sintéticos. Son modelos de investigación, no de diagnóstico. Transición: «Todo esto solo es útil si alguien puede explorarlo: la última fase fue el informe de Power BI»." },

  // ---------------- Parte 5
  { id: "p5", tipo: "parte", parte: 5, notas: "Nicolas. Parte 5: 5 minutos más 1 de cierre." },
  { id: "arquitectura", tipo: "imagen", parte: 5, titulo: "Un informe, tres accesos y las mismas cifras", img: "arquitectura", ancha: true,
    pie: "MySQL local (fuente de verdad) → Power BI local · Supabase (19 tablas y 8 vistas) → Power BI en la nube, API y servicio web. Validación: 7 de 7 cifras y 20 de 20 objetos iguales (19 tablas + vw_fuentes).",
    notas: "Nicolas. El conector de Power BI no admite el MySQL de XAMPP sin cifrado: el local lee 18 CSV exportados. La nube usa el usuario de solo lectura tfm_lector y credenciales fuera del repositorio (mínimo privilegio). Una tarea de GitHub Actions consulta Supabase cada día para que no se pause." },
  { id: "rediseno", tipo: "imagen", parte: 5, titulo: "Rediseño tras la Entrega 3: de 11 pestañas a 5 páginas sin scroll", img: "resumen",
    puntos: ["Una página por pregunta: Resumen, Explorador, Señales, Factores y Confianza", "El detalle sale a demanda: ficha del dataset y tooltips", "Títulos que dicen el hallazgo", "Las cifras no cambiaron: solo cómo se presentan"],
    notas: "Nicolas. Nota de la Entrega 3: 7,5. La tutora pidió quitar el scroll, menos datos y menos pestañas, o algo versátil para explorar. El modelo semántico: 20 tablas, 18 relaciones y 56 medidas DAX; todas excluyen los sintéticos." },
  { id: "demo", tipo: "imagen", parte: 5, titulo: "Demostración: el Explorador responde a «¿quién tiene más estrés?»", img: "explorador",
    puntos: ["«Ver por» y «Medir» cambian la gráfica sin cambiar de página", "Filtro Femenino + 18-25 en vivo", "Árbol de descomposición sin «No reportado»", "Plan B: el servicio web o el PDF"],
    notas: "Nicolas. Demostración en vivo del .pbix (TFM_Estres_supabase.pbix): Resumen (pasar el ratón por un KPI) → botón Explorar → Ver por «Rango de edad» y filtro Femenino → clic derecho en un dataset → Obtener detalles. Si falla, abrir el servicio web: " + URL_WEB },
  { id: "factores", tipo: "imagen", parte: 5, titulo: "Factores: qué eleva la probabilidad de estrés Alto", img: "factores",
    puntos: ["«Género es Otro»: 1,66x", "«Rango de edad es <18»: 1,51x", "Segmentos principales: 44,5 % y 41,2 % frente al 33,7 %", "Los dos primeros factores describen fuentes, no personas"],
    notas: "Nicolas. Influenciadores clave, un visual de inteligencia artificial de Power BI. «Género es No reportado» (1,70x) y «Bloque es Percepción emocional» (1,68x) son efecto composición (insight 6): se dice antes de que lo pregunte el tribunal." },
  { id: "insights", tipo: "tarjetas", parte: 5, titulo: "9 insights, todos contrastados dentro de cada fuente", cols: 3, compacta: true,
    tarjetas: [["1 · Ayuda y antecedentes", "≈ 72 % frente a ≈ 35 %, igual en los tres niveles"],
      ["2 · Brecha de género", "39,1 % frente a 32,0 %; 5 de 6 fuentes"],
      ["3 · Edad", "48,3 % (<18) → 18,0 % (>50)"],
      ["4 · Nivel educativo", "34,2 % → 29,8 % → 26,4 %"],
      ["5 · Lenguaje", "Ratio LIWC 2,58; 4,83 en r/stress"],
      ["6 · Composición", "Una fuente = 81,8 % de los registros"],
      ["7 · Señal moderada", "AUC medio 0,786; 2 con alerta"],
      ["8 · Calidad", "39 de 49 reglas, 0 errores; edad en el 20,7 %"],
      ["9 · Modelo simple", "A menos de 0,015 de AUC del mejor"]],
    notas: "Nicolas. Método común: detectar el patrón en un gráfico, aislarlo con filtros y el árbol, descartar el efecto composición comprobándolo dentro de cada fuente, y contrastarlo con el datawarehouse, los KPIs y el SQL. El 33,7 % global no es una prevalencia: se comparan tendencias, no niveles." },
  { id: "conclusiones", tipo: "tarjetas", parte: 5, titulo: "Conclusiones", cols: 3,
    tarjetas: [["Presión y aislamiento", "Se asocian con más estrés; en redes importa el patrón de uso, no el tiempo."],
      ["El lenguaje lo delata", "Se detecta en el texto con un AUC de 0,84."],
      ["La ayuda no sigue al estrés", "Lo que la mueve son los antecedentes familiares."],
      ["Colectivos prioritarios", "Mujeres, menores de 18 y personas con menos estudios."],
      ["Señal moderada", "Real pero moderada, y un modelo simple basta."],
      ["Integración posible", "Fuentes sin identificador común, de la base local a la nube y la web con las mismas cifras."]],
    notas: "Nicolas (cierre, 1 minuto). Recomendación práctica: priorizar a los colectivos con más estrés, trabajar el aislamiento y el uso ansioso de redes, y acercar la ayuda a quien no tiene antecedentes familiares, que es quien menos la pide." },
  { id: "limites", tipo: "tarjetas", parte: 5, titulo: "Limitaciones y trabajo futuro", cols: 2,
    tarjetas: [["Limitaciones", "Datos autorreportados y transversales: asociaciones, no causas. Poblaciones no siempre estudiantiles. Solo el 17 % tiene género y edad a la vez. Modelos de investigación, no de diagnóstico."],
      ["Trabajo futuro", "Datos longitudinales con un identificador común, como una encuesta propia. Cargar los ítems del DASS-42. Deep learning para el texto y ajuste de umbrales. Monitorización automática de las reglas."]],
    notas: "Nicolas. Reconocer las limitaciones antes de que las señale el tribunal: están documentadas, y eso es una fortaleza. Dar paso a las preguntas." },
  { id: "gracias", tipo: "cierre", titulo: "Gracias. ¿Preguntas?",
    notas: "Todo el grupo. 15 minutos de preguntas del tribunal. Cada integrante responde primero sobre su parte; las preguntas transversales están en la guía de defensa." },
];

// ------------------------------------------------------------------ utilidades
// Notas del orador; en la entrada de cada parte, también quién apoya en las preguntas del tribunal
const notasDe = (d) => (d.notas || "") + (d.tipo === "parte" ? ` Si el tribunal pregunta sobre esta parte, apoya ${PARTES[d.parte].apoyo}.` : "");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cabecera = (d) => d.parte ? `Parte ${d.parte} · ${PARTES[d.parte].quien}` : "";
const INTEGRANTES = ["Andrés Francisco García Grajales", "Roberto Mario Brochero López", "Obed Isaí Alvarado Núñez", "Raúl Cervantes Iglesias", "Santiago Nicolas Viuche Pinilla"];
const INTEGRANTES_2 = [INTEGRANTES.slice(0, 3).join(" · "), INTEGRANTES.slice(3).join(" · ")];
const TITULO_TFM = "Análisis multidimensional del estrés estudiantil";
const SUBTITULO_TFM = "Business Analytics e Inteligencia Artificial con datos académicos, conductuales y textuales";

// ------------------------------------------------------------------ salida 1: diapositivas HTML
function html(d, n) {
  const pie = (extra = "") => `<div class="pie"><p>Grupo LUHN · Defensa del TFM${extra}</p><p>${n}</p></div>`;
  const ceja = d.parte ? `<p class="ceja">${esc(cabecera(d))}</p>` : "";
  const notas = `<aside>${esc(notasDe(d))}</aside>`;
  const cuerpo = (() => {
    switch (d.tipo) {
      case "portada":
        return `<section id="${d.id}" class="oscura portada">
<div class="logos"><img src="${blob("inesdi")}" alt="INESDI" style="width:324px;height:54px"><img src="${blob("unie")}" alt="UNIE" style="width:164px;height:90px"></div>
<div class="titulo"><p class="ceja clara">Trabajo Final de Máster · Grupo LUHN</p><h1>${esc(TITULO_TFM)}</h1><p class="sub">${esc(SUBTITULO_TFM)}</p></div>
<p class="integrantes">${esc(INTEGRANTES_2[0])}<br>${esc(INTEGRANTES_2[1])}</p>
<p class="programa">Máster en Business Analytics e Inteligencia Artificial · INESDI Business Techschool y UNIE</p>
${notas}</section>`;
      case "agenda":
        return `<section id="${d.id}" class="clara"><h2>${esc(d.titulo)}</h2>
<div class="agenda">${Object.entries(PARTES).map(([k, p]) => `<div class="fila"><p class="num">${k}</p><p class="tema">${esc(p.titulo)}</p><p class="quien">${esc(p.quien)}</p><p class="min">${p.min} min</p></div>`).join("")}</div>
${pie()}${notas}</section>`;
      case "parte": {
        const p = PARTES[d.parte];
        return `<section id="${d.id}" class="oscura separador"><p class="ceja clara">Parte ${d.parte} de 5 · ${p.min} minutos</p><h1>${esc(p.titulo)}</h1><p class="sub">Presenta ${esc(p.quien)} · Apoyo en las preguntas: ${esc(p.apoyo)}</p>${notas}</section>`;
      }
      case "enunciado":
        return `<section id="${d.id}" class="clara">${ceja}<h2>${esc(d.titulo)}</h2>
<p class="frase${d.acento === "coral" ? " coral" : ""}">${esc(d.texto)}</p><p class="cuerpo">${esc(d.sub)}</p>
${pie()}${notas}</section>`;
      case "cifras":
        return `<section id="${d.id}" class="clara">${ceja}<h2>${esc(d.titulo)}</h2>
<div class="cifras c${d.cols || d.cifras.length}">${d.cifras.map(([v, e]) => `<div class="cifra"><p class="v">${esc(v)}</p><p class="e">${esc(e)}</p></div>`).join("")}</div>
${d.texto ? `<p class="cuerpo">${esc(d.texto)}</p>` : ""}
${pie()}${notas}</section>`;
      case "tarjetas":
        return `<section id="${d.id}" class="clara">${ceja}<h2>${esc(d.titulo)}</h2>
<div class="tarjetas c${d.cols || d.tarjetas.length}${d.compacta ? " compacta" : ""}">${d.tarjetas.map(([t, x]) => `<div class="tarjeta"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join("")}</div>
${d.pie ? `<p class="nota">${esc(d.pie)}</p>` : ""}
${pie()}${notas}</section>`;
      case "tabla":
        return `<section id="${d.id}" class="clara">${ceja}<h2>${esc(d.titulo)}</h2>
<table><tr>${d.cab.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${d.filas.map((f) => `<tr>${f.map((c, i) => `<td${i === 0 ? ' class="primera"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>
${d.pie ? `<p class="nota">${esc(d.pie)}</p>` : ""}
${pie()}${notas}</section>`;
      case "imagen": {
        const [, , w, h] = IMG[d.img];
        if (d.ancha) {
          const H = 560, W = Math.min(1664, Math.round(H * w / h));
          return `<section id="${d.id}" class="clara">${ceja}<h2>${esc(d.titulo)}</h2>
<div class="marco ancho"><img src="${blob(d.img)}" alt="${esc(d.titulo)}" style="width:${W}px;height:${Math.round(W * h / w)}px"></div>
${d.pie ? `<p class="nota">${esc(d.pie)}</p>` : ""}
${pie()}${notas}</section>`;
        }
        const W = 1000, H = Math.min(560, Math.round(W * h / w));
        const lado = (d.grande ? `<div class="cifra"><p class="v">${esc(d.grande[0])}</p><p class="e">${esc(d.grande[1])}</p></div>` : "")
          + (d.puntos || []).map((x) => `<p class="punto">${esc(x)}</p>`).join("");
        return `<section id="${d.id}" class="clara">${ceja}<h2>${esc(d.titulo)}</h2>
<div class="partido"><div class="marco"><img src="${blob(d.img)}" alt="${esc(d.titulo)}" style="width:${W}px;height:${H}px"></div><div class="lado">${lado}</div></div>
${pie()}${notas}</section>`;
      }
      case "cierre":
        return `<section id="${d.id}" class="oscura separador"><p class="ceja clara">Grupo LUHN</p><h1>${esc(d.titulo)}</h1>
<p class="sub">${esc(INTEGRANTES_2[0])}<br>${esc(INTEGRANTES_2[1])}</p><p class="programa">Informe en la web: ${esc(URL_WEB)}</p>${notas}</section>`;
    }
  })();
  return cuerpo + "\n";
}

const CSS = `:root{--oscuro:#${C.oscuro};--claro:#${C.claro};--blanco:#${C.blanco};--azul:#${C.azul};--teal:#${C.teal};--coral:#${C.coral};--tinta:#${C.tinta};--suave:#${C.suave};--linea:#${C.linea};--azul-claro:#${C.azulClaro}}
section{padding:128px 128px 160px;font-family:'Inter',Arial,sans-serif;color:var(--tinta);display:flex;flex-direction:column;gap:40px}
section.clara{background:var(--claro)}
section.oscura{background:var(--oscuro);color:var(--blanco)}
h1{font-family:'Space Grotesk',Arial,sans-serif;font-size:96px;line-height:1.05;font-weight:700;margin:0;color:var(--blanco)}
h2{font-family:'Space Grotesk',Arial,sans-serif;font-size:60px;line-height:1.1;font-weight:700;margin:0;color:var(--oscuro)}
h3{font-family:'Space Grotesk',Arial,sans-serif;font-size:32px;line-height:1.2;font-weight:700;margin:0;color:var(--azul)}
p{margin:0}
.ceja{font-size:24px;font-weight:600;color:var(--azul);margin-bottom:-16px}
.ceja.clara{color:var(--azul-claro)}
.sub{font-size:32px;line-height:1.35;color:var(--azul-claro)}
.pie{position:absolute;left:128px;bottom:64px;width:1664px;display:flex;justify-content:space-between}
.pie p{font-size:24px;color:var(--suave)}
.portada{justify-content:space-between}
.portada .logos{display:flex;align-items:center;gap:48px}
.portada .titulo{display:flex;flex-direction:column;gap:32px}
.portada h1{font-size:88px}
.integrantes{font-size:26px;color:var(--blanco)}
.programa{font-size:24px;color:var(--azul-claro)}
.separador{justify-content:center;gap:40px}
.separador h1{font-size:112px}
.agenda{display:flex;flex-direction:column}
.agenda .fila{display:flex;align-items:center;gap:40px;padding:26px 0;border-top:2px solid var(--linea)}
.agenda .num{font-family:'Space Grotesk',Arial,sans-serif;font-size:60px;font-weight:700;color:var(--azul);width:80px}
.agenda .tema{font-size:32px;flex:1;color:var(--tinta)}
.agenda .quien{font-size:32px;font-weight:600;width:240px;color:var(--oscuro)}
.agenda .min{font-size:26px;width:140px;text-align:right;color:var(--suave)}
.frase{font-family:'Space Grotesk',Arial,sans-serif;font-size:60px;line-height:1.15;font-weight:500;color:var(--azul);max-width:1560px}
.frase.coral{color:var(--coral)}
.cuerpo{font-size:32px;line-height:1.4;color:var(--suave);max-width:1500px}
.nota{font-size:26px;line-height:1.4;color:var(--suave)}
.cifras{display:grid;gap:32px}
.cifras.c2{grid-template-columns:repeat(2,minmax(0,1fr))}
.cifras.c3{grid-template-columns:repeat(3,minmax(0,1fr))}
.cifras.c4{grid-template-columns:repeat(4,minmax(0,1fr))}
.cifra{display:flex;flex-direction:column;gap:8px;border-top:4px solid var(--azul);padding-top:20px}
.cifra .v{font-family:'Space Grotesk',Arial,sans-serif;font-size:96px;line-height:1.05;font-weight:700;color:var(--oscuro)}
.cifra .e{font-size:26px;line-height:1.35;color:var(--suave)}
.cifras.c3 .cifra .v{font-size:88px}
.tarjetas{display:grid;gap:32px}
.tarjetas.c2{grid-template-columns:repeat(2,minmax(0,1fr))}
.tarjetas.c3{grid-template-columns:repeat(3,minmax(0,1fr))}
.tarjetas.c4{grid-template-columns:repeat(4,minmax(0,1fr))}
.tarjeta{background:var(--blanco);border:2px solid var(--linea);border-radius:16px;padding:36px;display:flex;flex-direction:column;gap:16px}
.tarjeta p{font-size:26px;line-height:1.4;color:var(--tinta)}
.tarjetas.compacta{gap:24px}
.tarjetas.compacta .tarjeta{padding:24px 28px;gap:8px}
.tarjetas.compacta h3{font-size:26px}
.tarjetas.compacta .tarjeta p{font-size:24px;line-height:1.3}
table{border-collapse:collapse;width:1664px}
th{font-size:24px;font-weight:600;text-align:left;color:var(--suave);padding:0 24px 16px 0;border-bottom:3px solid var(--oscuro)}
td{font-size:28px;line-height:1.35;padding:22px 24px 22px 0;border-bottom:2px solid var(--linea);vertical-align:top}
td.primera{font-weight:600;color:var(--oscuro);width:760px}
.partido{display:flex;gap:56px;align-items:flex-start}
.marco{background:var(--blanco);border:2px solid var(--linea);border-radius:12px;padding:12px;display:flex;justify-content:center}
.marco.ancho{align-self:center}
.marco img{object-fit:contain}
.lado{display:flex;flex-direction:column;gap:24px;flex:1}
.lado .cifra .v{font-size:88px}
.punto{font-size:28px;line-height:1.35;padding-left:24px;border-left:4px solid var(--teal)}
`;

function escribirDeck() {
  fs.mkdirSync(path.join(DECK, "project", "slides"), { recursive: true });
  const indice = path.join(DECK, "project", "deck.json");
  const previo = fs.existsSync(indice) ? JSON.parse(fs.readFileSync(indice, "utf8")) : null;
  const deck = {
    v: 5,
    createdOnFiles: previo ? previo.createdOnFiles : { v: 1, at: "2026-12-06T00:40:00Z" },
    lists: "css", format: { v: 1, shared: ["project/deck.css"] },
    title: "Defensa del TFM: estrés estudiantil", cover: "portada",
    order: DIAPOS.map((d) => d.id),
    sections: {
      s0: { description: "Portada y recorrido de la exposición", start: "portada" },
      ...Object.fromEntries(Object.entries(PARTES).map(([k, p]) => ["s" + k, { description: `Parte ${k}: ${p.titulo} (${p.quien})`, start: "p" + k }])),
      s6: { description: "Preguntas del tribunal", start: "gracias" },
    },
    faces: {
      "space-grotesk": { family: "Space Grotesk", href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&display=swap" },
      inter: { family: "Inter", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap" },
    },
    designSystems: [],
  };
  fs.writeFileSync(indice, JSON.stringify(deck, null, 1));
  fs.writeFileSync(path.join(DECK, "project", "deck.css"), CSS);
  DIAPOS.forEach((d, i) => fs.writeFileSync(path.join(DECK, "project", "slides", d.id + ".html"), html(d, i + 1)));
}

// ------------------------------------------------------------------ salida 2: PowerPoint
// Lienzo de 13,333 × 7,5 pulgadas (16:9): 1 px del HTML (1920 de ancho) = 1/144 pulgadas
const px = (v) => v / 144;
const F_TIT = "Segoe UI Semibold", F_TXT = "Segoe UI";
// líneas aproximadas de un texto: pt → px del lienzo (×2) y 0,52 de ancho medio por carácter
const lineas = (t, anchoPx, pt) => Math.max(1, Math.ceil(String(t).length * pt * 2 * 0.52 / anchoPx));
function escribirPptx() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = "Defensa del TFM: " + TITULO_TFM;
  pres.author = "Grupo LUHN";
  const X = px(128), W = px(1664);
  const piePpt = (s, n) => {
    s.addText("Grupo LUHN · Defensa del TFM", { x: X, y: px(1000), w: px(1200), h: px(36), fontFace: F_TXT, fontSize: 12, color: C.suave, margin: 0 });
    s.addText(String(n), { x: X + W - px(200), y: px(1000), w: px(200), h: px(36), fontFace: F_TXT, fontSize: 12, color: C.suave, align: "right", margin: 0 });
  };
  const encabezado = (s, d) => {
    if (d.parte) s.addText(cabecera(d), { x: X, y: px(96), w: W, h: px(40), fontFace: F_TXT, fontSize: 12, bold: true, color: C.azul, margin: 0 });
    const lt = lineas(d.titulo, 1664, 30);
    s.addText(d.titulo, { x: X, y: px(140), w: W, h: px(lt * 72), fontFace: F_TIT, fontSize: 30, color: C.oscuro, valign: "top", margin: 0 });
    return px(140 + lt * 72 + 56); // y donde empieza el contenido
  };
  const tarjetasPpt = (s, y, lista, cols, compacta) => {
    const gap = px(compacta ? 24 : 32), filas = Math.ceil(lista.length / cols);
    const w = (W - gap * (cols - 1)) / cols, ft = compacta ? 14 : 18, fx = compacta ? 13 : 16, wi = w * 144 - 48;
    const h = px(36 + Math.max(...lista.map(([t, x]) => lineas(t, wi, ft) * ft * 2 * 1.25 + lineas(x, wi, fx) * fx * 2 * 1.3)) + 24);
    lista.forEach(([t, x], i) => {
      const cx = X + (i % cols) * (w + gap), cy = y + Math.floor(i / cols) * (h + gap);
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx, y: cy, w, h, fill: { color: C.blanco }, line: { color: C.linea, width: 1 }, rectRadius: 0.08 });
      s.addText([{ text: t, options: { fontFace: F_TIT, fontSize: ft, color: C.azul, breakLine: true } },
        { text: x, options: { fontFace: F_TXT, fontSize: fx, color: C.tinta } }],
      { x: cx + px(24), y: cy + px(18), w: w - px(48), h: h - px(36), valign: "top", margin: 0, paraSpaceAfter: 4 });
    });
    return y + filas * h + (filas - 1) * gap;
  };
  const cifrasPpt = (s, y, lista, cols, grande = 44) => {
    const gap = px(32), filas = Math.ceil(lista.length / cols), w = (W - gap * (cols - 1)) / cols, h = px(filas > 1 ? 190 : 230);
    lista.forEach(([v, e], i) => {
      const cx = X + (i % cols) * (w + gap), cy = y + Math.floor(i / cols) * (h + gap);
      s.addShape(pres.shapes.LINE, { x: cx, y: cy, w, h: 0, line: { color: C.azul, width: 2.5 } });
      s.addText(v, { x: cx, y: cy + px(16), w, h: px(110), fontFace: F_TIT, fontSize: filas > 1 ? 36 : grande, color: C.oscuro, margin: 0, valign: "top" });
      s.addText(e, { x: cx, y: cy + px(filas > 1 ? 120 : 136), w, h: px(70), fontFace: F_TXT, fontSize: 13, color: C.suave, margin: 0, valign: "top" });
    });
    return y + filas * h + (filas - 1) * gap;
  };
  const imagenContenida = (s, k, x, y, w, h) => {
    const [, , iw, ih] = IMG[k], r = Math.min(w / iw, h / ih), ww = iw * r, hh = ih * r;
    s.addImage({ path: local(k), x: x + (w - ww) / 2, y: y + (h - hh) / 2, w: ww, h: hh });
  };

  DIAPOS.forEach((d, i) => {
    const s = pres.addSlide();
    const n = i + 1;
    s.addNotes(notasDe(d));
    const oscura = ["portada", "parte", "cierre"].includes(d.tipo);
    s.background = { color: oscura ? C.oscuro : C.claro };
    switch (d.tipo) {
      case "portada":
        s.addImage({ path: local("inesdi"), x: X, y: px(128), w: px(324), h: px(54) });
        s.addImage({ path: local("unie"), x: X + px(372), y: px(110), w: px(164), h: px(90) });
        s.addText("Trabajo Final de Máster · Grupo LUHN", { x: X, y: px(330), w: W, h: px(40), fontFace: F_TXT, fontSize: 12, bold: true, color: C.azulClaro, margin: 0 });
        s.addText(TITULO_TFM, { x: X, y: px(380), w: W, h: px(220), fontFace: F_TIT, fontSize: 44, color: C.blanco, valign: "top", margin: 0 });
        s.addText(SUBTITULO_TFM, { x: X, y: px(610), w: W, h: px(100), fontFace: F_TXT, fontSize: 16, color: C.azulClaro, valign: "top", margin: 0 });
        s.addText(INTEGRANTES_2.join(String.fromCharCode(10)), { x: X, y: px(800), w: W, h: px(90), fontFace: F_TXT, fontSize: 14, color: C.blanco, margin: 0 });
        s.addText("Máster en Business Analytics e Inteligencia Artificial · INESDI Business Techschool y UNIE", { x: X, y: px(910), w: W, h: px(40), fontFace: F_TXT, fontSize: 12, color: C.azulClaro, margin: 0 });
        break;
      case "agenda": {
        let y = encabezado(s, d);
        Object.entries(PARTES).forEach(([k, p]) => {
          s.addShape(pres.shapes.LINE, { x: X, y, w: W, h: 0, line: { color: C.linea, width: 1 } });
          s.addText(k, { x: X, y: y + px(14), w: px(80), h: px(84), fontFace: F_TIT, fontSize: 30, color: C.azul, margin: 0, valign: "middle" });
          s.addText(p.titulo, { x: X + px(120), y: y + px(14), w: px(1100), h: px(84), fontFace: F_TXT, fontSize: 16, color: C.tinta, margin: 0, valign: "middle" });
          s.addText(p.quien, { x: X + px(1240), y: y + px(14), w: px(260), h: px(84), fontFace: F_TIT, fontSize: 16, color: C.oscuro, margin: 0, valign: "middle" });
          s.addText(`${p.min} min`, { x: X + W - px(160), y: y + px(14), w: px(160), h: px(84), fontFace: F_TXT, fontSize: 13, color: C.suave, align: "right", margin: 0, valign: "middle" });
          y += px(112);
        });
        piePpt(s, n);
        break;
      }
      case "parte": {
        const p = PARTES[d.parte];
        s.addText(`Parte ${d.parte} de 5 · ${p.min} minutos`, { x: X, y: px(330), w: W, h: px(40), fontFace: F_TXT, fontSize: 12, bold: true, color: C.azulClaro, margin: 0 });
        s.addText(p.titulo, { x: X, y: px(390), w: W, h: px(260), fontFace: F_TIT, fontSize: 54, color: C.blanco, valign: "top", margin: 0 });
        s.addText(`Presenta ${p.quien} · Apoyo en las preguntas: ${p.apoyo}`, { x: X, y: px(680), w: W, h: px(60), fontFace: F_TXT, fontSize: 16, color: C.azulClaro, margin: 0 });
        break;
      }
      case "enunciado": {
        const y = encabezado(s, d);
        s.addText(d.texto, { x: X, y, w: px(1560), h: px(300), fontFace: F_TIT, fontSize: 28, color: d.acento === "coral" ? C.coral : C.azul, valign: "top", margin: 0 });
        s.addText(d.sub, { x: X, y: y + px(330), w: px(1500), h: px(240), fontFace: F_TXT, fontSize: 16, color: C.suave, valign: "top", margin: 0 });
        piePpt(s, n);
        break;
      }
      case "cifras": {
        let y = encabezado(s, d);
        y = cifrasPpt(s, y, d.cifras, d.cols || d.cifras.length);
        if (d.texto) s.addText(d.texto, { x: X, y: y + px(36), w: px(1500), h: px(160), fontFace: F_TXT, fontSize: 16, color: C.suave, valign: "top", margin: 0 });
        piePpt(s, n);
        break;
      }
      case "tarjetas": {
        let y = encabezado(s, d);
        y = tarjetasPpt(s, y, d.tarjetas, d.cols || d.tarjetas.length, d.compacta);
        if (d.pie) s.addText(d.pie, { x: X, y: y + px(28), w: W, h: px(60), fontFace: F_TXT, fontSize: 13, color: C.suave, valign: "top", margin: 0 });
        piePpt(s, n);
        break;
      }
      case "tabla": {
        const y = encabezado(s, d);
        const sin = { type: "none" }, borde = (c, pt) => [sin, sin, { type: "solid", color: c, pt }, sin];
        const cab = d.cab.map((c) => ({ text: c, options: { bold: true, color: C.suave, fontSize: 13, border: borde(C.oscuro, 2) } }));
        const filas = d.filas.map((f) => f.map((c, j) => ({ text: c, options: { bold: j === 0, color: j === 0 ? C.oscuro : C.tinta, fontSize: 16, border: borde(C.linea, 1) } })));
        const altos = d.filas.map((f) => px(Math.max(lineas(f[0], 740, 16), lineas(f[1], 880, 16)) * 42 + 36));
        s.addTable([cab, ...filas], { x: X, y, w: W, colW: [px(760), W - px(760)], fontFace: F_TXT, valign: "top", margin: [8, 12, 8, 0], rowH: [px(60), ...altos] });
        if (d.pie) s.addText(d.pie, { x: X, y: y + px(60) + altos.reduce((a, b) => a + b, 0) + px(32), w: W, h: px(60), fontFace: F_TXT, fontSize: 13, color: C.suave, valign: "top", margin: 0 });
        piePpt(s, n);
        break;
      }
      case "imagen": {
        const y = encabezado(s, d);
        if (d.ancha) {
          imagenContenida(s, d.img, X, y, W, px(560));
          if (d.pie) s.addText(d.pie, { x: X, y: y + px(590), w: W, h: px(80), fontFace: F_TXT, fontSize: 13, color: C.suave, valign: "top", margin: 0 });
        } else {
          s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: X, y, w: px(1024), h: px(584), fill: { color: C.blanco }, line: { color: C.linea, width: 1 }, rectRadius: 0.06 });
          imagenContenida(s, d.img, X + px(12), y + px(12), px(1000), px(560));
          const lx = X + px(1080), lw = W - px(1080);
          let ly = y;
          if (d.grande) {
            s.addShape(pres.shapes.LINE, { x: lx, y: ly, w: lw, h: 0, line: { color: C.azul, width: 2.5 } });
            s.addText(d.grande[0], { x: lx, y: ly + px(16), w: lw, h: px(110), fontFace: F_TIT, fontSize: 40, color: C.oscuro, margin: 0, valign: "top" });
            s.addText(d.grande[1], { x: lx, y: ly + px(130), w: lw, h: px(110), fontFace: F_TXT, fontSize: 13, color: C.suave, margin: 0, valign: "top" });
            ly += px(270);
          }
          (d.puntos || []).forEach((x) => {
            s.addShape(pres.shapes.LINE, { x: lx, y: ly, w: 0, h: px(84), line: { color: C.teal, width: 2.5 } });
            s.addText(x, { x: lx + px(24), y: ly, w: lw - px(24), h: px(84), fontFace: F_TXT, fontSize: 14, color: C.tinta, margin: 0, valign: "middle" });
            ly += px(108);
          });
        }
        piePpt(s, n);
        break;
      }
      case "cierre":
        s.addText("Grupo LUHN", { x: X, y: px(330), w: W, h: px(40), fontFace: F_TXT, fontSize: 12, bold: true, color: C.azulClaro, margin: 0 });
        s.addText(d.titulo, { x: X, y: px(390), w: W, h: px(160), fontFace: F_TIT, fontSize: 54, color: C.blanco, valign: "top", margin: 0 });
        s.addText(INTEGRANTES_2.join(String.fromCharCode(10)), { x: X, y: px(580), w: W, h: px(90), fontFace: F_TXT, fontSize: 14, color: C.azulClaro, margin: 0 });
        s.addText([{ text: "Informe en la web: " }, { text: URL_WEB, options: { hyperlink: { url: URL_WEB } } }],
          { x: X, y: px(680), w: W, h: px(44), fontFace: F_TXT, fontSize: 12, color: C.azulClaro, margin: 0 });
        break;
    }
  });
  return pres.writeFile({ fileName: SALIDA_PPTX });
}

escribirDeck();
escribirPptx().then(() => console.log(`ok: ${DIAPOS.length} diapositivas → ${SALIDA_PPTX} y ${DECK}`));
