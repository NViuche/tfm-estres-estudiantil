// Presentación de la defensa del TFM, versión 6 (25/12/2026): la v5 con el recorrido nuevo de la demo del agente (la página
// pasa los cuestionarios; notas e imagen de la diapositiva 13) y 58 pruebas en la diapositiva 27. La v5 se conserva.
// Versión 4 (24/12/2026): la v3 con una precisión en la diapositiva 27 del anexo (el chat
// añade a las 9 herramientas de solo lectura una que escribe, guardar_resultado, solo con consentimiento). La v3 se conserva.
// Versión 3 (23/12/2026): la historia de la v2 más la diapositiva y la demostración
// del agente interactivo (diapositiva 13) y su diapositiva de respaldo en el anexo. Tramo 1 de 3 minutos y tramo 5 de 7.
// La v4 (presentacion_defensa_v4.js), la v3 (presentacion_defensa_v3.js), la v2 (presentacion_defensa_v2.js) y la v1 (presentacion_defensa.js) se conservan sin cambios.
// Una sola fuente de contenido para dos salidas:
//   1. docs/memoria_final/Presentacion_Defensa_TFM_v6.pptx (PowerPoint, con notas del orador)
//   2. recursos/presentacion_deck_v6/project/... (diapositivas de la presentación publicada en claude.ai)
// Cada diapositiva es una lista de elementos en píxeles de un lienzo de 1920 × 1080 (rectángulos, elipses,
// líneas, flechas, textos e imágenes); el mismo dibujo se escribe en PowerPoint y en HTML.
// Guion: canvas de data storytelling de la tutora (Establece, Descubre, Destaca, Resuelve, Propón) y
// reglas de diseño de la sesión de visualización (un mensaje por diapositiva, un color de acento,
// barras antes que tartas, ejes desde cero, títulos que dicen el hallazgo).
// Las cifras salen de las cifras oficiales del proyecto (chuleta de la guía, anexo A) y de insights_v2.json: si cambian allí, se cambian aquí.
// Se ejecuta con: node presentacion_defensa_v6.js
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

// En el repositorio, las figuras se leen desde la raíz (3 niveles por encima de esta carpeta).
const ENTREGA = path.resolve(__dirname, "..", "..", "..");
const DECK = path.join(__dirname, "presentacion_deck_v6");
const SALIDA_PPTX = path.join(__dirname, "..", "Presentacion_Defensa_TFM_v6.pptx");
const URL_WEB = "https://claude.ai/artifact/7DuVNnNh38qLgELbcKAG8b";

// Imágenes: ruta local (para el .pptx), id del asset subido a la presentación v6 de claude.ai y tamaño en píxeles
const IMG = {
  arquitectura: ["docs/memoria_final/recursos/figuras/arquitectura_memoria.png", "", 2400, 1180],
  estrella: ["figuras/diagramas/corregidos/esquema_estrella_powerbi_ERD.png", "", 923, 602],
  auc: ["figuras/modelado/resumen_auc_por_dataset.png", "", 1080, 576],
  resumen: ["figuras/powerbi/v2/p0_resumen.png", "", 1544, 868],
  explorador: ["figuras/powerbi/v2/p1_explorador.png", "", 1544, 868],
  factores: ["figuras/powerbi/v2/p4_factores.png", "", 1544, 868],
  inesdi: ["powerbi/imagenes/logo_inesdi_blanco.png", "", 216, 36],
  unie: ["powerbi/imagenes/logo_unie_blanco.png", "", 640, 351],
  agente: ["docs/memoria_final/recursos/figuras/agente_pagina_resultado.png", "", 1548, 1157],
};
// Los ids de los assets se guardan aparte para poder regenerar sin tocar este archivo
const ASSETS = path.join(DECK, "assets.json");
if (fs.existsSync(ASSETS)) Object.entries(JSON.parse(fs.readFileSync(ASSETS, "utf8"))).forEach(([k, id]) => { if (IMG[k]) IMG[k][1] = id; });
const ALT = { arquitectura: "Arquitectura del proyecto: de los datasets públicos a MySQL, Supabase, Power BI y el servicio web", estrella: "Esquema en estrella de la capa de consumo de Power BI", auc: "AUC del mejor modelo por dataset", resumen: "Página Resumen del informe de Power BI", explorador: "Página Explorador del informe de Power BI", factores: "Página Factores del informe de Power BI", inesdi: "Logotipo de INESDI", unie: "Logotipo de UNIE", agente: "Página del agente interactivo: perfil opcional y resultado GAD-7 de ejemplo comparado con los datos del TFM" };
const local = (k) => path.join(ENTREGA, IMG[k][0]);
const blob = (k) => (IMG[k][1] ? "/_blob/" + IMG[k][1] : "");

// Paleta: un solo acento (coral = estrés Alto, el grupo al que mirar), el resto neutro
const C = { oscuro: "0F2A44", fondo: "F5F7FA", blanco: "FFFFFF", coral: "B5523B", tinta: "1C2733", suave: "4A5868",
  gris: "B8C2CC", grisClaro: "E3E8EE", grisOscuro: "6B7785", linea: "D5DCE4", azulClaro: "BFD3EA" };
const INTEGRANTES = ["Andrés Francisco García Grajales", "Roberto Mario Brochero López", "Obed Isaí Alvarado Núñez", "Raúl Cervantes Iglesias", "Santiago Nicolas Viuche Pinilla"];
const INTEGRANTES_2 = INTEGRANTES.slice(0, 3).join(" · ") + "\n" + INTEGRANTES.slice(3).join(" · ");
const TITULO_TFM = "Análisis multidimensional del estrés estudiantil";
const PREGUNTA = "¿Por qué quien más estrés tiene no pide más ayuda?";

// ------------------------------------------------------------------ primitivas (px del lienzo)
const R = (x, y, w, h, o = {}) => ({ k: "rect", x, y, w, h, ...o });           // fill, line, lw, r
const E = (x, y, w, h, o = {}) => ({ k: "elipse", x, y, w, h, ...o });
const L = (x1, y1, x2, y2, o = {}) => ({ k: "linea", x1, y1, x2, y2, ...o });   // c, lw
const A = (x, y, w, h, o = {}) => ({ k: "flecha", x, y, w, h, ...o });          // flecha a la derecha
const T = (x, y, w, h, t, o = {}) => ({ k: "texto", x, y, w, h, t, ...o });      // s, c, b, f, al, lh
const I = (img, x, y, w, h) => ({ k: "img", img, x, y, w, h });
// Texto: cadena o lista de trozos { t, c, b }; "\n" separa líneas
const trozos = (t) => (Array.isArray(t) ? t : [{ t }]);
const lineasDe = (texto, w, s) => String(texto).split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length * s * 0.56 / w)), 0);

const X0 = 128, W0 = 1664;
const ceja = (t) => T(X0, 128, W0, 34, t.toUpperCase(), { s: 24, c: C.coral, b: true });
const titulo = (t, y = 172) => T(X0, y, W0, lineasDe(t, W0, 56) * 64, t, { s: 56, b: true, f: "t", c: C.oscuro, lh: 1.1 });
const finTitulo = (t, y = 172) => y + lineasDe(t, W0, 56) * 64;

// Barras horizontales: escala de 0 a 1, etiqueta a la izquierda y valor al final
function barrasH(x, y, w, filas, { etiquetaW = 320, alto = 48, paso = 84, max = 1, fmt = (v) => String(v).replace(".", ",") } = {}) {
  const ancho = w - etiquetaW - 90, x0 = x + etiquetaW;
  const els = [L(x0, y - 16, x0, y + paso * filas.length - (paso - alto) + 16, { c: C.grisOscuro, lw: 2 })];
  filas.forEach(([et, v, acento], i) => {
    const yy = y + i * paso;
    els.push(T(x, yy - 6, etiquetaW - 24, alto + 20, et, { s: 24, c: C.tinta, al: "right", lh: 1.05 }));
    els.push(R(x0, yy, Math.round(ancho * v / max), alto, { fill: acento ? C.coral : C.gris }));
    els.push(T(x0 + Math.round(ancho * v / max) + 14, yy + 6, 80, 36, fmt(v), { s: 26, b: true, c: acento ? C.coral : C.tinta }));
  });
  return els;
}

// ------------------------------------------------------------------ contenido
// Cada diapositiva: id, oscura (fondo), els (dibujo), notas (mensaje, qué decir, puente).
const N = (tramo, mensaje, decir, puente, extra = "") =>
  `${tramo}\nMensaje: ${mensaje}\nQué contar: ${decir}${extra ? "\n" + extra : ""}${puente ? "\nPuente: «" + puente + "»" : ""}`;

const DIAPOS = [];
const add = (d) => DIAPOS.push(d);

// 1 · Portada con la pregunta
add({ id: "portada", oscura: true, seccion: "Establece: el punto de partida", els: [
  I("inesdi", 128, 146, 324, 54), I("unie", 500, 128, 164, 90),
  T(128, 330, W0, 34, "TRABAJO FINAL DE MÁSTER · GRUPO LUHN", { s: 24, b: true, c: C.azulClaro }),
  T(128, 380, 1500, 200, PREGUNTA, { s: 84, b: true, f: "t", c: C.blanco, lh: 1.08 }),
  T(128, 620, W0, 44, TITULO_TFM, { s: 32, c: C.azulClaro }),
  T(128, 790, W0, 70, INTEGRANTES_2, { s: 24, c: C.blanco, lh: 1.25 }),
  T(128, 890, W0, 34, "Máster en Business Analytics e Inteligencia Artificial · INESDI Business Techschool y UNIE", { s: 24, c: C.azulClaro }),
], notas: N("Tramo 1 (≈ 3 min, diapositivas 1-3).", "Abrimos con la pregunta que responde todo el TFM.",
  "Sin presentaciones personales ni «a continuación mi compañero…». Saludo breve al tribunal y directamente la pregunta, dejando un segundo de silencio. Después: «Para responderla tuvimos que juntar once fuentes que nunca se habían mirado juntas».", "") });

// 2 · El estrés tiene varias capas
{
  const t = "Un estudiante no vive un solo estrés: lo académico, lo digital y lo emocional pesan a la vez";
  const capas = [["La presión académica", "Factores internos: carga, ansiedad y aislamiento"],
    ["Cómo usa las redes", "Hábitos digitales: preocupación y comparación social"],
    ["Lo que escribe", "Percepción emocional: el lenguaje de quien sufre estrés"],
    ["Lo que miden las escalas clínicas", "Validación psicológica: ansiedad, depresión y estrés"]];
  const els = [ceja("El punto de partida"), titulo(t),
    E(290, 400, 150, 150, { fill: C.gris }), R(225, 570, 280, 360, { fill: C.gris, r: 110 })];
  capas.forEach(([a, b], i) => {
    const y = 400 + i * 135;
    els.push(L(540, y + 40, 690, y + 40, { c: C.gris, lw: 2 }), E(682, y + 32, 16, 16, { fill: C.coral }));
    els.push(T(730, y, 1062, 44, a, { s: 32, b: true, f: "t", c: C.oscuro }), T(730, y + 50, 1062, 40, b, { s: 26, c: C.suave }));
  });
  add({ id: "capas", els, notas: N("Tramo 1.", "El estrés es multidimensional.",
    "Cuatro capas que casi nunca se miden juntas. Cada fuente pública mira solo una de ellas, con su propia escala y su propia población. Una sola fuente da una visión parcial.",
    "") });
}

// 3 · Once fuentes que no se entienden
{
  const t = "Los datos existen, pero cada fuente habla su propio idioma";
  const bloques = [["Factores\ninternos", ["Academic Stress", "Student Anxiety", "Mental Health Survey", "Student Habits"]],
    ["Hábitos\ndigitales", ["Social Media & Mental Health", "Social Media / Sleep", "Mental Health Lifestyle"]],
    ["Percepción\nemocional", ["Dreaddit (Reddit)", "Depression Student"]],
    ["Validación\npsicológica", ["DASS-42", "Mental Health Dataset"]]];
  const els = [ceja("El punto de partida"), titulo(t)];
  bloques.forEach(([b, ds], i) => {
    const x = 128 + i * 290;
    els.push(T(x, 330, 260, 64, b, { s: 24, b: true, c: C.suave, lh: 1.1 }));
    ds.forEach((d, j) => {
      els.push(R(x, 410 + j * 118, 260, 100, { fill: C.grisClaro, r: 12 }));
      els.push(T(x + 18, 410 + j * 118 + 18, 224, 70, d, { s: 24, c: C.tinta, lh: 1.1 }));
    });
  });
  els.push(T(1340, 360, 452, 230, "0", { s: 220, b: true, f: "t", c: C.coral, lh: 1 }),
    T(1340, 610, 452, 84, "identificadores de persona en común", { s: 32, b: true, c: C.oscuro, lh: 1.15 }),
    T(1340, 720, 452, 150, "Escalas, poblaciones y tamaños distintos: de 87 a 261.328 registros por fuente.", { s: 26, c: C.suave, lh: 1.3 }));
  add({ id: "fuentes", els, notas: N("Tramo 1.", "Los datos existen, pero no se pueden unir sin más.",
    "Once datasets públicos (doce ficheros: Dreaddit viene en entrenamiento y prueba) en cuatro bloques. Encuestas, escalas clínicas y texto libre. Ninguno comparte un identificador de persona: no hay forma de saber que quien escribió un post es quien respondió una encuesta. Unir registros sería inventar relaciones.",
    "Si no podemos unir las fuentes, ¿cómo comparamos lo que dice cada una?") });
}

// 4 · El idioma común
{
  const t = "No las fusionamos: las pusimos a hablar el mismo idioma";
  const els = [ceja("El punto de partida"), titulo(t)];
  ["GAD-7: de 0 a 21 puntos", "DASS-42: de normal a extremo", "Dreaddit: post con o sin estrés"].forEach((c, i) => {
    const y = 360 + i * 140;
    els.push(R(128, y, 540, 100, { fill: C.blanco, line: C.linea, lw: 2, r: 14 }), T(156, y + 30, 490, 40, c, { s: 26, c: C.tinta }));
    els.push(L(668, y + 50, 860, 560, { c: C.gris, lw: 3 }));
  });
  els.push(T(880, 430, 912, 40, "Un constructo común para las 9 fuentes reales", { s: 26, c: C.suave }),
    R(880, 500, 304, 120, { fill: C.grisClaro }), R(1184, 500, 304, 120, { fill: C.gris }), R(1488, 500, 304, 120, { fill: C.coral }),
    T(880, 538, 304, 44, "Bajo", { s: 32, b: true, c: C.oscuro, al: "center" }),
    T(1184, 538, 304, 44, "Moderado", { s: 32, b: true, c: C.oscuro, al: "center" }),
    T(1488, 538, 304, 44, "Alto", { s: 32, b: true, c: C.blanco, al: "center" }),
    T(880, 670, 912, 44, "Y tres dimensiones comunes: género, edad y nivel educativo.", { s: 28, b: true, c: C.oscuro }),
    T(880, 740, 912, 130, "Un solo filtro, «mujeres de 18 a 25 años», funciona ya en todas las fuentes: 7.446 con estrés Alto, en 7 fuentes.", { s: 26, c: C.suave, lh: 1.3 }));
  add({ id: "idioma", els, notas: N("Tramo 2 (≈ 4 min, diapositivas 4-5).", "La decisión clave del diseño: comparar, no fusionar.",
    "Cada fuente se analiza por separado (análisis en paralelo), pero todas se traducen a un mismo termómetro, Bajo / Moderado / Alto, con un criterio explícito por fuente (por ejemplo, GAD-7 ≥ 10 es Alto). Y a dimensiones conformes: género, edad y estudios. Contar que la tutora nos dijo en la Entrega 1 que, sin dimensiones comunes, el filtro de mujeres de 18 a 25 años sería imposible: hoy es una sola consulta.",
    "", "Si preguntan: el criterio de cada fuente está en la tabla dim_mapeo_estres; por eso comparamos tendencias dentro de cada fuente, no niveles absolutos.") });
}

// 5 · Primer giro: datos que no dicen la verdad
{
  const t = "Primer giro: no todos los datos dicen la verdad";
  const els = [ceja("El primer giro"), titulo(t)];
  const sint = [3, 6, 9];
  for (let i = 0; i < 12; i++) {
    const x = 128 + (i % 4) * 170, y = 330 + Math.floor(i / 4) * 130, s = sint.includes(i);
    els.push(R(x, y, 150, 110, s ? { fill: C.blanco, line: C.coral, lw: 4, r: 12 } : { fill: C.grisClaro, r: 12 }));
    els.push(T(x, y + 36, 150, 36, s ? "sintético" : "real", { s: 24, b: s, c: s ? C.coral : C.suave, al: "center" }));
  }
  els.push(T(128, 740, 660, 120, "12 ficheros cargados: 3 son sintéticos (15.000 registros) y se excluyen del análisis.", { s: 26, c: C.suave, lh: 1.3 }),
    T(900, 340, 892, 44, "Las pistas", { s: 32, b: true, f: "t", c: C.oscuro }),
    T(900, 395, 892, 130, "Distribuciones perfectas, clases idénticas y correlaciones nulas donde la clínica espera relación.", { s: 28, c: C.tinta, lh: 1.3 }),
    T(900, 580, 892, 90, "Un resultado demasiado perfecto también es una alerta", { s: 32, b: true, f: "t", c: C.coral, lh: 1.15 }),
    T(900, 680, 892, 170, "Depression Student acierta casi siempre (AUC 0,998). Lo mantenemos, con alerta, pero no como evidencia.", { s: 28, c: C.tinta, lh: 1.3 }));
  add({ id: "giro", els, notas: N("Tramo 2.", "Antes de decidir con un dato, hay que comprobar que es fiable.",
    "Tres datasets son sintéticos: Student Habits, Social Media / Sleep y Mental Health Lifestyle. Se cargan como caso de estudio de calidad, pero no cuentan en el análisis ni en los modelos. Y un AUC de 0,998 en una encuesta no es un éxito, es una sospecha: ninguna variable pasa de 0,77 sola, pero una combinación lineal reproduce la etiqueta. Decisión del grupo: se mantiene con alerta; el AUC medio y el KPI 3 se leen sin él.",
    "Con los datos en los que sí podemos confiar, ¿qué nos dicen sobre el estrés?") });
}

// 6 · Presión, aislamiento y redes
{
  const t = "La presión y el aislamiento pesan; en redes importa cómo se usan, no cuánto tiempo";
  const y0 = finTitulo(t) + 40;
  const els = [ceja("Lo que descubrimos"), titulo(t),
    T(128, y0, 772, 36, "Encuesta de salud mental · 87 estudiantes", { s: 26, b: true, c: C.oscuro }),
    T(128, y0 + 40, 772, 34, "Relación con la depresión (r, de 0 a 1)", { s: 24, c: C.suave }),
    ...barrasH(128, y0 + 110, 772, [["Aislamiento social", 0.71, true], ["Inseguridad ante el futuro", 0.47], ["Carga académica", 0.38]]),
    T(1020, y0, 772, 36, "Redes sociales · 481 personas", { s: 26, b: true, c: C.oscuro }),
    T(1020, y0 + 40, 772, 34, "Relación con sentirse deprimido/a (r, de 0 a 1)", { s: 24, c: C.suave }),
    ...barrasH(1020, y0 + 110, 772, [["Preocupación", 0.59, true], ["Dificultad para concentrarse", 0.51], ["Comparación social", 0.42]]),
    T(1020, y0 + 370, 772, 70, "El tiempo diario en redes no está entre los factores principales.", { s: 24, b: true, c: C.suave, lh: 1.2 }),
    T(128, 900, W0, 34, "Correlaciones dentro de cada fuente: son asociaciones, no causas.", { s: 24, c: C.suave })];
  add({ id: "presion", els, notas: N("Tramo 3 (≈ 5 min, diapositivas 6-8).", "Lo que más pesa es el aislamiento; en redes, el patrón de uso ansioso.",
    "En la encuesta de salud mental, el aislamiento social es el predictor más fuerte de la depresión de todo el proyecto (r = 0,71). En redes no importa cuántas horas, sino cómo se usan: preocupación, concentración y comparación social. Son correlaciones: asociaciones, no causas. Lo robusto es que el patrón se repite en varias fuentes.",
    "", "Si preguntan: la presión académica supera el 60 % en niveles altos en las fuentes de factores internos.") });
}

// 7 · El lenguaje delata el estrés
{
  const t = "El lenguaje delata el estrés";
  const els = [ceja("Lo que descubrimos"), titulo(t)];
  for (let i = 0; i < 100; i++) els.push(E(128 + (i % 10) * 46, 320 + Math.floor(i / 10) * 46, 36, 36, { fill: i < 84 ? C.coral : C.grisClaro }));
  els.push(T(128, 790, 600, 130, "En 84 de cada 100 parejas de textos, el modelo distingue cuál expresa estrés.", { s: 26, c: C.tinta, lh: 1.3 }),
    T(760, 330, 1032, 40, "Las palabras que más empujan hacia el estrés", { s: 26, c: C.suave }),
    T(760, 385, 1032, 160, "me · my · feel · because · just · am", { s: 64, b: true, f: "t", c: C.oscuro, lh: 1.1 }),
    T(760, 580, 1032, 90, "Lenguaje centrado en uno mismo: un marcador clásico de rumiación.", { s: 28, c: C.tinta, lh: 1.3 }),
    T(760, 700, 1032, 90, "Los textos con estrés usan 2,58 veces más vocabulario de ansiedad.", { s: 28, c: C.tinta, lh: 1.3 }));
  add({ id: "lenguaje", els, notas: N("Tramo 3.", "El estrés se nota en cómo escribimos.",
    "Con 3.549 posts de Reddit (Dreaddit), el modelo híbrido TF-IDF + LIWC alcanza un AUC de 0,838: si le damos un texto con estrés y otro sin estrés, acierta cuál es cuál en 84 de cada 100 parejas. Eso es lo que significa el AUC, y así se lo explicamos al tribunal. Las palabras más útiles son pronombres en primera persona. Por eso no quitamos las palabras vacías: aquí son señal.",
    "", "Si preguntan: solo con el texto (sin LIWC, que tiene licencia) el AUC es 0,82; en r/stress el ratio de vocabulario de ansiedad sube a 4,83.") });
}

// 8 · Quién lo sufre más
{
  const t = "El estrés no se reparte igual: los más jóvenes llevan la peor parte";
  const els = [ceja("Lo que descubrimos"), titulo(t), T(128, 330, 900, 34, "% con estrés Alto, por edad", { s: 24, c: C.suave })];
  const base = 880, k = 8;
  [["<18", 48.3, true], ["18-25", 29.7], ["26-35", 28.4], ["36-50", 25.5], [">50", 18.0]].forEach(([e, v, ac], i) => {
    const x = 180 + i * 190, h = Math.round(v * k);
    els.push(R(x, base - h, 140, h, { fill: ac ? C.coral : C.gris }),
      T(x - 20, base - h - 44, 180, 36, String(v.toFixed(1)).replace(".", ",") + " %", { s: 26, b: true, c: ac ? C.coral : C.tinta, al: "center" }),
      T(x - 20, base + 12, 180, 34, e, { s: 24, c: C.tinta, al: "center" }));
  });
  els.push(L(150, base, 1110, base, { c: C.grisOscuro, lw: 2 }),
    T(1230, 400, 562, 44, "También más en mujeres", { s: 30, b: true, f: "t", c: C.oscuro }),
    T(1230, 452, 562, 80, "39,1 % frente a 32,0 %, en 5 de 6 fuentes con género.", { s: 26, c: C.tinta, lh: 1.3 }),
    T(1230, 580, 562, 44, "Y con menos estudios", { s: 30, b: true, f: "t", c: C.oscuro }),
    T(1230, 632, 562, 80, "34,2 % → 29,8 % → 26,4 %, de secundaria a posgrado.", { s: 26, c: C.tinta, lh: 1.3 }),
    T(1230, 770, 562, 110, "Comprobado dentro de cada fuente: comparamos tendencias, no niveles.", { s: 24, c: C.suave, lh: 1.3 }));
  add({ id: "quien", els, notas: N("Tramo 3.", "Hay colectivos prioritarios: menores de 18, mujeres y quienes tienen menos estudios.",
    "El estrés Alto baja de forma continua con la edad. Ojo al efecto composición: casi todos los menores de 18 vienen del DASS-42, así que lo comprobamos dentro de esa fuente y la tendencia se mantiene (48,3 % → 18,0 %). La brecha de género aparece en 5 de las 6 fuentes con género. El 33,7 % global no es una prevalencia.",
    "Ya sabemos quién lo sufre y cómo se nota. La pregunta clave es: ¿esas personas piden ayuda?") });
}

// 9 · Clímax: la ayuda no sigue al estrés
{
  const t = "La ayuda no sigue al estrés: sigue a la familia";
  const els = [ceja("El hallazgo"), titulo(t), T(128, 290, 1000, 34, "% que ha buscado tratamiento, por nivel de estrés", { s: 24, c: C.suave }),
    R(180, 352, 26, 26, { fill: C.grisOscuro }), T(220, 346, 420, 34, "Con antecedentes familiares", { s: 24, c: C.tinta }),
    R(660, 352, 26, 26, { fill: C.coral }), T(700, 346, 420, 34, "Sin antecedentes", { s: 24, b: true, c: C.coral })];
  const base = 860, k = 4.2;
  [["Bajo", 73.2, 35.7], ["Moderado", 71.8, 34.6], ["Alto", 72.5, 35.2]].forEach(([n, con, sin], i) => {
    const x = 180 + i * 320;
    [[con, C.grisOscuro, C.tinta], [sin, C.coral, C.coral]].forEach(([v, f, c], j) => {
      const h = Math.round(v * k), xx = x + j * 120;
      els.push(R(xx, base - h, 104, h, { fill: f }), T(xx - 20, base - h - 42, 144, 36, String(v).replace(".", ",") + " %", { s: 24, b: true, c, al: "center" }));
    });
    els.push(T(x, base + 12, 224, 36, n, { s: 26, b: true, c: C.oscuro, al: "center" }));
  });
  els.push(L(150, base, 1110, base, { c: C.grisOscuro, lw: 2 }),
    T(1210, 400, 582, 170, "Sentir más estrés no lleva a pedir más ayuda.", { s: 44, b: true, f: "t", c: C.oscuro, lh: 1.12 }),
    T(1210, 610, 582, 130, [{ t: "7.751 personas", c: C.coral, b: true }, { t: " con estrés Alto y sin antecedentes no han buscado tratamiento." }], { s: 28, c: C.tinta, lh: 1.3 }),
    T(1210, 780, 582, 100, "Mental Health Dataset, 54.207 estudiantes. Se mantiene al quitar los duplicados.", { s: 24, c: C.suave, lh: 1.3 }));
  add({ id: "hallazgo", els, notas: N("Tramo 4 (≈ 4 min, diapositivas 9-10).", "El hallazgo central: la ayuda no llega por el malestar, llega por la familia.",
    "Dejar que el gráfico hable dos segundos. Las columnas de cada color tienen la misma altura en Bajo, Moderado y Alto: el estrés no mueve la búsqueda de ayuda (1,1 puntos de diferencia entre niveles sin antecedentes y 1,4 con ellos). Lo que la mueve son los antecedentes familiares: unos 37 puntos. Quien no tiene un referente cercano que normalice pedir ayuda, no la pide aunque esté peor. Esas 7.751 personas son las que más nos importan.",
    "", "Si preguntan por los duplicados (67 % de filas idénticas): sin ellos, 65,7 % frente a 36,6 %, y el tratamiento sigue plano frente al estrés (47-50 %). La brecha baja a unos 29 puntos, pero el hallazgo se mantiene.") });
}

// 10 · Lo que podemos afirmar y lo que no
{
  const t = "Lo que podemos afirmar y lo que no";
  const si = ["Los patrones se repiten en varias fuentes independientes.",
    "Hay señal real: los modelos anticipan el estrés mejor que el azar (AUC 0,73-0,84).",
    "Un modelo simple basta: la Regresión Logística queda a menos de 0,015 del mejor."];
  const no = ["Que una cosa cause otra: los datos son transversales y autorreportados.",
    "Diagnosticar a una persona: son modelos de investigación, no clínicos.",
    "Comparar niveles entre fuentes: comparamos tendencias dentro de cada una."];
  const els = [ceja("Lo que significa"), titulo(t),
    T(128, 320, 800, 44, "Podemos afirmar", { s: 34, b: true, f: "t", c: C.oscuro }), L(128, 378, 928, 378, { c: C.oscuro, lw: 4 }),
    T(992, 320, 800, 44, "No podemos afirmar", { s: 34, b: true, f: "t", c: C.coral }), L(992, 378, 1792, 378, { c: C.coral, lw: 4 })];
  si.forEach((x, i) => els.push(T(128, 410 + i * 150, 800, 120, x, { s: 28, c: C.tinta, lh: 1.3 })));
  no.forEach((x, i) => els.push(T(992, 410 + i * 150, 800, 120, x, { s: 28, c: C.tinta, lh: 1.3 })));
  add({ id: "alcance", els, notas: N("Tramo 4.", "Somos honestos con el alcance: eso es parte del rigor.",
    "Decir las limitaciones antes de que las señale el tribunal. Ocho tareas de clasificación sobre las nueve fuentes reales; métrica AUC porque el accuracy engaña (en Anxiety el baseline acierta el 83 % sin detectar un caso); siempre frente a un baseline y sin fugas de datos. La señal es real pero moderada: sirve para priorizar, no para diagnosticar.",
    "¿Cómo convertimos todo esto en algo que se pueda consultar cada día?", "Si preguntan: la media es 0,786 sin las dos fuentes con alerta; ningún algoritmo domina (XGBoost 3, Regresión Logística 3, Random Forest 2).") });
}

// 11 · Detrás de cámaras
{
  const t = "Detrás de cámaras: de 12 ficheros públicos a la nube, con las mismas cifras en todas partes";
  const pasos = [["12 CSV públicos", "11 datasets en 4 bloques"], ["MySQL", "Modelo común: 8 dimensiones y 12 hechos"],
    ["Datawarehouse", "ETL, 6 KPIs y 8 modelos de IA"], ["Supabase", "La misma base, en la nube"], ["Power BI y web", "5 páginas y un servicio web"]];
  const y0 = finTitulo(t) + 70;
  const els = [ceja("Cómo lo hicimos"), titulo(t)];
  pasos.forEach(([a, b], i) => {
    const x = 128 + i * 343;
    els.push(R(x, y0, 290, 200, { fill: C.blanco, line: C.linea, lw: 2, r: 14 }),
      T(x + 22, y0 + 22, 250, 40, a, { s: 28, b: true, f: "t", c: C.oscuro }), T(x + 22, y0 + 72, 250, 120, b, { s: 24, c: C.suave, lh: 1.2 }));
    if (i < 4) els.push(A(x + 297, y0 + 85, 40, 30, { fill: C.gris }));
  });
  const yg = y0 + 200;
  els.push(L(128 + 343 + 145, yg, 128 + 343 + 145, yg + 60, { c: C.coral, lw: 3 }),
    T(128 + 343, yg + 72, 640, 80, "Giro 1 · La tutora vio silos: creamos dimensiones comunes", { s: 26, b: true, c: C.coral, lh: 1.2 }),
    L(128 + 4 * 343 + 145, yg, 128 + 4 * 343 + 145, yg + 60, { c: C.coral, lw: 3 }),
    T(1192, yg + 72, 600, 80, "Giro 2 · De 11 pestañas a 5 páginas sin scroll", { s: 26, b: true, c: C.coral, al: "right", lh: 1.2 }),
    T(128, 870, W0, 70, "49 reglas de calidad sin errores · 20 de 20 objetos iguales entre la base local y la nube · todo el código en GitHub", { s: 24, c: C.suave, lh: 1.25 }));
  add({ id: "camino", els, notas: N("Tramo 5 (≈ 7 min, diapositivas 11-14, con las dos demostraciones).", "Todo esto es reproducible y está en la nube con las mismas cifras.",
    "El recorrido en una frase por paso. Dos giros que vinieron de la retroalimentación de la tutora: en la Entrega 1 nos dijo que el modelo eran silos (nota 7,5) y lo rehicimos con dimensiones comunes; en la Entrega 3 nos pidió menos pestañas y sin scroll (7,5) y el informe pasó de 11 pestañas a 5 páginas. La Entrega 2 sacó un 9,7. Contarlo como aprendizaje, no como excusa.",
    "", "Si preguntan: el conector de Power BI no admite el MySQL de XAMPP sin cifrado, por eso el local lee CSV exportados; la nube usa un usuario de solo lectura.") });
}

// 12 · Demostración
add({ id: "demo", els: [ceja("Cómo lo hicimos"), titulo("Demostración: ¿quién tiene más estrés?"),
  R(128, 270, 1124, 642, { fill: C.blanco, line: C.linea, lw: 2, r: 12 }), I("explorador", 140, 282, 1100, 618),
  T(1300, 300, 492, 50, "1", { s: 48, b: true, f: "t", c: C.oscuro }), T(1300, 360, 492, 90, "Resumen: los KPIs y su histórico", { s: 26, c: C.tinta, lh: 1.3 }),
  T(1300, 490, 492, 50, "2", { s: 48, b: true, f: "t", c: C.oscuro }), T(1300, 550, 492, 90, "Explorador: ver por edad y filtrar a las mujeres", { s: 26, c: C.tinta, lh: 1.3 }),
  T(1300, 680, 492, 50, "3", { s: 48, b: true, f: "t", c: C.oscuro }), T(1300, 740, 492, 90, "Factores: qué eleva la probabilidad de estrés Alto", { s: 26, c: C.tinta, lh: 1.3 })],
notas: N("Tramo 5.", "El informe responde preguntas, no muestra tablas.",
  "Demostración en vivo del .pbix de Supabase (máximo 2 minutos): Resumen (pasar el ratón por un KPI) → Explorar → Ver por «Rango de edad» y filtro Femenino → Factores. Mientras se muestra, decir la pregunta que responde cada página.",
  "", "Plan B: si falla la conexión, abrir el servicio web (" + URL_WEB + ") o esta captura. Llevar el .pbix abierto desde antes de empezar.") });

// 13 · El agente interactivo
add({ id: "agente", els: [ceja("Cómo lo hicimos"), titulo("Pruébalo: el TFM responde a un estudiante"),
  R(128, 270, 1124, 642, { fill: C.blanco, line: C.linea, lw: 2, r: 12 }), I("agente", 140, 282, 1100, 618),
  T(1300, 290, 492, 50, "1", { s: 48, b: true, f: "t", c: C.oscuro }), T(1300, 345, 492, 90, "La escala GAD-7: 7 preguntas, de una en una", { s: 26, c: C.tinta, lh: 1.3 }),
  T(1300, 450, 492, 50, "2", { s: 48, b: true, f: "t", c: C.oscuro }), T(1300, 505, 492, 90, "Su nivel, comparado con los estudiantes del TFM", { s: 26, c: C.tinta, lh: 1.3 }),
  T(1300, 610, 492, 50, "3", { s: 48, b: true, f: "t", c: C.oscuro }), T(1300, 665, 492, 90, "Un segundo indicador con nuestro modelo de redes sociales", { s: 26, c: C.tinta, lh: 1.3 }),
  R(1300, 790, 492, 104, { fill: C.blanco, line: C.coral, lw: 3, r: 12 }),
  T(1324, 808, 444, 72, "Orientación, no diagnóstico · 024 y 112 · se guarda solo con consentimiento", { s: 22, b: true, c: C.coral, lh: 1.3 })],
notas: N("Tramo 5.", "Los datos y los modelos del TFM se pueden usar, no solo ver.",
  "Demostración en vivo del agente (máximo 1,5 minutos), con el chat ya abierto y el servicio despierto: «Empezar la evaluación», el perfil Femenino, 18-25 y Grado universitario, «Empezar las 7 preguntas», las respuestas 1, 1, 2, 1, 2, 1 y 2 con los botones, la tarjeta del resultado (10 de 21, nivel Alto, el 64,8 % de su perfil puntúa menos y el 35,70 % de nivel Alto en las 9 fuentes), y después «No, terminar» y «No guardar». Mientras se responde, contar: la página hace las preguntas literales y el servidor calcula con esas respuestas, no con lo que diga el modelo; las cifras salen de herramientas que leen las mismas cifras que el Power BI; el segundo indicador usa el modelo SMMH del Objetivo 2 (AUC 0,797), que no se hace en directo por tiempo; las mismas herramientas se publican como MCP para asistentes como Claude. Cerrar con el límite ético: es una orientación, ante cualquier señal de riesgo da el 024 y el 112, y solo guarda un resultado, sin datos identificativos, si la persona lo acepta.",
  "Y con lo que sabemos, ¿qué haría una universidad?",
  "Plan B: si el servicio no responde, poner el vídeo de respaldo o esta captura. Antes de empezar la defensa, abrir /salud y dejar el chat abierto con el código puesto (la comprobación completa pide el código).") });

// 14 · Tres acciones
{
  const t = "Tres acciones para un servicio de bienestar universitario";
  const acciones = [["1", "Priorizar a quien más lo sufre", "Menores de 18 años, mujeres y estudiantes con menos estudios."],
    ["2", "Escuchar el lenguaje", "Las señales aparecen en lo que se escribe: detección temprana, con consentimiento y sin diagnosticar."],
    ["3", "Acercar la ayuda a quien no tiene antecedentes", "Es quien menos la pide: orientación dirigida a ese grupo."]];
  const els = [ceja("Qué proponemos"), titulo(t)];
  acciones.forEach(([n, a, b], i) => {
    const x = 128 + i * 568, ac = i === 2;
    els.push(R(x, 330, 528, 540, ac ? { fill: C.blanco, line: C.coral, lw: 4, r: 16 } : { fill: C.blanco, line: C.linea, lw: 2, r: 16 }),
      T(x + 40, 370, 448, 110, n, { s: 96, b: true, f: "t", c: ac ? C.coral : C.oscuro, lh: 1 }),
      T(x + 40, 500, 448, 130, a, { s: 32, b: true, f: "t", c: C.oscuro, lh: 1.15 }),
      T(x + 40, 650, 448, 190, b, { s: 26, c: C.tinta, lh: 1.3 }));
  });
  add({ id: "acciones", els, notas: N("Tramo 5.", "Qué haría un servicio de bienestar con esto.",
    "Cada acción sale de un hallazgo: los colectivos (diapositiva 8), el lenguaje (7) y la paradoja de la ayuda (9). La tercera es la más importante: ir a buscar a quien no tiene antecedentes, porque no va a venir solo. Sobre el lenguaje, dejar claro el límite ético: apoyo a la detección, con consentimiento, nunca un diagnóstico automático.",
    "Y con esto volvemos a la pregunta del principio.") });
}

// 15 · Cierre circular
add({ id: "cierre", oscura: true, seccion: "Cierre y preguntas", els: [
  T(128, 200, W0, 40, PREGUNTA, { s: 28, c: C.azulClaro }),
  T(128, 260, W0, 220, "Porque la ayuda llega por la familia, no por el malestar. Ahí es donde un servicio de bienestar puede marcar la diferencia.", { s: 56, b: true, f: "t", c: C.blanco, lh: 1.12 }),
  T(128, 540, W0, 80, "Siguiente paso: datos longitudinales con un identificador común, como una encuesta propia.", { s: 28, c: C.azulClaro, lh: 1.3 }),
  T(128, 680, W0, 100, "Gracias", { s: 80, b: true, f: "t", c: C.blanco }),
  T(128, 830, W0, 70, INTEGRANTES_2, { s: 24, c: C.azulClaro, lh: 1.25 })],
notas: N("Cierre (≈ 1 min). Lo hace quien abrió, para cerrar el círculo.", "La respuesta a la pregunta inicial.",
  "Leer la pregunta, pausa, y la respuesta. Una frase de trabajo futuro y dar paso a las preguntas. En las preguntas responde a quien se le pregunta; los demás solo complementan si aporta algo. Las diapositivas del anexo están para enseñar un detalle si hace falta.", "") });

// ------------------------------------------------------------------ anexo de respaldo (no se presenta)
add({ id: "anexo", oscura: true, seccion: "Anexo: material de respaldo para las preguntas", els: [
  T(128, 380, W0, 40, "ANEXO", { s: 28, b: true, c: C.azulClaro }),
  T(128, 440, W0, 200, "Material de respaldo para las preguntas", { s: 80, b: true, f: "t", c: C.blanco, lh: 1.08 }),
  T(128, 680, W0, 80, "No se presenta: se abre solo si el tribunal pregunta por un detalle técnico.", { s: 28, c: C.azulClaro })],
notas: "Anexo. A partir de aquí, diapositivas de consulta: se salta directamente a la que haga falta durante las preguntas." });

function anexoCifras(id, t, cifras, texto, notas, cols = cifras.length) {
  const y0 = finTitulo(t, 128) + 60, gap = 32, w = (W0 - gap * (cols - 1)) / cols, filas = Math.ceil(cifras.length / cols), h = filas > 1 ? 200 : 240;
  const els = [titulo(t, 128)];
  cifras.forEach(([v, e], i) => {
    const x = X0 + (i % cols) * (w + gap), y = y0 + Math.floor(i / cols) * (h + gap);
    els.push(L(x, y, x + w, y, { c: C.oscuro, lw: 4 }), T(x, y + 18, w, 100, v, { s: filas > 1 ? 72 : 88, b: true, f: "t", c: C.oscuro, lh: 1 }),
      T(x, y + (filas > 1 ? 112 : 128), w, 80, e, { s: 24, c: C.suave, lh: 1.25 }));
  });
  if (texto) els.push(T(X0, y0 + filas * h + (filas - 1) * gap + 30, 1500, 160, texto, { s: 26, c: C.suave, lh: 1.35 }));
  add({ id, els, notas });
}
function anexoTarjetas(id, t, tarjetas, cols, notas, s = 26) {
  const y0 = finTitulo(t, 128) + 50, gap = 28, w = (W0 - gap * (cols - 1)) / cols, filas = Math.ceil(tarjetas.length / cols);
  const h = Math.min(Math.floor((952 - y0 - gap * (filas - 1)) / filas),
    40 + Math.max(...tarjetas.map(([a, b]) => lineasDe(a, w - 56, s + 4) * (s + 4) * 1.25 + lineasDe(b, w - 56, s) * s * 1.3)) + 30);
  const els = [titulo(t, 128)];
  tarjetas.forEach(([a, b], i) => {
    const x = X0 + (i % cols) * (w + gap), y = y0 + Math.floor(i / cols) * (h + gap), ha = lineasDe(a, w - 56, s + 4) * (s + 4) * 1.25;
    els.push(R(x, y, w, h, { fill: C.blanco, line: C.linea, lw: 2, r: 14 }),
      T(x + 28, y + 22, w - 56, ha, a, { s: s + 4, b: true, f: "t", c: C.oscuro, lh: 1.2 }),
      T(x + 28, y + 30 + ha, w - 56, h - ha - 40, b, { s, c: C.tinta, lh: 1.3 }));
  });
  add({ id, els, notas });
}
function anexoImagen(id, t, img, puntos, notas) {
  const y0 = finTitulo(t, 128) + 40, [, , iw, ih] = IMG[img];
  const hMax = 952 - y0 - 24, wMax = puntos ? 1100 : W0 - 24, r = Math.min(wMax / iw, hMax / ih), w = Math.round(iw * r), h = Math.round(ih * r);
  const els = [titulo(t, 128), R(X0, y0, w + 24, h + 24, { fill: C.blanco, line: C.linea, lw: 2, r: 12 }), I(img, X0 + 12, y0 + 12, w, h)];
  (puntos || []).forEach((p, i) => els.push(L(1290, y0 + i * 130, 1290, y0 + i * 130 + 96, { c: C.gris, lw: 4 }), T(1314, y0 + i * 130, 478, 110, p, { s: 26, c: C.tinta, lh: 1.3 })));
  add({ id, els, notas });
}

anexoCifras("a_calidad", "Calidad del dato: 49 reglas ejecutables", [["49", "reglas de calidad en Python"], ["39", "superadas"], ["10", "avisos con tratamiento"], ["0", "errores"]],
  "Plantilla común de 5 pasos en las 12 fuentes: carga e inventario → calidad → univariante → bivariante → síntesis. Más 17 controles de carga, ETL, migración, seguridad e informe (14 OK y 3 avisos).",
  "Anexo. Las 49 reglas son un plan de control: criterio de aceptación, inspección automática, estado OK / aviso / error y acción correctiva. Encontraron lo que el EDA no vio, como 4 textos «#NAME?» en Dreaddit. Completitud de las dimensiones: género 95,6 %, edad 20,7 %, estudios 15,3 %.");
anexoTarjetas("a_retro", "La retroalimentación de la tutora y el modelo v2", [
  ["Claves poco legibles", "Claves que nombran su entidad: id_respondente_dass…"],
  ["Hechos en silos", "4 dimensiones conformes compartidas por las tablas de hechos."],
  ["Sin medida común", "dim_nivel_estres y dim_mapeo_estres con el criterio de cada fuente."],
  ["Los sintéticos restan validez", "Columna uso_modelado: incluido / excluido, auditable."]], 2,
"Anexo. De 15 tablas (v1) a 20: 8 dimensiones y 12 tablas de hechos, con una capa en estrella de 6 vistas para Power BI. Nota de la Entrega 1: 7,5.");
anexoImagen("a_estrella", "El filtro que parecía imposible, en una sola consulta", "estrella",
  ["7.446 mujeres de 18 a 25 años con estrés Alto, en 7 fuentes", "6.799 de ellas del DASS-42", "Dreaddit es anónimo y Mental Health Dataset no registra la edad"],
  "Anexo. Capa en estrella para Power BI. Las fuentes que faltan en el filtro lo hacen por una razón documentada.");
anexoCifras("a_kpis", "ETL reproducible y 6 KPIs con histórico", [["33,68 %", "estrés Alto global"], ["2,89", "brecha de género en ansiedad (DASS)"], ["72,69 %", "riesgo crítico (ilustrativo)"],
  ["49,41 %", "búsqueda de tratamiento"], ["2,58", "poder discriminante LIWC"], ["17,01 %", "cobertura demográfica"]],
"ETL en Python (T1-T5) hacia un datawarehouse en estrella: 14 relaciones con 0 huérfanos. Cada ejecución añade una fila por KPI y nunca sobrescribe.",
"Anexo. El KPI 3 sale solo de Depression Student y se presenta como indicador ilustrativo, no como evidencia. Nota de la Entrega 2: 9,7.", 3);
anexoTarjetas("a_metodo", "Modelado: 8 tareas sobre las 9 fuentes reales", [
  ["Métrica: AUC", "El accuracy engaña: en Anxiety el baseline acierta el 83 % sin detectar un caso."],
  ["Siempre frente a un baseline", "Baseline, Regresión Logística, Random Forest y XGBoost."],
  ["Sin fugas de datos", "Fuera las variables que construyen el objetivo, como los ítems del GAD-7 o del DASS."],
  ["Validación según tamaño", "Menos de 1.000 filas: validación cruzada 5×3. Más: hold-out 80/20."]], 2,
"Anexo. Por ética no se usan religión, orientación sexual ni raza como predictores. Cada pipeline se guarda en .pkl y los resultados vuelven al datawarehouse.");
anexoImagen("a_auc", "AUC por fuente: señal real pero moderada", "auc",
  ["0,73-0,84 en las 7 fuentes con señal real", "Media 0,786 sin las 2 fuentes con alerta", "La Regresión Logística queda a menos de 0,015 del mejor"],
  "Anexo. AUC del mejor modelo por fuente: Dreaddit 0,838 · SMMH 0,797 · MH Survey 0,785 · Mental Health Dataset 0,770 · Anxiety 0,765 · DASS-42 0,763 · Academic Stress 0,729. Alertas: Depression Student (0,998) y Academic Stress (n = 140).");
anexoImagen("a_arquitectura", "Arquitectura: un informe, tres accesos y las mismas cifras", "arquitectura", null,
  "Anexo. MySQL local (fuente de verdad) → Power BI local · Supabase (19 tablas y 8 vistas) → Power BI en la nube, API y servicio web. Validación: 7 de 7 cifras y 20 de 20 objetos iguales. Usuario de solo lectura y credenciales fuera del repositorio; una tarea diaria de GitHub Actions mantiene Supabase activo.");
anexoImagen("a_resumen", "El informe rediseñado: 5 páginas sin scroll", "resumen",
  ["Una página por pregunta: Resumen, Explorador, Señales, Factores y Confianza", "El detalle sale a demanda", "Las cifras no cambiaron: solo cómo se presentan"],
  "Anexo. Nota de la Entrega 3: 7,5. Modelo semántico: 20 tablas y 56 medidas DAX; todas excluyen los sintéticos.");
anexoImagen("a_factores", "Factores: qué eleva la probabilidad de estrés Alto", "factores",
  ["«Género es Otro»: 1,66x", "«Rango de edad es <18»: 1,51x", "Los dos primeros factores describen fuentes, no personas"],
  "Anexo. Influenciadores clave (visual de IA de Power BI). «Género es No reportado» (1,70x) y «Bloque es Percepción emocional» (1,68x) son efecto composición (insight 6).");
anexoTarjetas("a_insights", "Los 9 insights, contrastados dentro de cada fuente", [
  ["1 · Ayuda y antecedentes", "≈ 72 % frente a ≈ 35 %, igual en los tres niveles"], ["2 · Brecha de género", "39,1 % frente a 32,0 %; 5 de 6 fuentes"],
  ["3 · Edad", "48,3 % (<18) → 18,0 % (>50)"], ["4 · Nivel educativo", "34,2 % → 29,8 % → 26,4 %"],
  ["5 · Lenguaje", "Ratio LIWC 2,58; 4,83 en r/stress"], ["6 · Composición", "Una fuente = 81,8 % de los registros"],
  ["7 · Señal moderada", "AUC medio 0,786; 2 con alerta"], ["8 · Calidad", "39 de 49 reglas, 0 errores"], ["9 · Modelo simple", "A menos de 0,015 de AUC del mejor"]], 3,
"Anexo. Método común: detectar el patrón, aislarlo con filtros, descartar el efecto composición dentro de cada fuente y contrastarlo con el datawarehouse y el SQL.", 24);
anexoTarjetas("a_agente", "El agente por dentro: herramientas, datos y salvaguardas", [
  ["Herramientas, no memoria", "9 de solo lectura (cifras, GAD-7 y modelo SMMH) en el chat y en el MCP, con las cifras del informe; el chat añade guardar_resultado, que solo escribe con consentimiento."],
  ["Arquitectura gratuita", "API en Render, Gemini en su nivel gratuito con modelos de reserva y Supabase con el usuario de solo lectura. 58 pruebas automáticas."],
  ["Privacidad", "El servidor no guarda la conversación. Aviso del nivel gratuito de Gemini y nada de datos identificativos. Un código por persona."],
  ["Salvaguardas", "Orientación, no diagnóstico. Protocolo de crisis con el 024 y el 112. Resultado sin datos identificativos, solo con consentimiento; se borra el 28/02/2027."]], 2,
"Anexo. Si preguntan por qué Gemini: tiene nivel gratuito y el proyecto se hizo con coste 0 €. Si preguntan por el SMMH: es una encuesta pequeña (n = 481) y mide otra cosa que la GAD-7; por eso es un segundo indicador y se presenta con su AUC y su n.");
anexoTarjetas("a_limites", "Limitaciones y trabajo futuro", [
  ["Limitaciones", "Datos autorreportados y transversales: asociaciones, no causas. Poblaciones no siempre estudiantiles. Solo el 17 % tiene género y edad a la vez. Modelos de investigación, no de diagnóstico."],
  ["Trabajo futuro", "Datos longitudinales con un identificador común, como una encuesta propia. Cargar los ítems del DASS-42. Deep learning para el texto y ajuste de umbrales. Monitorización automática de las reglas."]], 2,
"Anexo. Están documentadas en la memoria: reconocerlas es una fortaleza.");

// ------------------------------------------------------------------ salida 1: diapositivas HTML (deck de claude.ai)
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const FUENTE = { t: "'Space Grotesk',Arial,sans-serif", x: "'Inter',Arial,sans-serif" };
function htmlTexto(e) {
  const cont = trozos(e.t).map((r) => {
    const s = esc(r.t).replace(/\n/g, "<br>");
    const c = r.c ? `<span style="color:#${r.c}">${r.b ? `<b>${s}</b>` : s}</span>` : (r.b ? `<b>${s}</b>` : s);
    return c;
  }).join("");
  return `<p style="position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;margin:0;font-family:${FUENTE[e.f || "x"]};font-size:${e.s}px;line-height:${e.lh || 1.2};color:#${e.c || C.tinta};font-weight:${e.b ? 700 : 400};text-align:${e.al || "left"}">${cont}</p>`;
}
function svgDe(els, alt) {
  // Formas en un solo gráfico dentro de los márgenes de 128 px (viewBox desplazado)
  const partes = els.map((e) => {
    switch (e.k) {
      case "rect": return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.r || 0}" fill="${e.fill ? "#" + e.fill : "none"}"${e.line ? ` stroke="#${e.line}" stroke-width="${e.lw || 2}"` : ""}/>`;
      case "elipse": return `<ellipse cx="${e.x + e.w / 2}" cy="${e.y + e.h / 2}" rx="${e.w / 2}" ry="${e.h / 2}" fill="#${e.fill}"/>`;
      case "linea": return `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="#${e.c}" stroke-width="${e.lw || 2}"/>`;
      case "flecha": return `<polygon points="${e.x},${e.y + e.h * 0.3} ${e.x + e.w * 0.6},${e.y + e.h * 0.3} ${e.x + e.w * 0.6},${e.y} ${e.x + e.w},${e.y + e.h / 2} ${e.x + e.w * 0.6},${e.y + e.h} ${e.x + e.w * 0.6},${e.y + e.h * 0.7} ${e.x},${e.y + e.h * 0.7}" fill="#${e.fill}"/>`;
      default: return "";
    }
  }).filter(Boolean);
  if (!partes.length) return "";
  return `<svg aria-label="${esc(alt)}" style="position:absolute;left:128px;top:128px;width:1664px;height:824px" width="1664" height="824" viewBox="128 128 1664 824" xmlns="http://www.w3.org/2000/svg">${partes.join("")}</svg>`;
}
function html(d) {
  const formas = svgDe(d.els, d.alt || "Formas y gráfico de la diapositiva");
  const resto = d.els.map((e) => {
    if (e.k === "texto") return htmlTexto(e);
    if (e.k === "img") return `<img src="${blob(e.img)}" alt="${esc(ALT[e.img] || e.img)}" style="position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;object-fit:contain">`;
    return "";
  }).filter(Boolean);
  if (resto.length + (formas ? 1 : 0) > 24) console.warn(`aviso: ${d.id} tiene ${resto.length + 1} elementos fijados (máximo 24)`);
  return `<section id="${d.id}" class="${d.oscura ? "oscura" : "clara"}">${formas}${resto.join("")}<aside>${esc(d.notas)}</aside></section>\n`;
}
const CSS = `section{font-family:'Inter',Arial,sans-serif;color:#${C.tinta}}
section.clara{background:#${C.fondo}}
section.oscura{background:#${C.oscuro}}
`;
function escribirDeck() {
  fs.mkdirSync(path.join(DECK, "project", "slides"), { recursive: true });
  const indice = path.join(DECK, "project", "deck.json");
  const previo = fs.existsSync(indice) ? JSON.parse(fs.readFileSync(indice, "utf8")) : null;
  const secciones = {};
  [["s1", "Establece: once fuentes que no se entienden y un idioma común", "portada"], ["s2", "Descubre: datos que no dicen la verdad, presión, lenguaje y colectivos", "giro"],
    ["s3", "Destaca y resuelve: la ayuda no sigue al estrés, y lo que podemos afirmar", "hallazgo"], ["s4", "Propón: cómo se hizo, las dos demostraciones y tres acciones", "camino"],
    ["s5", "Cierre y anexo de respaldo para las preguntas", "cierre"]].forEach(([k, d, s]) => { secciones[k] = { description: d, start: s }; });
  const deck = {
    v: 5, createdOnFiles: previo ? previo.createdOnFiles : { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, "Z") },
    lists: "css", format: { v: 1, shared: ["project/deck.css"] },
    title: "Defensa del TFM (v6): la ayuda no sigue al estrés", cover: "portada",
    order: DIAPOS.map((d) => d.id), sections: secciones,
    faces: {
      "space-grotesk": { family: "Space Grotesk", href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400..700&display=swap" },
      inter: { family: "Inter", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" },
    },
    designSystems: [],
  };
  fs.writeFileSync(indice, JSON.stringify(deck, null, 1));
  fs.writeFileSync(path.join(DECK, "project", "deck.css"), CSS);
  const dir = path.join(DECK, "project", "slides");
  fs.readdirSync(dir).forEach((f) => fs.unlinkSync(path.join(dir, f)));
  DIAPOS.forEach((d) => fs.writeFileSync(path.join(dir, d.id + ".html"), html(d)));
}

// ------------------------------------------------------------------ salida 2: PowerPoint
const px = (v) => v / 144;
const F = { t: "Segoe UI Semibold", x: "Segoe UI" };
function escribirPptx() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = "Defensa del TFM: " + TITULO_TFM + " (versión 6)";
  pres.author = "Grupo LUHN";
  DIAPOS.forEach((d, i) => {
    const s = pres.addSlide();
    s.background = { color: d.oscura ? C.oscuro : C.fondo };
    s.addNotes(d.notas);
    d.els.forEach((e) => {
      switch (e.k) {
        case "rect":
          s.addShape(e.r ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, { x: px(e.x), y: px(e.y), w: px(e.w), h: px(e.h),
            fill: e.fill ? { color: e.fill } : { type: "none" }, line: e.line ? { color: e.line, width: (e.lw || 2) / 2 } : { type: "none" },
            ...(e.r ? { rectRadius: Math.min(0.5, e.r / Math.min(e.w, e.h)) } : {}) });
          break;
        case "elipse":
          s.addShape(pres.shapes.OVAL, { x: px(e.x), y: px(e.y), w: px(e.w), h: px(e.h), fill: { color: e.fill }, line: { type: "none" } });
          break;
        case "linea": {
          const x = Math.min(e.x1, e.x2), y = Math.min(e.y1, e.y2), w = Math.abs(e.x2 - e.x1), h = Math.abs(e.y2 - e.y1);
          s.addShape(pres.shapes.LINE, { x: px(x), y: px(y), w: px(w), h: px(h), line: { color: e.c, width: (e.lw || 2) / 2 },
            flipV: (e.x2 - e.x1) * (e.y2 - e.y1) < 0 });
          break;
        }
        case "flecha":
          s.addShape(pres.shapes.RIGHT_ARROW, { x: px(e.x), y: px(e.y), w: px(e.w), h: px(e.h), fill: { color: e.fill }, line: { type: "none" } });
          break;
        case "img": {
          const [, , iw, ih] = IMG[e.img], r = Math.min(e.w / iw, e.h / ih), ww = iw * r, hh = ih * r;
          s.addImage({ path: local(e.img), x: px(e.x + (e.w - ww) / 2), y: px(e.y + (e.h - hh) / 2), w: px(ww), h: px(hh) });
          break;
        }
        case "texto": {
          const partes = [];
          trozos(e.t).forEach((r) => {
            const lineas = String(r.t).split("\n");
            lineas.forEach((l, j) => partes.push({ text: l, options: { color: r.c || e.c || C.tinta, bold: r.b ?? e.b ?? false, breakLine: j < lineas.length - 1 } }));
          });
          s.addText(partes, { x: px(e.x), y: px(e.y), w: px(e.w), h: px(e.h), fontFace: F[e.f || "x"], fontSize: e.s / 2, align: e.al || "left",
            valign: "top", margin: 0, lineSpacingMultiple: (e.lh || 1.2) * 0.92, fit: "none" });
          break;
        }
      }
    });
    if (!d.oscura) s.addText(String(i + 1), { x: px(1692), y: px(1000), w: px(100), h: px(30), fontFace: F.x, fontSize: 11, color: C.suave, align: "right", margin: 0 });
  });
  return pres.writeFile({ fileName: SALIDA_PPTX });
}

escribirDeck();
escribirPptx().then(() => console.log(`ok: ${DIAPOS.length} diapositivas (15 de la historia + anexo) → ${SALIDA_PPTX} y ${DECK}`));
