# TFM — Análisis multidimensional del estrés estudiantil

Trabajo Final de Máster en Business Analytics e Inteligencia Artificial (UNIE / INESDI). Analiza el estrés estudiantil a partir de 11 datasets públicos (12 ficheros) organizados en 4 bloques: factores internos, hábitos digitales, percepción emocional y validación psicológica. Cada fuente se estudia por separado y todas se comparan a través de un constructo común de nivel de estrés (Bajo / Moderado / Alto), sobre un modelo en estrella en MySQL, notebooks de Python y un informe de Power BI.

**Equipo:** Obed Isaí Alvarado Núñez, Roberto Mario Brochero López, Raúl Cervantes Iglesias, Andrés Francisco García Grajales, Santiago Nicolas Viuche Pinilla.

El problema, el enfoque, los objetivos y los hallazgos principales están en [`investigacion/problema.md`](investigacion/problema.md). La retroalimentación de la tutora y los pendientes, en [`SEGUIMIENTO.md`](SEGUIMIENTO.md); las pruebas y validaciones, en [`tests/pruebas.md`](tests/pruebas.md); las métricas de los modelos, en [`resultados/`](resultados/README.md).

## Estructura

```
tfm-estres-estudiantil/
├── README.md
├── LICENSE                 MIT para el código; CC BY 4.0 para documentación y figuras
├── CITATION.cff            cómo citar el trabajo (GitHub muestra «Cite this repository»)
├── .github/workflows/      tareas programadas: mantener activo Supabase y despertar el agente el día de la defensa
├── SEGUIMIENTO.md          retroalimentación de la tutora por entrega, limitaciones y pendientes
├── investigacion/
│   └── problema.md         problema, enfoque, objetivos y hallazgos
├── data/
│   └── datasets/           fichas en Markdown de cada CSV original, por bloque (sin CSV)
├── sql/                    modelo MySQL v2, capa estrella para Power BI y DWH
├── notebooks/              EDA, calidad, armonización, ingesta, ETL/KPIs y modelado
├── modelos/                modelos entrenados (.pkl) con su metadata (.json)
├── resultados/             métricas del modelado
├── powerbi/                informe de Power BI (proyecto PBIP: modelo TMDL, medidas DAX, 5 páginas + 3 ocultas, tema e imágenes)
├── scripts/                exportación de MySQL a CSV, generador de las páginas y de las imágenes del informe
├── supabase/               base de datos en la nube (PostgreSQL): esquema, migración y Power BI conectado
├── prototipo/              versión web del informe en un único HTML, una carpeta por versión (v1, v2…)
├── mcp/                    agente interactivo (chat web con Gemini) y servidor MCP: cifras del TFM y evaluación orientativa
├── tests/
│   └── pruebas.md          reglas de calidad, validación de la carga y del informe
├── recursos/               logos de UNIE e INESDI de origen (las versiones del informe salen de aquí)
├── figuras/                gráficos del EDA y del modelado, diagramas ERD y capturas del informe
└── docs/                   documentos de las entregas 1, 2 y 3, y de la memoria final y la defensa
```

| Carpeta | Contenido |
|---|---|
| `notebooks/` | `TFM_Notebook_Entrega1_y_Entrega2.ipynb` (notebook integrado de las entregas 1 y 2), EDA 01–04, reglas de calidad 05, armonización 06, ingesta 07, validación de la carga 07b, ETL/KPIs 08 y modelado 09 |
| `sql/` | `modelo_datos_mysql.sql` (modelo v2), `esquema_estrella_powerbi.sql` (capa estrella definitiva), `dwh_estrella.sql` y `vw_fuentes_mysql.sql` (metadatos de las fuentes para la página Fuentes del informe). Sus diagramas están en [`figuras/diagramas/`](figuras/diagramas/README.md): `corregidos/` (versión vigente) y `entregados/` (tal como se presentaron). Los documentos entregados citan los dos primeros con sus nombres de entonces: `modelo_datos_mysql_v2.sql` y `esquema_estrella_powerbi_DEFINITIVO.sql` |
| `docs/entrega1_objetivo1/` | [Síntesis del Objetivo 1](docs/entrega1_objetivo1/01_sintesis_objetivo1_final.md), [diccionario de datos](docs/entrega1_objetivo1/03_diccionario_de_datos.md) (Excel y Markdown), [respuesta a la retroalimentación de la tutora](docs/entrega1_objetivo1/02_respuesta_retroalimentacion_entrega1_v3.md) |
| `docs/entrega2_objetivo2/` | [Síntesis de ETL y KPIs](docs/entrega2_objetivo2/02_sintesis_entrega2_etl_kpis.md), [definición de KPIs](docs/entrega2_objetivo2/03_kpis_definicion.md), [síntesis del modelado](docs/entrega2_objetivo2/01_sintesis_objetivo2_modelado.md) |
| `powerbi/` | `TFM_Estres.pbip` con el modelo semántico (20 tablas, 56 medidas y las columnas calculadas `nivel_estres` y `familia`; Power BI Desktop cuenta además 3 tablas de fechas automáticas) y, desde diciembre de 2026, 5 páginas: **Resumen**, **Explorador** (con los parámetros de campo «Ver por» y «Medir» y el árbol de descomposición), **Señales**, **Factores** (influenciadores clave) y **Confianza**. Tres páginas ocultas: la ficha de cada dataset (*Obtener detalles*), el tooltip del dataset y el tooltip del KPI (definición e histórico). Tema de colores «Bienestar» e imágenes en `powerbi/imagenes/`: fondos de página con el menú lateral y los paneles, botones, iconos y logos |
| `scripts/` | `exportar_mysql_cli.py` (MySQL → 18 CSV para Power BI), `cargar_calidad_dato.py` (tablas de calidad del dato: reglas y controles), `generar_imagenes.py` (iconos, logos, botones y el dibujo de los fondos de página) y `generar_paginas_pbir.py` (define las páginas y sus paneles, dibuja los fondos, registra las imágenes y ajusta el modelo, con los parámetros de campo del Explorador) |
| `supabase/` | [Base de datos en Supabase](supabase/README.md): esquema PostgreSQL `tfm` (dimensiones, DWH y hechos de la capa estrella), migración validada contra MySQL, correcciones de texto y el informe de Power BI conectado con un usuario de solo lectura |
| `prototipo/` | [Prototipo web](prototipo/README.md), [publicado aquí](https://claude.ai/artifact/7DuVNnNh38qLgELbcKAG8b): las páginas del informe en un HTML sin dependencias, con los datos de Supabase. Una carpeta por versión: `v1/` (primera), `v2/` (pestaña de arquitectura), `v3/`–`v8/` (mejoras del Power BI: Explorar, ficha del dataset, tooltip, logos), `v9/` (datos en vivo de Supabase), `v10/` (enlazada con este repositorio y con las fuentes de cada dataset), `v11/` (página de calidad del dato), `v12/` (la de la Entrega 3, con las páginas Fuentes y DASS-42 y la comparación de algoritmos), `v13/` (el diseño y las 4 páginas del informe rediseñado), `v14/` (página Factores), `v15/` (Factores interactivo) y `v16/`, la vigente (texto de alerta de Depression Student actualizado) |
| `mcp/` | [Agente interactivo y MCP](mcp/README.md), desplegado en https://tfm-agente.onrender.com (con código de acceso): un estudiante responde la GAD-7 y, si quiere, un cuestionario de redes sociales (modelo SMMH del Objetivo 2) y recibe su nivel orientativo comparado con los datos del TFM. **Orientación, no diagnóstico.** El mismo servicio ofrece las cifras oficiales y la evaluación como servidor MCP para Claude Code o Claude Desktop. Lee Supabase en solo lectura; el chat usa Gemini en su nivel gratuito |
| `docs/entrega3_objetivo3/` | [Síntesis de la Entrega 3](docs/entrega3_objetivo3/01_sintesis_entrega3_powerbi.md) (PDF y Markdown: arquitectura, modelos SQL, Power BI local y en la nube, servicio web, insights y verificación), [guía del informe de Power BI](docs/entrega3_objetivo3/guia_power_bi.md) (datos, modelo, medidas, páginas y valores de control), el informe exportado a PDF (entregado y rediseñado) y el [documento de insights](docs/entrega3_objetivo3/insights/README.md) en Word (el entregable de la Entrega 3 y la versión 2, con el informe rediseñado) |
| `docs/memoria_final/` | [Memoria final y defensa](docs/memoria_final/README.md): memoria final (`Memoria_TFM_final_v4.pdf`), sus versiones anteriores y los borradores v1–v5 con el generador, índice de trabajo de la memoria, guía de estudio para la defensa en Word y PDF, y presentación de la defensa (guion de 25 minutos y una parte por integrante, con cifras y preguntas probables del tribunal), con sus generadores |

## Arquitectura de los datos

Recorrido de los datos, desde los CSV públicos hasta el informe:

```mermaid
flowchart LR
    A["12 CSV públicos<br/>Kaggle y GitHub"] --> B["Ingesta<br/>notebook 07"]
    B --> C["Modelo v2 · MySQL<br/>20 tablas"]
    C --> D["Capa de consumo<br/>7 vistas vw_*"]
    C --> E["ETL y KPIs<br/>notebook 08 → 8 tablas dwh_*"]
    D --> F["Supabase<br/>esquema tfm · 19 tablas + 8 vistas"]
    E --> F
    F --> G["Power BI y prototipo web<br/>usuario de solo lectura"]
```

| Paso | Dónde está |
|---|---|
| Fuentes | [Fuentes de datos](#fuentes-de-datos) y fichas técnicas en [`data/datasets/`](data/datasets/00_INDICE.md) |
| Ingesta y modelo v2 | [`notebooks/07_carga_datos_mysql.ipynb`](notebooks/07_carga_datos_mysql.ipynb) y [`sql/modelo_datos_mysql.sql`](sql/modelo_datos_mysql.sql) |
| Capa de consumo | [`sql/esquema_estrella_powerbi.sql`](sql/esquema_estrella_powerbi.sql) |
| ETL y KPIs | [`notebooks/08_etl_transformaciones_kpis.ipynb`](notebooks/08_etl_transformaciones_kpis.ipynb) y [`sql/dwh_estrella.sql`](sql/dwh_estrella.sql) |
| Nube | [`supabase/`](supabase/README.md) |
| Informe | [`powerbi/`](powerbi/), [guía de Power BI](docs/entrega3_objetivo3/guia_power_bi.md) y [prototipo web](prototipo/README.md) |

La capa de consumo es la estrella que lee Power BI: un hecho, `vw_hechos_estres`, con 334.318 filas de los 11 datasets, y 5 dimensiones.

![Capa de consumo en estrella](figuras/diagramas/corregidos/esquema_estrella_powerbi_ERD.png)

Los tres diagramas del modelo (modelo v2 en MySQL, capa de consumo y DWH), con su explicación, están en [`figuras/diagramas/`](figuras/diagramas/README.md).

## Informe de Power BI

**Versión vigente (diciembre de 2026).** El informe se rediseñó tras la retroalimentación de la Entrega 3 (nota 7,5). La tutora pidió tres cosas: menos pestañas, ninguna con scroll y algo más versátil para explorar. Ahora tiene 5 páginas que caben en pantalla, una por pregunta:
- **Resumen:** ¿qué encontramos?
- **Explorador:** ¿quién tiene más estrés?
- **Señales:** ¿qué lo explica y se puede detectar?
- **Factores:** ¿qué eleva la probabilidad de estrés Alto? (influenciadores clave)
- **Confianza:** ¿podemos fiarnos de los datos?

El diseño también es nuevo: menú lateral con un icono por página, cabecera blanca con los logos y la fuente de los datos, y paneles blancos sobre fondo gris. Los paneles van dibujados en la imagen de fondo de cada página, que genera `scripts/generar_imagenes.py`.

El detalle sale a demanda:
- al pasar el ratón por un KPI aparecen su definición y su histórico, y al pasar por un dataset, su resumen;
- clic derecho sobre un dataset → *Obtener detalles* abre su ficha.

Las cifras no cambian. El informe completo está en PDF: [informe rediseñado](docs/entrega3_objetivo3/informe_powerbi_TFM_Estres_v2.pdf).

| | |
|---|---|
| **Resumen**: los 6 KPIs del DWH, los 4 hallazgos con un botón a su página y el nivel de estrés por bloque ![Resumen](figuras/powerbi/v2/p0_resumen.png) | **Explorador**: «Ver por» y «Medir» (parámetros de campo) eligen qué ver y qué medir; filtros de bloque, género, edad y estudios, y árbol de descomposición ![Explorador](figuras/powerbi/v2/p1_explorador.png) |
| **Señales**: el lenguaje (LIWC por foro), la búsqueda de ayuda frente a los antecedentes familiares y el AUC del mejor modelo por fuente, con sus alertas ![Señales](figuras/powerbi/v2/p2_senales.png) | **Factores**: los influenciadores clave (IA de Power BI) muestran qué valores de género, edad, estudios y bloque elevan la probabilidad de estrés Alto ![Factores](figuras/powerbi/v2/p4_factores.png) |
| **Confianza**: las 49 reglas de calidad por dimensión (39 superadas, 10 avisos, ningún error) y la completitud de cada dataset ![Confianza](figuras/powerbi/v2/p3_confianza.png) | |

**Versión entregada (Entrega 3, 19/11/2026).** Tenía 11 páginas: Inicio, Panorama, Demografía, Lenguaje, Validación, Modelos, KPIs, Explorar, Calidad, Fuentes y DASS-42. Se conserva en el historial de git (rama `entrega3/fuentes-dass-modelos`), en sus capturas ([`figuras/powerbi/`](figuras/powerbi/)) y en su [PDF](docs/entrega3_objetivo3/informe_powerbi_TFM_Estres.pdf).

Los insights que salen del informe, y cómo se llegó a cada uno, están en el [documento de insights](docs/entrega3_objetivo3/insights/README.md). Hay cuatro versiones: la entregada, la v2 (con las rutas del informe rediseñado), la v3 (la v2 con el recuento «11 datasets públicos (12 ficheros)» de la memoria final) y la v4, vigente (la v3 con las correcciones de la revisión de la memoria del 10/12/2026).

**Versión web interactiva:** https://claude.ai/artifact/7DuVNnNh38qLgELbcKAG8b. Reproduce el informe en el navegador, sin instalar Power BI, con el mismo diseño, las mismas 5 páginas, los mismos filtros y medidas y los datos de Supabase. Incluye:
- la ficha de cada dataset, con su fuente original y su criterio de estrés;
- una pestaña con la arquitectura de los datos, donde cada paso del recorrido abre su notebook o script en este repositorio, con enlaces a los datos en vivo de Supabase.

## Fuentes de datos

Los CSV originales **no se incluyen** en el repositorio. Se descargan desde sus fuentes; la estructura, tipos, nulos y estadísticos de cada uno están en [`data/datasets/`](data/datasets/00_INDICE.md).

| Bloque | Dataset | Fuente |
|---|---|---|
| 1. Factores internos | Student Academic Stress Real World Dataset | [Kaggle](https://www.kaggle.com/datasets/poushal02/student-academic-stress-real-world-dataset) |
| 1. Factores internos | Student Mental Health Survey | [Kaggle](https://www.kaggle.com/datasets/abdullahashfaqvirk/student-mental-health-survey) |
| 1. Factores internos | Student Anxiety Dataset (GAD-7) | [Kaggle](https://www.kaggle.com/datasets/petalme/student-anxiety-dataset/data) |
| 1. Factores internos | Student Habits vs Academic Performance* | [GitHub](https://github.com/abhi88377/Student-Habits-vs-Academic-Performance/blob/main/student_habits_performance.csv) |
| 2. Hábitos digitales | Social Media Usage vs Sleep, Stress & Productivity* | [Kaggle](https://www.kaggle.com/datasets/jayjoshi37/social-media-usage-vs-sleep-stress-and-productivity) |
| 2. Hábitos digitales | Social Media and Mental Health | [Kaggle](https://www.kaggle.com/datasets/souvikahmed071/social-media-and-mental-health) |
| 2. Hábitos digitales | Mental Health Lifestyle* | [GitHub](https://github.com/datafit17/Mental_Health_Lifestyle) |
| 3. Percepción emocional | Stress Analysis in Social Media (Dreaddit, train y test) | [Kaggle](https://www.kaggle.com/datasets/payaldhokane/stress-analysis-in-social-media-dataset) |
| 3. Percepción emocional | Student Mental Health Analysis (Depression Student) | [GitHub](https://github.com/prajwalg26/Student_Mental_Health_Analysis) |
| 4. Validación psicológica | Depression Anxiety Stress Scales Responses (DASS-42) | [Kaggle](https://www.kaggle.com/datasets/lucasgreenwell/depression-anxiety-stress-scales-responses) |
| 4. Validación psicológica | Mental Health Dataset | [Kaggle](https://www.kaggle.com/code/chanchal24/mental-health-dataset/input) |

\* Datasets sintéticos: se usan en la capa descriptiva y se excluyen del modelado.

## Cómo ejecutarlo

Requisitos: Python 3 con Jupyter, y MySQL (probado con XAMPP; base de datos `tfm_estres_estudiantil_2`).

1. Descarga los CSV desde las fuentes de arriba y colócalos en `data/raw/`, un subdirectorio por bloque con la carpeta de cada dataset (p. ej. `data/raw/Bloque 1/1 Student anxiety dataset/anxiety.csv`; la ruta exacta de cada archivo está en su ficha de `data/datasets/`). Si tu MySQL tiene contraseña, ajusta `DB_PASS`.

   Los notebooks usan rutas relativas a `notebooks/`: leen los datos de `../data/raw` (`BASE`) y escriben lo que generan en `../salidas/objetivo1` o `../salidas/objetivo2` (`ALMC`). Ninguna de las dos carpetas se versiona. Ejecútalos con la carpeta `notebooks/` como directorio de trabajo (es lo habitual en Jupyter y VS Code).
2. `sql/modelo_datos_mysql.sql`
3. `sql/esquema_estrella_powerbi.sql`
4. Ingesta: `notebooks/07_carga_datos_mysql.ipynb` (o la sección B.1 del notebook integrado). Se ejecuta una sola vez; después, `07b_validacion_carga_datos.ipynb` comprueba la carga.
5. `sql/dwh_estrella.sql` (opcional; el notebook 08 crea las tablas si faltan)
6. ETL y KPIs: `notebooks/08_etl_transformaciones_kpis.ipynb` (o la sección B.2 del notebook integrado)
7. Modelado: `notebooks/09_modelado_objetivo2.ipynb`
8. Datos para Power BI: `python scripts/cargar_calidad_dato.py` (tablas de calidad del dato, a partir de los resultados del notebook 05), la vista `sql/vw_fuentes_mysql.sql` y `python scripts/exportar_mysql_cli.py`, que escribe 18 CSV en `powerbi_csv/`, que no se versiona.
9. Informe: abre `powerbi/TFM_Estres.pbip` en Power BI Desktop. En *Transformar datos → Parámetros*, pon en `RutaCSV` la ruta absoluta de tu carpeta `powerbi_csv/` y pulsa *Actualizar*. Detalles en [la guía](docs/entrega3_objetivo3/guia_power_bi.md).
10. Nube (opcional): copia `supabase/.env.ejemplo` como `supabase/.env` con las credenciales de tu proyecto de Supabase y ejecuta `python supabase/scripts/migrar_mysql_a_supabase.py`; después `python supabase/scripts/preparar_powerbi_supabase.py` y abre `supabase/powerbi/TFM_Estres.pbip`. Ver [supabase/README.md](supabase/README.md).
11. Prototipo web (versión vigente): `python prototipo/v16/construir_prototipo.py` (lee de Supabase; `--fuente csv` para los CSV locales) y abre `prototipo/v16/prototipo_estres.html`. Para los enlaces a los datos en vivo: `python supabase/scripts/publicar_api_lectura.py` con `SUPABASE_URL` y `SUPABASE_ANON_KEY` en `supabase/.env`.

Para regenerar el informe: `python scripts/generar_imagenes.py` y `python scripts/generar_paginas_pbir.py` (con Power BI cerrado); después `python supabase/scripts/preparar_powerbi_supabase.py` para la copia de Supabase.

El notebook 06 genera la capa armonizada (CSV) que no se versiona; se regenera al ejecutarlo.

## Versiones de los notebooks

Los notebooks y scripts SQL que pasaron por varias versiones se guardan con un único nombre. Su evolución está en el historial de git: cada versión es un commit en una rama de trabajo, que después se fusionó en `main`.

| Rama | Notebook | Versiones (un commit cada una) |
|---|---|---|
| `entrega1/eda-calidad` | `01`–`04` EDA y `05_reglas_calidad_dato.ipynb` | inicial → final |
| `entrega2/etl-kpis` | `08_etl_transformaciones_kpis.ipynb` | v1 (reconstruida) → v2 → v3 → v4 |
| `notebook-integrado` | `TFM_Notebook_Entrega1_y_Entrega2.ipynb` | EDA de la Entrega 1 → Entregas 1 y 2 → versión final |
| `entrega1/modelo-datos` | `sql/modelo_datos_mysql.sql` y `figuras/diagramas/entregados/modelo_datos_ERD.png` | v1 (Entrega 1) → v2 (tras la retroalimentación de la tutora) |
| `entrega1/modelo-datos` | `sql/esquema_estrella_powerbi.sql` y su diagrama | primera versión → definitiva (base `_2` y `COLLATE`) |
| `entrega3/powerbi` | `powerbi/`, `scripts/` y guía de la Entrega 3 | informe de Power BI → documentación → capturas |
| `entrega3/supabase-prototipo` | `figuras/diagramas/`, `supabase/`, `prototipo/` | diagramas corregidos → base de datos en Supabase → prototipo web con arquitectura → documentación |
| `entrega3/prototipo-versiones` | `prototipo/` | v1 recuperada (sin la pestaña de arquitectura) y v2 como versión final |
| `entrega3/pbix-entrega` | `.gitignore`, guía, `supabase/` | ficheros `.pbix` de entrega fuera del repositorio |
| `entrega3/mejoras-insights` | `powerbi/`, `scripts/`, `prototipo/`, `docs/entrega3_objetivo3/` | imágenes, Explorar, obtener detalles, tooltip y filtros sincronizados → prototipo v3–v8 → documento de insights |
| `entrega3/prototipo-v9-supabase` | `prototipo/`, `supabase/` | vistas de lectura pública en Supabase → prototipo v9 con enlaces a los datos en vivo |
| `entrega3/prototipo-v10-diagramas` | `prototipo/`, `figuras/diagramas/`, `README.md` | prototipo v10 enlazado con el repositorio → diagramas visibles en los README |
| `entrega3/calidad-dato` | `scripts/`, `powerbi/`, `supabase/`, `prototipo/`, `docs/entrega3_objetivo3/` | tablas de calidad del dato → página 8 Calidad → prototipo v11 → insight 8 y sección de gobierno en el Word |
| `entrega3/fuentes-dass-modelos` | `sql/`, `scripts/`, `powerbi/`, `supabase/`, `prototipo/`, `docs/`, `.github/` | vista de fuentes → páginas Fuentes y DASS-42 y comparación de algoritmos → prototipo v12 → insight 9 → cita, tarea de Supabase y documentación |
| `entrega3/sintesis` | `docs/entrega3_objetivo3/`, `tests/` | síntesis de la Entrega 3 en PDF y Markdown con sus scripts → referencias y pruebas del 19/11/2026 |
| `memoria/indice-guia-defensa` | `docs/memoria_final/` | índice de trabajo de la memoria y guía de la defensa con sus generadores |
| `entrega3/rediseno-powerbi` | `powerbi/`, `scripts/`, `supabase/`, `prototipo/`, `figuras/powerbi/v2/`, `docs/` | rediseño del informe tras la retroalimentación de la Entrega 3 (4 páginas, menú lateral y paneles) → prototipo v13 → documento de insights v2 → guía de defensa con las capturas nuevas |
| `entrega3/pagina-factores` | `powerbi/`, `scripts/`, `supabase/`, `prototipo/`, `figuras/powerbi/v2/`, `docs/` | página Factores con los influenciadores clave (5 páginas) → prototipos v14 y v15 (Factores interactivo) → documento de insights v2 → guía de defensa, índice y plantilla de la memoria |

Para ver una versión anterior: `git log --oneline -- notebooks/<archivo>` y `git show <commit>:notebooks/<archivo>`, o desde la pestaña *History* del archivo en GitHub.

## Estado

- **Entrega 1 (EDA, calidad, modelo de datos) y Entrega 2 (ingesta, ETL, KPIs, modelado):** completadas. Se cargaron 334.318 filas; 319.318 pertenecen a las 9 fuentes incluidas en el modelado.
- **Entrega 3 (Power BI e insights):** completada. Lo que se entregó: informe de Power BI (11 páginas, con calidad y gobierno del dato, fuentes, perfil DASS-42 y comparación de algoritmos; cifras validadas contra MySQL) con imágenes, obtener detalles, tooltips, filtros sincronizados, árbol de descomposición e influenciadores clave; documento de insights en Word (9 insights); base de datos migrada a Supabase y validada (19 tablas y la vista de fuentes con las mismas filas que MySQL, 7/7 cifras de control), con el informe conectado a la nube; prototipo web (versión final v12, con enlaces a los datos en vivo de Supabase, al repositorio y a las fuentes); [síntesis de la entrega](docs/entrega3_objetivo3/01_sintesis_entrega3_powerbi.md) en PDF. Enviada el 19/11/2026.
- **Retroalimentación de la Entrega 3 (7,5) y rediseño del informe:** hecho en diciembre de 2026. Se pasó de 11 pestañas a 5 páginas sin scroll, con menú lateral y paneles (la quinta, Factores, recupera los influenciadores clave), y se hicieron versiones nuevas del prototipo web (v13 a v16) y del documento de insights (v2).
- **Memoria final y defensa:** la memoria final vigente es [`Memoria_TFM_final_v4.pdf`](docs/memoria_final/Memoria_TFM_final_v4.pdf) (77 páginas), con las correcciones de la revisión del grupo del 10/12/2026. No hay entrega intermedia ni retroalimentación de la tutora antes del 14/01/2027: esa es la entrega definitiva de la memoria, y la defensa es el 26-27/01/2027. [Memoria, guía y presentación de la defensa](docs/memoria_final/README.md).

## Licencia

- **Código** (notebooks, scripts, SQL, proyecto de Power BI y prototipo web): [MIT](LICENSE).
- **Documentación y figuras** (documentos, informes, gráficos y documento de insights): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Se pueden reutilizar citando a los autores.
- **Quedan fuera:**
  - los datasets de origen, que no están en el repositorio y conservan la licencia de quien los publicó (ver [Fuentes de datos](#fuentes-de-datos));
  - los logos de UNIE e INESDI, que son marcas de sus titulares.
