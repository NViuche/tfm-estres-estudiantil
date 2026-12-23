// Borrador de la memoria: capítulo 5 (conclusiones), bibliografía y anexos.
module.exports = ({ p, h1, h2, h3, ind, pend, vi, num, tabla, figura, cita, F, T }) => {
  // Datos de los anexos: anexos_datos.json (diccionario, 49 reglas y resultados del modelado), generado desde los
  // ficheros del proyecto con Python
  const D = require("./anexos_datos.json");
  const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const dec = (x, k = 3) => (x === null || x === "" || isNaN(x)) ? "—" : (Number(x) + (Number(x) >= 0 ? 1e-9 : -1e-9)).toFixed(k).replace("-", "−").replace(".", ",");
  const TILDES = {"indice": "índice", "estres": "estrés", "analisis": "análisis", "calculo": "cálculo", "codificacion": "codificación", "anos": "años", "genero": "género", "categoria": "categoría", "categorias": "categorías", "items": "ítems", "vacio": "vacío", "erronea": "errónea", "atipico": "atípico", "unica": "única", "evaluacion": "evaluación", "numerica": "numérica", "numerico": "numérico", "diagnostico": "diagnóstico", "semantico": "semántico"};
  const tildes = (t) => t.replace(/[A-Za-z]+/g, (w) => { const k = w.toLowerCase(); if (!TILDES[k]) return w; const r = TILDES[k]; return w[0] === w[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r; });
  const NOMBRE = { B3_DEPSTUDENT: "Depression Student", B3_DREADDIT: "Dreaddit", B2_SMMH: "SMMH", B1_MHSURVEY: "MH Survey",
    B4_MENTALHEALTH: "Mental Health Dataset", B1_ANXIETY: "Student Anxiety (GAD-7)", B4_DASS: "DASS-42", B1_ACADSTRESS: "Academic Stress" };
  const conclusiones = [
    h1("5. Conclusiones"),
    p("Este trabajo demuestra que es posible integrar fuentes muy heterogéneas sobre el estrés estudiantil de forma rigurosa, sin forzar relaciones que los datos no tienen, y convertirlas en información útil y fiable. Las conclusiones se organizan por objetivo, seguidas de las recomendaciones, las limitaciones y el trabajo futuro."),
    h2("5.1 Conclusiones por objetivo"),
    p("**Objetivo 1: análisis exploratorio y calidad.** El análisis en paralelo de 11 datasets con una plantilla común reveló cuatro patrones que se repiten en varias fuentes: la presión académica es uno de los ejes del estrés; el aislamiento (r = 0,71) y el uso ansioso de las redes (preocupación, r = 0,59) se asocian con más malestar; el lenguaje lo delata; y más estrés no lleva a pedir más ayuda, porque la búsqueda de tratamiento la mueven los antecedentes familiares (72,4 % frente a 35,1 %). La calidad se trató como un resultado: 49 reglas ejecutables sin errores y la detección de tres datasets sintéticos, que se excluyeron del análisis."),
    p("**Integración de los datos.** La retroalimentación de la primera entrega transformó un modelo de silos en un modelo integrado con dimensiones conformes y un constructo común de nivel de estrés. Gracias a ello, un filtro como «mujeres de 18 a 25 años con estrés Alto» actúa sobre siete fuentes de los cuatro bloques a la vez (7.446 casos), y el datawarehouse calcula seis KPIs reproducibles y con histórico."),
    p("**Objetivo 2: modelos de inteligencia artificial.** Hay una señal predictiva real pero moderada (AUC de 0,73 a 0,84 en las siete fuentes con señal real; media de 0,786 sin las dos fuentes con alerta, Depression Student y Academic Stress), suficiente para entender qué factores pesan y para priorizar, no para diagnosticar. Un modelo sencillo e interpretable, la Regresión Logística, queda a menos de 0,015 de AUC del mejor modelo en todas las fuentes y es el que menos sobreajusta. El estrés también se detecta en el texto (AUC de 0,838; 0,82 con un modelo desplegable solo con el texto), con un lenguaje centrado en uno mismo. Y un resultado demasiado bueno, como el AUC de 0,998 de Depression Student, se trató como una alerta y no como un éxito."),
    p("**Objetivo 3: Business Intelligence.** El informe de Power BI, en local y en la nube, y su versión web pública reúnen el trabajo en cinco páginas sin scroll, una por pregunta, con las mismas cifras en MySQL, Supabase, Power BI y la web. Nueve insights documentados, con su método y sus cautelas, cierran el recorrido. El rediseño tras la tercera entrega mostró que un informe mejora cuando se organiza por preguntas y deja el detalle a demanda."),
    p("**Cumplimiento de los objetivos específicos (" + T("objetivos") + ").** El OE1 se cumplió con 49 reglas de calidad ejecutadas (39 OK, 10 avisos, 0 errores). El OE2, con las dimensiones conformes y un filtro global que devuelve 7.446 mujeres de 18 a 25 años con estrés Alto en 7 fuentes. El OE3, con 6 KPIs con histórico (33,68 % de estrés Alto, entre otros). El OE4, con modelos de AUC de 0,73 a 0,84 en las siete fuentes con señal real y una media de 0,786 sin las dos fuentes con alerta. El OE5, con un AUC de 0,838 con el modelo híbrido y de 0,82 solo con texto. Y el OE6, con un informe de cinco páginas, el servicio web y nueve insights, a los que se suma un agente interactivo que acerca las cifras y los modelos a un estudiante. El objetivo general, comunicar de forma interactiva y fiable los factores asociados al estrés, se alcanza con las reservas que recogen las limitaciones (apartado 5.3)."),
    h2("5.2 Recomendaciones"),
    p("Para una universidad o un servicio de bienestar estudiantil, los resultados sugieren:"),
    num("**Dirigir la orientación a quien no pide ayuda.** Sentir más estrés no aumenta la búsqueda de tratamiento; solo el 35 % de las personas sin antecedentes familiares ha buscado tratamiento, frente al 72 % de las que los tienen. Las campañas deberían normalizar pedir ayuda justo en ese grupo.", "recomendaciones"),
    num("**Priorizar a los más jóvenes y la transición a la universidad.** El estrés Alto baja con la edad y con el nivel de estudios; los primeros cursos concentran más riesgo.", "recomendaciones"),
    num("**Incorporar la perspectiva de género**, con atención especial a la ansiedad, que es donde se concentra la diferencia.", "recomendaciones"),
    num("**Atender al aislamiento y al uso ansioso de las redes**, más que al tiempo de uso.", "recomendaciones"),
    num("**Explorar señales indirectas, como el lenguaje,** siempre con consentimiento y con fines de orientación, nunca de diagnóstico.", "recomendaciones"),
    num("**Recoger datos propios con un identificador común y longitudinal**, que permitiría seguir a las mismas personas en el tiempo y superar la principal limitación de este trabajo.", "recomendaciones"),
    h2("5.3 Limitaciones y trabajo futuro"),
    p("Las limitaciones del trabajo están documentadas desde el principio:"),
    vi("Las fuentes son independientes y no comparten personas, así que no se pueden seguir individuos entre ellas; los resultados son asociaciones en datos transversales y autorreportados, no causas."),
    vi("Varias poblaciones no son estrictamente estudiantiles (jugadores online, Reddit, población general), y cada fuente define el estrés con su propio criterio."),
    vi("La completitud demográfica es baja: solo el 17 % de los registros informa a la vez género y edad."),
    vi("El Mental Health Dataset tiene un 67 % de filas idénticas que no se pueden identificar como repetidas; la prueba sin ellas confirma las conclusiones."),
    vi("Cuatro tareas de modelado tienen menos de 600 registros y sus métricas varían mucho; los modelos son de investigación, no de diagnóstico."),
    vi("Depression Student presenta un resultado sospechoso (AUC de 0,998) y la regla de calidad B1.3 depende de la versión de la librería pandas."),
    vi("El agente interactivo es un prototipo académico de orientación: su segundo indicador sale de una encuesta pequeña (SMMH, n = 481) y la fuente GAD-7 con la que se compara es sobre todo masculina. El propio agente lo avisa en cada resultado."),
    p("Como trabajo futuro proponemos:"),
    num("Datos longitudinales con un identificador común, por ejemplo una encuesta propia en una universidad.", "futuro"),
    num("Cargar las respuestas por ítem del DASS-42, que el modelo ya contempla.", "futuro"),
    num("Deep learning para el texto, búsqueda de hiperparámetros y ajuste de umbrales.", "futuro"),
    num("Una matriz de responsabilidades (RACI) y un glosario de negocio único para el gobierno del dato, y la monitorización automática de las reglas cada vez que se añada una fuente.", "futuro"),
    num("Fijar las versiones de las librerías y corregir la regla B1.3 para que no dependa de ellas.", "futuro"),
    h2("5.4 Valoración del grupo"),
    p("Este trabajo nos ha permitido recorrer de principio a fin el ciclo de un proyecto de Business Analytics: desde elegir y entender los datos hasta entregarlos en un informe que otra persona pueda usar sin nosotros. Lo que más hemos aprendido no está en una herramienta concreta, sino en tres ideas que repetiríamos en cualquier proyecto."),
    p("**La primera es que la calidad del dato es un resultado, no un trámite.** Identificar que tres de los once datasets eran sintéticos y excluirlos del modelado, o que un modelo con un AUC de 0,998 era una alerta y no un éxito, cambió el alcance del trabajo más que cualquier algoritmo. De las 334.318 filas cargadas, 319.318 proceden de las nueve fuentes reales que entran en el modelado. Aprendimos a desconfiar de los resultados demasiado buenos, a mantener con alerta lo que no podíamos confirmar y a documentar cada decisión para que otros puedan revisarla."),
    p("**La segunda es el valor de la retroalimentación.** Las dos correcciones más importantes del proyecto vinieron de la tutora. Tras la primera entrega rehicimos el modelo de datos, con claves legibles, dimensiones conformes y un hecho común, y sin ese cambio no habríamos podido comparar las fuentes entre sí. Tras la tercera rediseñamos el informe de once pestañas a cinco páginas que caben en pantalla, cada una pensada para responder una pregunta de quien lo lee. Nos llevamos la costumbre de diseñar pensando en el usuario final desde el principio."),
    p("**La tercera es que un equipo diverso necesita una referencia común.** Nuestros perfiles (negocio, calidad, finanzas, ingeniería biomédica y telecomunicaciones) aportaron miradas distintas al mismo problema, pero también obligaron a ponernos de acuerdo en un vocabulario, en unas cifras oficiales y en un único lugar donde guardar el trabajo. Las cifras de referencia, el repositorio con su historial y un registro de cambios nos permitieron trabajar en paralelo sin perder la coherencia."),
    p("Si empezáramos de nuevo, fijaríamos desde el primer día las versiones de las librerías (una regla de calidad se desvió por un cambio de pandas), diseñaríamos el informe por preguntas desde la primera versión y buscaríamos una fuente de datos propia, con un identificador común, que permitiera seguir a los mismos estudiantes en el tiempo. Nos quedamos con la satisfacción de haber convertido once fuentes dispersas en un análisis comparable y reproducible sobre un problema que importa."),
  ];

  const bibliografia = [
    h1("Bibliografía"),
    h2("Referencias académicas"),
    cita("Auerbach, R. P., Mortier, P., Bruffaerts, R., Alonso, J., Benjet, C., Cuijpers, P., Demyttenaere, K., Ebert, D. D., Green, J. G., Hasking, P., Murray, E., Nock, M. K., Pinder-Amaker, S., Sampson, N. A., Stein, D. J., Vilagut, G., Zaslavsky, A. M., Kessler, R. C. y WHO WMH-ICS Collaborators. (2018). WHO World Mental Health Surveys International College Student Project: Prevalence and distribution of mental disorders. *Journal of Abnormal Psychology, 127*(7), 623-638. https://doi.org/10.1037/abn0000362"),
    cita("Chen, T. y Guestrin, C. (2016). XGBoost: A scalable tree boosting system. En *Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining* (pp. 785-794). ACM. https://doi.org/10.1145/2939672.2939785"),
    cita("Corrigan, P. (2004). How stigma interferes with mental health care. *American Psychologist, 59*(7), 614-625. https://doi.org/10.1037/0003-066X.59.7.614"),
    cita("DAMA International. (2017). *DAMA-DMBOK: Data management body of knowledge* (2.ª ed.). Technics Publications."),
    cita("Gosling, S. D., Rentfrow, P. J. y Swann, W. B., Jr. (2003). A very brief measure of the Big-Five personality domains. *Journal of Research in Personality, 37*(6), 504-528. https://doi.org/10.1016/S0092-6566(03)00046-1"),
    cita("Gulliver, A., Griffiths, K. M. y Christensen, H. (2010). Perceived barriers and facilitators to mental health help-seeking in young people: A systematic review. *BMC Psychiatry, 10*, Artículo 113. https://doi.org/10.1186/1471-244X-10-113"),
    cita("Guntuku, S. C., Yaden, D. B., Kern, M. L., Ungar, L. H. y Eichstaedt, J. C. (2017). Detecting depression and mental illness on social media: An integrative review. *Current Opinion in Behavioral Sciences, 18*, 43-49. https://doi.org/10.1016/j.cobeha.2017.07.005"),
    cita("Kimball, R. y Ross, M. (2013). *The data warehouse toolkit: The definitive guide to dimensional modeling* (3.ª ed.). Wiley."),
    cita("Lazarus, R. S. y Folkman, S. (1984). *Stress, appraisal, and coping*. Springer."),
    cita("Lovibond, S. H. y Lovibond, P. F. (1995). *Manual for the Depression Anxiety Stress Scales* (2.ª ed.). Psychology Foundation of Australia."),
    cita("Pascoe, M. C., Hetrick, S. E. y Parker, A. G. (2020). The impact of stress on students in secondary school and higher education. *International Journal of Adolescence and Youth, 25*(1), 104-112. https://doi.org/10.1080/02673843.2019.1596823"),
    cita("Payscale. (2026). *Average Junior Data Analyst salary in Spain*. Recuperado el 6 de diciembre de 2026, de https://www.payscale.com/research/ES/Job=Junior_Data_Analyst/Salary"),
    cita("Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., Blondel, M., Prettenhofer, P., Weiss, R., Dubourg, V., Vanderplas, J., Passos, A., Cournapeau, D., Brucher, M., Perrot, M. y Duchesnay, É. (2011). Scikit-learn: Machine learning in Python. *Journal of Machine Learning Research, 12*, 2825-2830."),
    cita("Pennebaker, J. W., Boyd, R. L., Jordan, K. y Blackburn, K. (2015). *The development and psychometric properties of LIWC2015*. University of Texas at Austin. https://doi.org/10.15781/T29G6Z"),
    cita("Real Decreto 1125/2003, de 5 de septiembre, por el que se establece el sistema europeo de créditos y el sistema de calificaciones en las titulaciones universitarias de carácter oficial y validez en todo el territorio nacional. *Boletín Oficial del Estado*, 224, de 18 de septiembre de 2003. https://www.boe.es/eli/es/rd/2003/09/05/1125"),
    cita("Reglamento (UE) 2016/679 del Parlamento Europeo y del Consejo, de 27 de abril de 2016, relativo a la protección de las personas físicas en lo que respecta al tratamiento de datos personales y a la libre circulación de estos datos (Reglamento general de protección de datos). *Diario Oficial de la Unión Europea*, L 119, de 4 de mayo de 2016, 1-88. https://eur-lex.europa.eu/eli/reg/2016/679/oj/spa"),
    cita("Resolución de 4 de abril de 2025, de la Dirección General de Trabajo, por la que se registra y publica el XIX Convenio colectivo estatal de empresas de consultoría, tecnologías de la información y estudios de mercado y de la opinión pública. *Boletín Oficial del Estado*, 92, de 16 de abril de 2025 (BOE-A-2025-7766). https://www.boe.es/boe/dias/2025/04/16/pdfs/BOE-A-2025-7766.pdf"),
    cita("Spitzer, R. L., Kroenke, K., Williams, J. B. W. y Löwe, B. (2006). A brief measure for assessing generalized anxiety disorder: The GAD-7. *Archives of Internal Medicine, 166*(10), 1092-1097. https://doi.org/10.1001/archinte.166.10.1092"),
    cita("Turcan, E. y McKeown, K. (2019). Dreaddit: A Reddit dataset for stress analysis in social media. En *Proceedings of the Tenth International Workshop on Health Text Mining and Information Analysis (LOUHI 2019)* (pp. 97-107). Association for Computational Linguistics. https://doi.org/10.18653/v1/D19-6213"),
    h2("Conjuntos de datos"),
    cita("abdullahashfaqvirk. (s. f.). *Student mental health survey* [Conjunto de datos]. Kaggle. https://www.kaggle.com/datasets/abdullahashfaqvirk/student-mental-health-survey"),
    cita("abhi88377. (s. f.). *Student habits vs academic performance* [Conjunto de datos]. GitHub. https://github.com/abhi88377/Student-Habits-vs-Academic-Performance"),
    cita("chanchal24. (s. f.). *Mental health dataset* [Conjunto de datos adjunto a un cuaderno de Kaggle]. Kaggle. https://www.kaggle.com/code/chanchal24/mental-health-dataset/input?select=Mental+Health+dataset1.csv"),
    cita("datafit17. (s. f.). *Mental health lifestyle* [Conjunto de datos]. GitHub. https://github.com/datafit17/Mental_Health_Lifestyle"),
    cita("jayjoshi37. (s. f.). *Social media usage vs sleep, stress & productivity* [Conjunto de datos]. Kaggle. https://www.kaggle.com/datasets/jayjoshi37/social-media-usage-vs-sleep-stress-and-productivity"),
    cita("lucasgreenwell. (s. f.). *Depression anxiety stress scales responses* [Conjunto de datos]. Kaggle. https://www.kaggle.com/datasets/lucasgreenwell/depression-anxiety-stress-scales-responses"),
    cita("payaldhokane. (s. f.). *Stress analysis in social media dataset* [Conjunto de datos]. Kaggle. https://www.kaggle.com/datasets/payaldhokane/stress-analysis-in-social-media-dataset"),
    cita("petalme. (s. f.). *Student anxiety dataset* [Conjunto de datos]. Kaggle. https://www.kaggle.com/datasets/petalme/student-anxiety-dataset"),
    cita("poushal02. (s. f.). *Student academic stress real world dataset* [Conjunto de datos]. Kaggle. https://www.kaggle.com/datasets/poushal02/student-academic-stress-real-world-dataset"),
    cita("prajwalg26. (s. f.). *Student mental health analysis* [Conjunto de datos]. GitHub. https://github.com/prajwalg26/Student_Mental_Health_Analysis"),
    cita("souvikahmed071. (s. f.). *Social media and mental health* [Conjunto de datos]. Kaggle. https://www.kaggle.com/datasets/souvikahmed071/social-media-and-mental-health"),
    h2("Software y repositorio del proyecto"),
    cita("Grupo LUHN. (2026). *tfm-estres-estudiantil* [Repositorio de código]. GitHub. https://github.com/NViuche/tfm-estres-estudiantil"),
  ];

  const anexo = (titulo, primero = false) => new (require("docx").Paragraph)({ heading: require("docx").HeadingLevel.HEADING_2, pageBreakBefore: !primero, children: [new (require("docx").TextRun)(titulo)] });
  const anexos = [
    h1("Anexos"),
    anexo("Anexo A. Diccionario de datos", true),
    p("El diccionario de datos (Objetivo1\\Diccionario de datos.xlsx) tiene 13 hojas: este índice y una hoja por fichero con cada columna, su tipo, nulos, valores únicos, mínimo, máximo, media, valores más frecuentes, significado y la regla de calidad que la vigila. La " + T("anexo_dicc") + " reproduce el índice, con las cifras de los ficheros de origen antes de cualquier limpieza."),
    ...tabla("Índice del diccionario de datos.", ["Hoja", "Dataset (fuente)", "Filas", "Columnas", "Nulos", "Dupl.", "Descripción"],
      D.dicc.map((r) => [r[0], r[2], miles(r[3]), miles(r[4]), miles(r[5]), miles(r[6]), r[7].replace("107 categorías LIWC", "93 categorías LIWC")]),
      [1500, 1800, 800, 800, 800, 600, 2770], { origen: "diccionario de datos del proyecto (Entrega 1).", id: "anexo_dicc" }),
    anexo("Anexo B. Catálogo de las 49 reglas de calidad"),
    p("Las 49 reglas se ejecutan en el notebook 05 y su resultado se carga en la tabla dwh_calidad_reglas del datawarehouse. La " + T("anexo_reglas") + " las reproduce como las genera el notebook, con las tildes añadidas. Resultado: 39 reglas OK, 10 avisos y ningún error. Sobre la regla de la nota media de MH Survey, véase la limitación de la regla B1.3 (apartado 4.1.3)."),
    ...tabla("Resultado de las 49 reglas de calidad.", ["Dataset", "Regla", "Evaluados", "Incumplen", "%", "Estado", "Acción"],
      D.reglas.map((r) => [r[0], tildes(r[1]), miles(Number(r[2])), miles(Number(r[3])), dec(r[4], 1), r[5], tildes(r[6])]),
      [1400, 2400, 900, 900, 600, 800, 2070], { origen: "notebook 05 (reglas de calidad), resultado_reglas_calidad.csv.", id: "anexo_reglas" }),
    anexo("Anexo C. Fichas de los 6 KPIs"),
    p("Los KPIs se calculan en el notebook 08 y se guardan en dwh_kpi_resultados, relacionada con dwh_kpi_catalogo, que contiene su definición. Cada ejecución del ETL inserta una fila nueva por KPI con su fecha, de modo que el valor nunca se sobrescribe. Los valores son los de la última ejecución (" + T("anexo_kpis") + ")."),
    ...tabla("Fichas de los 6 KPIs.", ["KPI", "Definición", "Fórmula", "Fuente de cálculo", "Valor"], [
      ["1. Tasa de estrés Alto global", "Porcentaje de registros en nivel de estrés Alto sobre el total de las nueve fuentes reales", "Registros con nivel Alto / total × 100", "dwh_hechos_estres_unificado", "33,68 %"],
      ["2. Brecha de género en ansiedad", "Diferencia de ansiedad media entre mujeres y hombres en el DASS-42, 18 a 25 años", "Ansiedad media (mujer) − ansiedad media (hombre)", "b4_dass_respondente", "2,89 puntos"],
      ["3. Índice de riesgo crítico", "Porcentaje de estudiantes con pensamientos suicidas que además presentan depresión", "Con pensamientos suicidas y depresión / con pensamientos suicidas × 100", "Depression Student (con alerta de validez)", "72,69 %"],
      ["4. Tasa de búsqueda de tratamiento", "Porcentaje de estudiantes que han buscado tratamiento, con desglose por antecedentes familiares", "Con tratamiento / total de estudiantes × 100", "dwh_brecha_tratamiento", "49,41 %"],
      ["5. Poder discriminante LIWC", "Cociente entre la densidad media de palabras de ansiedad en los textos con estrés y en los textos sin estrés (Dreaddit)", "LIWC ansiedad (estrés) / LIWC ansiedad (sin estrés)", "b3_dreaddit_post", "2,58"],
      ["6. Cobertura demográfica", "Porcentaje de registros con género y edad informados a la vez", "Registros con género y edad / total × 100", "dwh_hechos_estres_unificado", "17,01 %"],
    ], [1700, 2700, 2200, 1500, 970], { primeraNegrita: true, origen: "documento de KPIs de la Entrega 2 y tabla dwh_kpi_resultados.", id: "anexo_kpis" }),
    p("**Interpretación.** El KPI 1 es la línea base para comparar segmentos. El KPI 2 cuantifica la brecha de género en ansiedad y orienta una atención diferenciada. El KPI 3 es el indicador de alerta temprana, pero se lee con cautela porque Depression Student tiene una alerta de validez (apartado 4.3.4). El KPI 4 mide el acceso real a la ayuda: 35,1 % sin antecedentes familiares frente a 72,4 % con ellos. El KPI 5 justifica la detección de estrés en el texto. El KPI 6 es un indicador de calidad que advierte del alcance de los filtros demográficos."),
    anexo("Anexo D. Resultados completos del modelado"),
    p("La " + T("anexo_modelos") + " recoge el mejor modelo de cada fuente, con su protocolo de evaluación, el número de registros, la exactitud, el F1, el AUC, la brecha entre entrenamiento y prueba y la exactitud del baseline. Son los resultados guardados en dwh_modelo_resultados, que muestra el informe de Power BI. La comparación de los tres algoritmos en todas las fuentes está en el notebook 09."),
    ...tabla("Resultados completos del mejor modelo por fuente (protocolo, n y F1).", ["Fuente", "Modelo", "Protocolo", "n", "Exactitud", "F1", "AUC", "Brecha", "Baseline"],
      D.modelos.map((m) => [NOMBRE[m[0]] || m[0], m[1].replace("Regresion Logistica", "Regresión Logística").replace("Hibrido", "Híbrido").replace(" + RegLog", ""),
        m[2].replace("Train/Test original", "Partición original"), miles(m[3]), dec(m[4]), dec(m[5]), dec(m[6]), dec(m[7]), dec(m[8])]),
      [1500, 1600, 1200, 800, 800, 700, 700, 800, 970], { origen: "notebook 09 (modelado), resultados_modelado_resumen.csv.", id: "anexo_modelos" }),
    anexo("Anexo E. Diagramas del modelo relacional y del datawarehouse"),
    p("La " + F("modelo_v2") + " muestra el modelo relacional v2 completo, con sus 20 tablas: las 8 dimensiones y las 12 tablas de hechos descritas en el apartado 4.1.4."),
    ...figura("figuras/diagramas/corregidos/modelo_datos_ERD.png", 600, "Modelo relacional v2 (20 tablas) tras la retroalimentación de la Entrega 1.", undefined, "modelo_v2"),
    anexo("Anexo F. Capturas del informe"),
    p("Las capturas de las cinco páginas del informe rediseñado, en su versión en la nube (Supabase), están en el capítulo 4: Resumen (" + F("resumen") + "), Explorador (" + F("explorador") + "), Señales (" + F("senales") + "), Factores (" + F("factores") + ") y Confianza (" + F("confianza") + "). El PDF completo del informe y las 11 páginas de la versión entregada en la Entrega 3 se conservan en el repositorio (docs/entrega3_objetivo3 y figuras/powerbi)."),
    anexo("Anexo G. Reproducibilidad"),
    p("Todo el proyecto está versionado en el repositorio público https://github.com/NViuche/tfm-estres-estudiantil (Grupo LUHN, 2026), con ramas por entrega y una rama principal protegida. No se suben datos ni credenciales: los ficheros de origen se descargan de sus fuentes y las credenciales van en un fichero .env local. El orden de ejecución es:"),
    num("`01_eda_bloque1_factores_internos` a `04_eda_bloque4_validacion_psicologica`: análisis exploratorio por bloque; `05_reglas_calidad_dato`: las 49 reglas.", "reproducir"),
    num("`sql/modelo_datos_mysql.sql`: modelo relacional v2 en MySQL; `06_armonizacion_dimensiones_conformes`: armonización de género, edad y nivel educativo.", "reproducir"),
    num("`07_carga_datos_mysql`: carga de los 334.318 registros; `07b_validacion_carga_datos`: validación después de la carga; `sql/esquema_estrella_powerbi.sql` y `sql/vw_fuentes_mysql.sql`: capa de consumo en estrella.", "reproducir"),
    num("`sql/dwh_estrella.sql` y `08_etl_transformaciones_kpis`: datawarehouse, ETL y KPIs; `scripts/cargar_calidad_dato.py`: tablas de calidad del dato.", "reproducir"),
    num("`09_modelado_objetivo2`: modelado predictivo y NLP, con la carga de los resultados al datawarehouse.", "reproducir"),
    num("`scripts/exportar_mysql_cli.py`: CSV para el Power BI local; `supabase/scripts/migrar_mysql_a_supabase.py`, `preparar_powerbi_supabase.py` y `publicar_api_lectura.py`: base en la nube, Power BI en la nube y API pública.", "reproducir"),
    num("`prototipo/v16/construir_prototipo.py`: servicio web con los datos de Supabase.", "reproducir"),
    num("`mcp/`: agente interactivo y MCP (API para Render, herramientas, página del chat y pruebas); su `README.md` explica cómo ejecutarlo y conectarlo.", "reproducir"),
    p("Las páginas del informe las generan `scripts/generar_imagenes.py` y `scripts/generar_paginas_pbir.py`, siempre con Power BI cerrado. La guía de Power BI del repositorio (docs/entrega3_objetivo3/guia_power_bi.md) explica el proceso y cómo se conecta cada versión. El notebook `TFM_Notebook_Entrega1_y_Entrega2` reúne en un solo documento el trabajo de las dos primeras entregas."),
    anexo("Anexo H. Respuestas completas a las retroalimentaciones"),
    p("Este anexo reproduce los comentarios de la tutora en cada entrega y resume cómo los atendimos. La respuesta completa a la primera entrega es un documento propio (Respuesta a la retroalimentación de la Entrega 1, versión 3), disponible en el repositorio (docs/entrega1_objetivo1)."),
    h3("Entrega 1 (nota 7,5)"),
    p("*«Debo felicitar al equipo por afrontar un análisis multidimensional utilizando 11 datasets de naturalezas tan dispares […]. Sin embargo, el modelo de entidad de relación queda por debajo del nivel esperado para un Máster. Así mismo, que las tablas tengan un campo que es la clave que se llama registro_id… es bastante mejorable. […] Si no se define una arquitectura de datos que explique cómo van a convivir estas fuentes, el TFM corre el riesgo de fragmentarse en 4 o 5 mini-proyectos independientes. […] Si pensáis usar [los datasets sintéticos] en la fase de modelado predictivo, […] aprenderán relaciones matemáticas artificiales generadas por un software, restándole toda validez científica al entregable final. […] Falta un planteamiento conceptual claro de qué se va a predecir o medir exactamente en la capa analítica global. […] Necesitáis dimensiones conformes tales como dim_demografica o dim_rango_edad. De lo contrario, en Power BI será imposible aplicar un filtro global de “Mujeres de 18 a 25 años”.»*"),
    p("**Respuesta.** Rehicimos el modelo (apartado 4.1.4): claves legibles en todas las tablas; cuatro dimensiones conformes (género, rango de edad, nivel educativo y nivel de estrés) compartidas por las tablas de hechos, con un miembro «No reportado»; un constructo común de nivel de estrés Bajo, Moderado y Alto, documentado fuente a fuente en dim_mapeo_estres; la política de sintéticos en la columna uso_modelado, que los excluye del análisis y del modelado; y una capa de consumo en estrella. La prueba: la consulta «mujeres de 18 a 25 años con estrés Alto» devuelve 7.446 casos en 7 fuentes de los 4 bloques."),
    h3("Entrega 2 (nota 9,7)"),
    p("*«El trabajo presentado por el Grupo LUHN alcanza un nivel de calidad sobresaliente. […] Destaca especialmente la madurez metodológica al abordar la justificación de métricas de evaluación para los modelos predictivos, el tratamiento preventivo de fugas de datos, la inclusión de técnicas de Feature Engineering y la serialización industrial del pipeline. Asimismo, la trazabilidad de los KPIs históricos y la alineación entre las tablas de hechos unificadas y el esquema en estrella/constelación demuestran un dominio completo de las mejores prácticas en BI e IA.»*"),
    p("**Respuesta.** Mantuvimos el enfoque y lo llevamos al informe: los resultados de los modelos forman una segunda tabla de hechos en la constelación y el histórico de los KPIs se consulta al pasar el ratón por cada KPI del Resumen."),
    h3("Entrega 3 (nota 7,5)"),
    p("*«El diseño no es el mejor, aparte el tener pestañas en las que el contenido tienes que hacer scroll no es la mejor decisión visual. Se ve mucho dato, muchas pestañas, quizás demasiadas. Hay que centrar más el tiro o hacer algo tan versátil que permita explorar todo sin pasar por tantas pestañas.»*"),
    p("**Respuesta.** Rediseñamos el informe (apartado 4.4.3): de 11 pestañas a 5 páginas de 1280 × 720 sin scroll, una por pregunta; un Explorador con parámetros de campo para explorarlo todo desde una página; el detalle a demanda con la ficha del dataset y los tooltips; y un diseño nuevo con menú lateral, cabecera y paneles. La versión web y el documento de insights se actualizaron con el mismo diseño."),
  ];

  // Anexo I: glosario con las mismas definiciones que la guía de defensa (glosario_defensa.js)
  const GLOSARIO = require("./glosario_defensa.js");
  const TERMINOS = ["AUC", "Baseline", "Constelación", "Constructo común", "Datawarehouse (DWH)", "Datos sintéticos", "Dimensión conforme", "Esquema en estrella", "ETL", "Hub-and-spoke", "KPI", "LIWC", "NLP", "Sobreajuste", "Validación cruzada", "Hold-out", "Pipeline", "Feature engineering", "Parámetro de campo", "Medida DAX", "Ficheros .pbix y .pbip", "TMDL y PBIR", "Influenciadores clave", "Tabla de hechos", "TF-IDF", "Agente de IA", "MCP (Model Context Protocol)", "Gemini"];
  const definicion = (n) => { const e = GLOSARIO.find((g) => g[0] === n); if (!e) throw new Error(`glosario sin «${n}»`); return e[2]; };
  anexos.push(
    anexo("Anexo I. Glosario"),
    p("Definiciones de los términos técnicos que más se repiten en la memoria. Son las mismas que usa la guía de la defensa."),
    ...[...TERMINOS.map((n) => [n, definicion(n)]), ["Brecha", "Exactitud de entrenamiento menos exactitud de prueba; por encima de 0,15 indica sobreajuste."]]
      .sort((a, b) => a[0].localeCompare(b[0], "es"))
      .map(([n, d]) => vi(`**${n}.** ${d}`)),
  );

  return [...conclusiones, ...bibliografia, ...anexos];
};
