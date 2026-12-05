# Guía Power BI — Entrega 3 (Objetivo 3)

El informe está en `powerbi/` como proyecto de Power BI (`TFM_Estres.pbip`): modelo semántico en TMDL, 53 medidas DAX, tema de colores «Bienestar», imágenes propias (iconos y logos) y 13 páginas: 11 en el menú (Inicio, 6 de análisis, Explorar, Calidad, Fuentes y DASS-42) y 2 ocultas (Detalle del dataset y Tooltip del dataset). Los datos se leen de 18 CSV exportados del MySQL local (`powerbi_csv/`, no se versionan).


## 1. Preparar los datos

1. En MySQL (XAMPP) deben existir las vistas `vw_*` (`sql/esquema_estrella_powerbi.sql`), las tablas `dwh_*` (`sql/dwh_estrella.sql` + notebook 08) y los resultados del modelado (notebook 09: `dwh_modelo_resultados` y `vw_modelo_resultados`).
2. Calidad del dato: `python scripts\cargar_calidad_dato.py` carga las tablas `dwh_calidad_reglas` (las 49 reglas del notebook 05, con su dimensión de calidad) y `dwh_calidad_controles` (registro de controles de carga, ETL, migración, seguridad e informe) en MySQL, en Supabase y como CSV. Si XAMPP está apagado, escribe el CSV y Supabase, y avisa para repetir después con `--solo mysql`.
3. Vista de metadatos de las fuentes: `sql/vw_fuentes_mysql.sql` (une `dim_dataset` con `dim_mapeo_estres`; en Supabase es `06_vista_fuentes.sql`).
4. Con MySQL encendido: `python scripts\exportar_mysql_cli.py`. Genera los 18 CSV en `powerbi_csv/` (UTF-8, coma, punto decimal, nulos como celda vacía). Solo necesita Python y el `mysql.exe` de XAMPP. Hay que repetirlo cada vez que cambien los datos en MySQL.

¿Por qué CSV y no MySQL directo? El origen `MySQL` del modelo existe (parámetro `Fuente = "MySQL"`), pero no funciona con el MySQL de XAMPP. Al conectar sin cifrado, Power BI pide el modo SSL `None`, que el conector actual ya no admite (error *No se puede encontrar el valor solicitado 'None'*).

## 2. Abrir el informe

1. Power BI Desktop actualizado (probado con la versión 2.159, octubre de 2026). Abre `powerbi/TFM_Estres.pbip`.
2. *Transformar datos → Parámetros*:
   - `Fuente` = `CSV`;
   - `RutaCSV` = **ruta absoluta** de la carpeta `powerbi_csv/` en tu equipo. Power Query no admite rutas relativas, así que hay que actualizarla si se mueve la carpeta.
3. *Inicio → Actualizar*. Deben cargar 18 tablas.
4. Comprobación rápida, sin filtros: `Registros` = 319.318 y `% Estrés Alto` = 33,7 %. Si no coinciden, prevalece MySQL y hay que revisar la exportación.

Para ver los números con formato español (319.318 y 33,7 %): *Archivo → Opciones y configuración → Opciones → Configuración regional (Archivo actual) → Configuración regional de cadena de formato = Español (España)*.

## 3. Regenerar las páginas

Desde diciembre de 2026 el informe tiene el **diseño 3**: 5 páginas visibles y 3 ocultas (sección 6). Lo genera `scripts/generar_paginas_pbir.py`, que hace lo siguiente:
- define cada página y la posición de sus paneles;
- dibuja el fondo de cada página con `generar_imagenes.fondo_pagina`, en `powerbi/imagenes/fondo_<página>.png`, con el menú lateral, la cabecera blanca, los paneles con sus títulos y los textos fijos;
- coloca encima los objetos visuales, transparentes y sin título propio, en formato PBIR;
- escribe `page.json` (fondo, obtención de detalles y tamaño de los tooltips) y `pages.json` (orden y página de apertura, el Resumen);
- borra las carpetas de las páginas que ya no existen y registra las imágenes en `report.json`.

En el modelo hace lo mismo que antes:
- fija el orden de los rangos de edad y de los niveles;
- quita la suma automática de las métricas de los modelos;
- muestra `fecha_ejecucion` sin segundos;
- crea las columnas calculadas `vw_hechos_estres[nivel_estres]` y `vw_modelo_resultados[familia]`;
- añade las tablas de calidad del dato y `vw_fuentes` con sus medidas.

Además, para el Explorador, crea:
- los dos **parámetros de campo**: «Ver por» (género, rango de edad, nivel educativo, bloque o fuente) y «Medir» (% estrés Alto, % Moderado o registros), como tablas calculadas con `NAMEOF`;
- las medidas `Explorar % estrés Alto`, `Explorar % estrés Moderado` y `Explorar registros`, que dejan en blanco «No reportado».

`scripts/generar_imagenes.py` dibuja en `powerbi/imagenes/`, a partir de `recursos/logos/` cuando hace falta:
- los iconos de los bloques;
- los logos de INESDI y UNIE (en color y en blanco);
- los botones de los hallazgos («Explorar →», «Ver señales →», «Ver calidad →», «← Volver»), que son imágenes con enlace porque el botón nativo de Power BI no aplicaba el formato generado;
- la zona transparente con enlace del menú lateral.

Detalles técnicos:
- El texto de los fondos se dibuja con la conversión 1 pt = 4/3 px, para que tenga el mismo tamaño que el de Power BI.
- Los valores de las cifras son tarjetas clásicas (`card`), centradas y sin abreviar. Su etiqueta va en el fondo.

Cómo usarlo:
- Ejecútalos **con Power BI cerrado**: `python scripts\generar_imagenes.py` y después `python scripts\generar_paginas_pbir.py`. Si Power BI estaba abierto, al volver a él pulsa «Aplicar cambios externos» y no guardes antes.
- **Rehace todos los objetos visuales desde cero:** los ajustes manuales hechos en Desktop se pierden. Úsalo solo para reconstruir el informe.
- La versión entregada (11 páginas) está en el historial de git: rama `entrega3/fuentes-dass-modelos`.

## 4. Modelo

| Tabla | Rol |
|---|---|
| `vw_hechos_estres` | Hechos: 1 fila = 1 registro de cualquiera de los 12 datasets |
| `vw_dim_dataset`, `vw_dim_genero`, `vw_dim_rango_edad`, `vw_dim_nivel_educativo`, `vw_dim_nivel_estres` | Dimensiones conformes |
| `dim_bloque`, `dim_subreddit` | Dimensiones auxiliares |
| `dwh_agg_prevalencia` (T2), `dwh_nlp_senales` (T3), `dwh_dass_severidad` (T4), `dwh_brecha_tratamiento` (T5) | Hechos agregados |
| `dwh_kpi_catalogo`, `dwh_kpi_resultados` | Definición e histórico de KPIs |
| `vw_modelo_resultados` | Resultados del Objetivo 2 (última ejecución) |
| `dwh_calidad_reglas`, `dwh_calidad_controles` | Calidad y gobierno del dato: 49 reglas por dataset y dimensión de calidad, y registro de 17 controles |
| `vw_fuentes` | Metadatos de cada dataset: fuente, columnas originales, variable nativa de estrés y criterio de mapeo a Bajo / Moderado / Alto |
| `Ver por`, `Medir` | Parámetros de campo del Explorador (tablas calculadas, sin relaciones): eligen el eje y la medida de la gráfica principal |

Relaciones (todas uno a varios, con filtro desde la dimensión hacia los hechos):

| Dimensión (1) | Hechos (*) |
|---|---|
| `vw_dim_dataset[id_dataset]` | `vw_hechos_estres`, `vw_modelo_resultados`, `dwh_calidad_reglas`, `vw_fuentes` |
| `vw_dim_genero[id_genero]` | `vw_hechos_estres`, `dwh_agg_prevalencia`, `dwh_dass_severidad` |
| `vw_dim_rango_edad[id_rango_edad]` | `vw_hechos_estres`, `dwh_agg_prevalencia`, `dwh_dass_severidad` |
| `vw_dim_nivel_educativo[id_nivel_educativo]` | `vw_hechos_estres`, `dwh_dass_severidad` |
| `vw_dim_nivel_estres[id_nivel_estres]` | `vw_hechos_estres`, `dwh_nlp_senales`, `dwh_brecha_tratamiento` |
| `dim_bloque[id_bloque]` | `dwh_agg_prevalencia` |
| `dim_subreddit[id_subreddit]` | `dwh_nlp_senales` |
| `dwh_kpi_catalogo[id_kpi]` | `dwh_kpi_resultados` |

Decisiones de modelado:
- `vw_hechos_estres` incluye los 3 datasets sintéticos, pero todas las medidas de volumen filtran `vw_dim_dataset[uso_modelado] = "incluido"`. No hay que excluirlos a mano.
- Las columnas `id_*` están ocultas.
- Rango de edad, nivel de estrés y nivel educativo se ordenan por su id, no alfabéticamente.
- `vw_modelo_resultados[familia]`: algoritmo base de cada modelo (Regresión Logística, Random Forest, XGBoost, baseline, texto o híbrido). Agrupa las variantes LIWC de Dreaddit con su algoritmo para comparar los mismos algoritmos en las 8 fuentes; busca subcadenas sin tildes porque en MySQL los nombres no las llevan.
- `vw_hechos_estres[nivel_estres] = RELATED ( vw_dim_nivel_estres[nivel] )`: columna calculada para los influenciadores clave de la página Factores, que analizan por fila de la tabla del campo objetivo (con el nivel en la dimensión, el análisis se haría sobre 4 filas).

## 5. Medidas DAX principales

Todas están en `powerbi/TFM_Estres.SemanticModel/definition/tables/*.tmdl`.

```dax
Registros = CALCULATE ( COUNTROWS ( vw_hechos_estres ), vw_dim_dataset[uso_modelado] = "incluido" )
% Estrés Alto = DIVIDE ( [Registros estrés Alto], [Registros] )
Cobertura demográfica = DIVIDE ( CALCULATE ( [Registros], vw_dim_genero[id_genero] <> 0, vw_dim_rango_edad[id_rango_edad] <> 0 ), [Registros] )
Brecha de género en ansiedad (puntos) = [Ansiedad media DASS (mujeres)] - [Ansiedad media DASS (hombres)]
% Búsqueda de tratamiento = DIVIDE ( SUM ( dwh_brecha_tratamiento[n_con_tratamiento] ), SUM ( dwh_brecha_tratamiento[n_total] ) )
Ratio discriminante LIWC = DIVIDE ( [LIWC ansiedad (estrés Alto)], [LIWC ansiedad (estrés Bajo)] )
Modelos con alerta = CALCULATE ( COUNTROWS ( vw_modelo_resultados ), vw_modelo_resultados[es_mejor_modelo] = 1, vw_modelo_resultados[alerta] <> BLANK () )
% reglas superadas = DIVIDE ( [Reglas OK], [Reglas] )
% edad informada = DIVIDE ( CALCULATE ( COUNTROWS ( vw_hechos_estres ), vw_hechos_estres[id_rango_edad] <> 0 ) + 0, COUNTROWS ( vw_hechos_estres ) )
Estrés medio DASS = DIVIDE ( SUMX ( dwh_dass_severidad, dwh_dass_severidad[estres_medio] * dwh_dass_severidad[n_respondentes] ), SUM ( dwh_dass_severidad[n_respondentes] ) )
```

Las medidas de completitud (`% género informado`, `% edad informada`, `% nivel educativo informado` y `% nivel de estrés asignado`) cuentan los 12 datasets, sin filtrar `uso_modelado`: miden la calidad de la carga, no el análisis.

## 6. Páginas

Diseño 3 (diciembre de 2026, tras la retroalimentación de la Entrega 3):
- 5 páginas de 1280 × 720 que caben enteras en pantalla, sin scroll, una por pregunta;
- cada página lleva de fondo una imagen con:
  - el **menú lateral** (icono y nombre de cada página; la activa, en coral);
  - la **cabecera blanca** (título, subtítulo, logos de INESDI y UNIE, y fuente de los datos);
  - los **paneles blancos** sobre fondo gris liso;
- en Power BI Desktop, los enlaces del menú y los botones se pulsan con Ctrl + clic;
- tema `TFM_Estres_tema_bienestar.json` (teal, arena y coral).

| Página | Pregunta | Contenido |
|---|---|---|
| **Resumen** (apertura) | ¿Qué encontramos? | Los 6 KPIs del DWH (última ejecución) con una barra de color y una línea que explica cada uno: al pasar el ratón, su definición y su histórico. Los 4 hallazgos con un botón a su página. Nivel de estrés por bloque (barras al 100 %) y cómo leer el informe |
| **Explorador** | ¿Quién tiene más estrés? | «Ver por» y «Medir» (parámetros de campo) eligen el eje y la medida de la gráfica principal. Filtros de bloque, género, edad y estudios. Registros, % estrés Alto y fuentes de la selección. Árbol de descomposición del % de estrés Alto (Bloque, Dataset, Género, Rango de edad y Nivel educativo, sin «No reportado»), con la ruta de ejemplo Validación psicológica → Femenino → 18-25 → Nivel educativo |
| **Señales** | ¿Qué lo explica y se puede detectar? | Vocabulario de ansiedad (LIWC) con y sin estrés en los 10 foros. Búsqueda de tratamiento por nivel de estrés y antecedentes familiares. AUC del mejor modelo por fuente. Ratio LIWC, % de búsqueda de tratamiento y AUC medio sin alertas. Lectura y cautelas |
| **Factores** | ¿Qué eleva la probabilidad de estrés Alto? | Influenciadores clave (visual de IA de Power BI) sobre `vw_hechos_estres[nivel_estres]`, con los niveles Bajo, Moderado y Alto y las 9 fuentes incluidas, explicado por género, rango de edad, nivel educativo y bloque. Ocupa casi toda la página para que se vean 6 factores sin bajar. % de estrés Alto de referencia y cómo leer la página (el «No reportado» es un efecto de la fuente). Se añadió después del rediseño: dentro de Señales solo se veían 1 o 2 factores |
| **Confianza** | ¿Podemos fiarnos de los datos? | Reglas evaluadas, % superadas, avisos, errores, datasets incluidos y sintéticos excluidos. Reglas por dimensión de calidad y estado. Completitud por dataset (% de registros con género, edad, estudios y nivel de estrés). Cómo leer la página |
| *Ficha del dataset* (oculta) | | Destino de Obtener detalles sobre `vw_dim_dataset[dataset]`: ficha con el criterio de estrés de la fuente, registros, % Alto y Moderado, cobertura, distribución por nivel, % Alto por género y edad, y mejor modelo. Botón «← Volver» |
| *Tooltip del dataset* (oculta, 320 × 240) | | Al pasar el ratón por un dataset: registros, % estrés Alto y distribución por nivel |
| *Tooltip del KPI* (oculta, 400 × 300) | | Al pasar el ratón por un KPI del Resumen: qué mide y su histórico de ejecuciones (sustituye a la antigua página KPIs) |

**Qué quedó fuera respecto a la versión entregada** (siguen en el DWH y en el historial de git):
- la matriz género × edad;
- la página DASS-42;
- el catálogo de fuentes;
- la tabla de controles;
- la comparación de algoritmos. Está resumida en Señales y su detalle completo, en el notebook 09.

Valores de control sin filtros (calculados también en SQL):

| Medida | Valor |
|---|---|
| Registros | 319.318 |
| % Estrés Alto | 33,7 % |
| Cobertura demográfica | 17,0 % |
| Brecha de ansiedad | 2,89 |
| Ratio LIWC | 2,58 |
| % Tratamiento | 49,4 % |
| AUC medio sin alertas | 0,786 |
| Datasets con alerta | 2 |
| Reglas de calidad superadas | 39 de 49 (79,6 %), 10 avisos, 0 errores |
| Controles superados | 14 de 17 (3 avisos) |
| Completitud (12 fuentes, 334.318 registros) | género 95,6 %, edad 20,7 %, nivel educativo 15,3 % |
| DASS-42 (18-25 años, 23.039 respondentes) | depresión 35,0 · ansiedad 30,4 · estrés 35,2 · estrés severo 35,5 % |
| Columnas originales de los 12 datasets | 576 |
| KPI riesgo crítico (última ejecución) | 72,69 % |

## 7. Mejoras posibles (no hechas)

1. `dwh_modelo_resultados` no guarda el baseline de accuracy (está en `resultados/`). Para mostrarlo habría que añadir la columna `acc_baseline` a esa tabla.
2. Las medidas de T3 y T4 ponderan medias ya redondeadas, así que la segunda decimal puede variar ligeramente. Para exactitud, habría que guardar numerador y denominador por grupo.
3. Los nombres de los bloques y de los KPIs llegan sin tildes desde MySQL («Percepcion emocional», «Tasa de estres…»), y los antecedentes familiares como «No / Yes». **Resuelto en la versión Supabase** (sección 9); el informe local con CSV los mantiene como en MySQL.

## 8. Correcciones aplicadas al proyecto original

El proyecto inicial no abría en Desktop. Se corrigió lo siguiente:
- grupos de consultas `Parametros` y `Funciones` sin declarar;
- medidas `AUC`, `F1` y `Accuracy` que chocaban con columnas del mismo nombre (renombradas a `AUC medio`, `F1 medio` y `Accuracy media`);
- `MySql.Database` en lugar de `MySQL.Database`;
- `Modelos con alerta` contaba los 4 modelos de cada dataset con alerta: ahora cuenta solo el mejor.

## 9. Versión en la nube (Supabase)

La base de datos también está en Supabase (PostgreSQL), en el esquema `tfm`. Los archivos están en `supabase/`.

| Paso | Archivo | Qué hace |
|---|---|---|
| Esquema | `sql/01_esquema.sql` | Traduce a PostgreSQL las 8 dimensiones, las 8 tablas `dwh_*` y los hechos de `vw_hechos_estres`, que se guardan como tabla `hechos_estres` (las tablas originales `b1_*`…`b4_*` se quedan en MySQL) |
| Vistas | `sql/02_vistas.sql` | Vuelve a crear las 7 vistas `vw_*` con los mismos nombres y columnas |
| Correcciones | `sql/03_correcciones_datos.sql` | Pone las tildes en bloques, KPIs, modelos y descripciones, y cambia «Yes» por «Sí» en los antecedentes familiares. Solo en Supabase: MySQL queda igual |
| Migración | `scripts/migrar_mysql_a_supabase.py` | Ejecuta los SQL (esquema, calidad del dato, vistas, `vw_fuentes` y correcciones), copia los datos desde MySQL, crea el usuario de solo lectura `tfm_lector` y valida contra MySQL (19 tablas y 7 cifras de control) |
| Power BI | `scripts/preparar_powerbi_supabase.py` | Genera `supabase/powerbi/` a partir del Power BI local: `Fuente = "Supabase"`, conector PostgreSQL y la medida de antecedentes con «Sí» |
| Lectura pública | `sql/04_api_lectura_publica.sql` y `scripts/publicar_api_lectura.py` | Publica por la API REST tres vistas de datos agregados (`tfm_datasets`, `tfm_kpis` y `tfm_modelos`), con solo permiso de lectura para la clave pública. El prototipo web (v9) las enlaza como «datos en vivo» |

Credenciales: en `supabase/.env` (no se versiona; plantilla en `.env.ejemplo`). El esquema `tfm` no está expuesto en la API REST de Supabase: solo se publican las tres vistas de lectura pública del esquema `public`, y cualquier escritura por la API da error.

Para abrir el informe de Supabase:
1. Abre `supabase/powerbi/TFM_Estres.pbip` y pulsa *Actualizar*.
2. Credenciales de PostgreSQL, pestaña *Base de datos*: usuario `tfm_lector.<ref del proyecto>` y la contraseña de solo lectura.
3. Si falla la conexión por el certificado: *Archivo → Opciones y configuración → Configuración del origen de datos → Editar permisos* y desmarca *Cifrar conexiones*. El conector de Power BI no valida el certificado del pooler de Supabase; el usuario es de solo lectura y los datos son agregados de datasets públicos.

Si cambia el informe local: ejecuta el generador de páginas y después `preparar_powerbi_supabase.py` (con Power BI cerrado). Si cambian los datos en MySQL: vuelve a ejecutar `migrar_mysql_a_supabase.py`, que rehace el esquema desde cero.

## 10. Ficheros de entrega (.pbix)

La rúbrica pide un fichero Power BI. Los proyectos `.pbip` son carpetas con muchos archivos, así que para entregar se guardan como `.pbix` (un único archivo con los datos dentro):

| Fichero | Carpeta | Uso |
|---|---|---|
| `TFM_Estres_supabase.pbix` | `supabase/powerbi/Entrega/` | **Entregable de la Entrega 3.** Versión final, textos corregidos; *Actualizar* pide el usuario `tfm_lector` |
| `TFM_Estres_local.pbix` | `powerbi/Entrega/` (local: `local_xampp/powerbi/Entrega/`) | Respaldo; *Actualizar* necesita los CSV de `RutaCSV` |

Para generarlos: abre el `.pbip`, *Inicio → Actualizar* y *Archivo → Guardar como → Archivos de Power BI (*.pbix)* en la carpeta `Entrega`. Antes de guardar, vuelve a la página **Inicio**: Power BI guarda como página de apertura la última que estaba abierta, y el `.pbix` debe abrirse en el menú principal. El `.pbix` es una copia fija: si el informe cambia, hay que volver a guardarlo. No se suben al repositorio (`*.pbix` está en `.gitignore`) porque llevan los datos dentro; se entregan aparte.
