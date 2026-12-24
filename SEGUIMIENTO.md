# Seguimiento del proyecto

Retroalimentación de la tutora en cada entrega, cómo se resolvió, y limitaciones y pendientes.

## Entrega 1: análisis, perfilado y modelo de datos

Enviada el 09/07/2026 y calificada con un **7,5**. La tutora valoró el reto de combinar fuentes tan distintas (datos clínicos, encuestas académicas y texto de redes sociales) y la fase de diagnóstico y gobernanza del dato. Señaló cinco aspectos a mejorar, que se resolvieron así:

| Observación de la tutora | Cómo se resolvió |
|---|---|
| El modelo entidad-relación queda por debajo del nivel de un máster y las claves genéricas `registro_id` son poco legibles | Modelo v2 con claves semánticas (p. ej. `id_encuesta_estres`, `id_respondente_dass`): 8 dimensiones y 12 tablas de hechos por fuente, 20 tablas en total ([`sql/modelo_datos_mysql.sql`](sql/modelo_datos_mysql.sql)). La v1 criticada se conserva en el historial (rama `entrega1/modelo-datos`) |
| Sin un identificador común, el TFM corre el riesgo de fragmentarse en 4 o 5 mini-proyectos | Arquitectura hub-and-spoke: 11 tablas de hechos (todas menos `b4_dass_item`, que no va en la estrella) unificadas en la vista `vw_hechos_estres` (UNION ALL) |
| Hechos ligados solo a dimensiones de metadatos (`dim_bloque`, `dim_dataset`): silos que impiden un filtro global en Power BI | 4 dimensiones conformes: `dim_genero`, `dim_rango_edad`, `dim_nivel_educativo` y `dim_nivel_estres` (miembro «No reportado» con id 0). Verificado con el filtro «mujeres de 18–25 con estrés Alto»: 7.446 casos en 7 fuentes |
| Usar datasets sintéticos en el modelado restaría validez científica | Student Habits, Social Media/Sleep y Mental Health Lifestyle (15.000 filas) marcados con `uso_modelado = 'excluido'`; solo se usan en la capa descriptiva y como caso de calidad del dato |
| Falta definir qué se mide o predice en la capa analítica global, con targets tan distintos (binario, continuo, categórico) | Constructo unificado de nivel de estrés Bajo / Moderado / Alto, con el mapeo de cada dataset en `dim_mapeo_estres` (GAD-7 y DASS con sus baremos clínicos) |

El detalle está en la respuesta a la retroalimentación ([`docs/entrega1_objetivo1/`](docs/entrega1_objetivo1/)).

## Entrega 2: ETL, KPIs y modelado

Enviada el 08/10/2026 y calificada con un **9,7**. Valoración de la tutora: **calidad sobresaliente**. Destacó:

- el rigor técnico y la estructura del proceso ETL;
- el diseño del Data Warehouse orientado al análisis multidimensional;
- la justificación de las métricas de evaluación de los modelos;
- la prevención de fugas de datos;
- el feature engineering;
- la serialización del pipeline completo;
- la trazabilidad de los KPIs históricos;
- la alineación entre las tablas de hechos unificadas y el esquema en estrella/constelación.

No pidió correcciones.

## Entrega 3: Power BI e insights

Enviada el 19/11/2026 y calificada con un **7,5**. Lo que se entregó:

- **Informe de Power BI** ([`powerbi/`](powerbi/)) con 11 páginas en el menú: inicio (menú principal), panorama, demografía, lenguaje (Dreaddit), validación psicológica, modelos predictivos, KPIs, Explorar, Calidad, Fuentes y DASS-42. El fichero entregado es el `.pbix` de la versión Supabase (se entrega aparte: lleva los datos dentro).
  - Tiene segmentadores por bloque, género, edad y nivel educativo, sincronizados entre Panorama, Demografía y Explorar, y menú de navegación entre páginas.
  - Para cubrir los puntos de la rúbrica sobre imágenes y explotación: fondo, iconos y logos de UNIE e INESDI en Inicio; jerarquía bloque → dataset; *Obtener detalles* hacia una ficha por dataset; tooltip de página; árbol de descomposición e influenciadores clave en Explorar (con la columna calculada `nivel_estres`, que los influenciadores necesitan para analizar por registro).
  - Las páginas Inicio y KPIs responden a la rúbrica de la Entrega 3: menú principal, los 6 KPIs del DWH visibles con su histórico y su definición, y la distribución completa del nivel de estrés por dataset.
  - Usa como métrica transversal la dimensión `dim_nivel_estres`, y los resultados del modelado (`vw_modelo_resultados`) como segunda tabla de hechos.
- **Cifras validadas:** cada valor de control del informe coincide con el calculado en SQL sobre MySQL (ver [`tests/pruebas.md`](tests/pruebas.md)).
- **Fuente de datos:** el informe local lee CSV exportados de MySQL. La conexión directa a MySQL de XAMPP no funciona: sin cifrado, Power BI pide el modo SSL `None`, que el conector actual ya no admite.
- **Base de datos en la nube** ([`supabase/`](supabase/README.md)): esquema PostgreSQL `tfm` con las dimensiones, el DWH y los hechos de la capa estrella. La migración se valida sola contra MySQL (las tablas migradas con las mismas filas y 7 de 7 cifras de control; el 17/11/2026, 19 tablas y la vista `vw_fuentes`). En Supabase se corrigieron las tildes de bloques, KPIs y modelos, y «Yes» pasó a «Sí». Una copia del informe se conecta a Supabase con un usuario de solo lectura.
- **Prototipo web** ([`prototipo/`](prototipo/README.md)): las páginas del informe en un HTML con los datos incrustados desde Supabase, una carpeta por versión. La v2 añade una pestaña de arquitectura con los tres diagramas del modelo; de la v3 a la v8 replican las mejoras del Power BI (Explorar con árbol de descomposición e influenciadores, ficha del dataset, tooltip, logos). La v9 enlaza desde la pestaña de arquitectura la documentación de Supabase y tres consultas de datos en vivo (catálogo de datasets, KPIs y mejor modelo por dataset), de solo lectura con la clave pública. La v10 enlaza además este repositorio y el documento de insights (Inicio y pie), la fuente original y la ficha técnica de cada dataset, y el notebook o script de cada paso del recorrido de los datos. La v11 añade la página de calidad del dato y la v12, la final, las páginas Fuentes y DASS-42 y la comparación de algoritmos. Está publicada como servicio web: https://claude.ai/artifact/7DuVNnNh38qLgELbcKAG8b.
- **Documento de insights** ([`docs/entrega3_objetivo3/insights/`](docs/entrega3_objetivo3/insights/README.md)): Word con 9 insights y una sección de calidad y gobierno del dato. Cada uno documenta qué muestra, cómo se encontró en el informe (página, gráfico y filtro), su comprobación dentro de cada dataset para descartar efectos de composición, su implicación y sus cautelas. Los influenciadores clave del propio Power BI confirman varios (por ejemplo, «Rango de edad es <18» multiplica por 1,51 la probabilidad de estrés Alto).
- **Diagramas corregidos** ([`figuras/diagramas/`](figuras/diagramas/README.md)): el modelo v2 tiene 20 tablas (no 19) y `vw_hechos_estres` devuelve 334.318 filas (no 320.318). Los diagramas entregados se conservan aparte.
- **Calidad y gobierno del dato** (refuerzo previo a la memoria): las 49 reglas del notebook 05 y un registro de 17 controles (carga, ETL, migración, seguridad e informe) pasan a tablas del DWH (`dwh_calidad_reglas` y `dwh_calidad_controles`, en MySQL y Supabase), cargadas por `scripts/cargar_calidad_dato.py`. La página **8 Calidad** del informe las muestra por dimensión de calidad (DAMA) junto con la completitud de cada dataset; el Word suma el insight 8 (la edad solo está informada en el 20,7 % de los registros) y una sección que relaciona cada área de gobierno del dato con su evidencia. Quedan como trabajo futuro los roles formales (responsable y custodio de cada fuente), un glosario de negocio único y la monitorización periódica de las reglas.
- **Fuentes, perfil DASS-42 y comparación de modelos** (ampliación previa a la memoria): la vista `vw_fuentes` (en MySQL y Supabase) une el catálogo de datasets con el criterio con que cada variable nativa se lleva a Bajo / Moderado / Alto. El informe suma la página **9 Fuentes** (catálogo y criterios, metadatos del gobierno del dato), la página **10 DASS-42** (depresión, ansiedad y estrés por género, estudios y edad) y, en Modelos, la comparación de los tres algoritmos por AUC y sobreajuste. El Word suma el insight 9: la Regresión Logística queda a menos de 0,015 de AUC del mejor modelo en las 8 fuentes y es la que menos sobreajusta. El repositorio tiene además un archivo de cita (`CITATION.cff`) y una tarea de GitHub Actions que consulta Supabase dos veces por semana para que el plan gratuito no pause el proyecto.

- **Síntesis de la Entrega 3** ([`docs/entrega3_objetivo3/`](docs/entrega3_objetivo3/01_sintesis_entrega3_powerbi.md)): PDF de 11 páginas con el formato de las síntesis anteriores. Explica la arquitectura, los modelos SQL, el Power BI local y en la nube, el diseño del informe, los insights, la analítica avanzada, el servicio web, la calidad y el gobierno del dato, cómo se atiende cada retroalimentación de la tutora y la verificación. Aclara que el `.pbix` de la nube se abre sin credenciales y que las del usuario de solo lectura se dan a la tutora por un canal privado.

### Retroalimentación de la Entrega 3 y rediseño del informe (diciembre de 2026)

La tutora criticó el diseño del informe y pidió centrar el tiro: las pestañas con scroll no eran una buena decisión visual, se veían demasiados datos y había demasiadas pestañas. Propuso dos salidas: enfocar el informe o hacer algo versátil que permitiera explorar sin pasar por tantas pestañas. Se resolvió así:

| Observación de la tutora | Cómo se resolvió |
|---|---|
| Pestañas en las que hay que hacer scroll | Las 5 páginas miden 1280 × 720 y caben enteras en pantalla |
| Demasiadas pestañas | De 11 a 5, una por pregunta: **Resumen**, **Explorador**, **Señales**, **Factores** y **Confianza**. El detalle sale a demanda: la ficha del dataset (*Obtener detalles*), el tooltip del dataset y un tooltip nuevo con la definición y el histórico de cada KPI, que sustituye a la página KPIs |
| Demasiados datos | Pocos objetos por página, con títulos que dicen el hallazgo. El Resumen abre con los 6 KPIs y los 4 hallazgos, cada uno con un botón a la página donde se ve |
| Algo versátil para explorar | El **Explorador**: dos parámetros de campo, «Ver por» (género, edad, estudios, bloque o fuente) y «Medir» (% Alto, % Moderado o registros), cambian la gráfica sin cambiar de página. Debajo, el árbol de descomposición sin «No reportado». Sustituye a Panorama, Demografía y Explorar |
| El diseño no es el mejor | Diseño nuevo: menú lateral con icono por página, cabecera blanca con los logos y la fuente de los datos, y paneles blancos sobre fondo gris liso. Los paneles van dibujados en la imagen de fondo de cada página (`scripts/generar_imagenes.py`), así que no hay bordes dobles |

- **Qué no cambia:** las cifras.
- **Influenciadores clave:** se probaron dentro de Señales, pero allí solo se veían 1 o 2 factores. Tienen página propia, **Factores**, donde se ven 6 sin bajar.
- **Qué quedó fuera del informe:** la matriz género × edad, la página DASS-42, el catálogo de fuentes, la tabla de controles y la comparación de algoritmos. Siguen en el DWH, en el notebook 09 y en el historial de git (rama `entrega3/fuentes-dass-modelos`).
- **En cascada:**
  - prototipo web **v13** con el mismo diseño, **v14** con la página Factores y **v15** con Factores interactivo (pestañas «Elementos influyentes clave» y «Segmentos principales», como en Power BI) y **v16** con el texto de alerta de Depression Student actualizado tras la decisión del grupo («se mantiene con alerta y no se usa como evidencia»), publicados en el mismo enlace;
  - documento de insights **v2**, con las rutas y las capturas de las páginas nuevas ([`figuras/powerbi/v2/`](figuras/powerbi/v2/)), **v3** (09/12), con el recuento «11 datasets públicos (12 ficheros)» de la memoria final, y **v4** (10/12, vigente), con las correcciones de la revisión de la memoria; el entregado no se modifica;
  - el PDF del [informe rediseñado](docs/entrega3_objetivo3/informe_powerbi_TFM_Estres_v2.pdf);
  - la guía de defensa, con el apartado del rediseño.

## Limitaciones conocidas

- Tres tareas de modelado tienen menos de 600 registros, así que sus resultados varían mucho.
- Varias poblaciones no son estudiantiles (jugadores online, Reddit, población general).
- No se usó deep learning, búsqueda de hiperparámetros ni ajuste de umbrales.
- Los modelos son de investigación, no de diagnóstico clínico.
- Depression Student obtiene un AUC de 0,998, lo que indica una posible etiqueta generada por fórmula. Se reporta con cautela; el 05/12/2026 el grupo decidió mantenerlo con alerta y no usarlo como evidencia (ver «Pendiente»).
- 67 respondentes del DASS (0,17 %) sin género informado quedaron como «Otro» en lugar de «No reportado» (efecto de 0,02 puntos en la cobertura demográfica).
- **La regla de calidad B1.3** (cgpa en formato texto-rango, Mental Health Survey) depende de la versión de pandas:
  - Comprueba `dtype == object`. El resultado entregado se generó con pandas 3, donde el texto tiene el tipo `str`, y por eso da 0 de 87 (OK). Con pandas 2 da 87 de 87 (aviso), que es lo correcto.
  - Se mantiene como se entregó, para no cambiar las cifras presentadas. Con la regla bien, el recuento sería 38 OK y 11 avisos, en lugar de 39 y 10, y seguiría sin haber errores.
  - El tratamiento que pide la regla sí se aplicó: el notebook 07 carga cgpa como rango (`cgpa_rango`) y el 09 lo recodifica a ordinal.
  - Trabajo futuro: comprobar `not pd.api.types.is_numeric_dtype(...)` y fijar las versiones de las librerías.

## Pendiente

- Depression Student: decidido el 05/12/2026 mantenerlo incluido con alerta (indicio, no prueba). No se usa como evidencia, el AUC medio y el rango ya se calculan sin él y el KPI 3 se presenta como indicador ilustrativo. Excluirlo, si se confirmara que es sintético, solo requiere un `UPDATE` sobre `dim_dataset`.
- Las tildes y el «Sí» están corregidos en Supabase; el informe local con MySQL los mantiene como en origen.
- Memoria final: [`Memoria_TFM_final_v8.pdf`](docs/memoria_final/Memoria_TFM_final_v8.pdf) (81 páginas, vigente desde el 25/12/2026, con el agente interactivo y el MCP en el apartado 4.4.7 y sin reparto de la defensa por persona). El 10/12/2026 se revisó dentro del grupo (19 correcciones en la v3) y se quitó del cronograma la tutoría de revisión de ese día (v4): no hay entrega intermedia ni retroalimentación de la tutora antes del 14/01/2027, que es la entrega definitiva. La entrega del 14/01/2027 incluye también **la presentación de la defensa**, porque después no hay más entregas. Queda preparar la defensa (26-27/01/2027), que es **presencial, sin opción en remoto**. El 22/12/2026, con las indicaciones de la tutora (sin presentaciones personales, cualquiera responde cualquier pregunta, se evalúa el storytelling), se hicieron la **presentación v2**, contada como una historia con el canvas de data storytelling, y la **guía v2**, con partes de estudio sin dueño y un plan de ensayos. Están en [`docs/memoria_final/`](docs/memoria_final/README.md), explicadas en [`Defensa_v2_presentacion_guia_y_canvas.md`](docs/memoria_final/Defensa_v2_presentacion_guia_y_canvas.md). El 23/12/2026 se añadió el agente interactivo: **memoria final v5**, **presentación v3** (diapositiva 13 con la demo del agente y una más en el anexo) y **guía v3** (capítulo con el guion de la demo y el plan B). El 24/12/2026, tras un barrido de coherencia, se sacaron la **memoria final v6**, la **guía v4** y la **presentación v4**, y después las **guías v5 y v6** (referencias corregidas).
- **Agente interactivo y MCP** ([`mcp/`](mcp/README.md)), desplegado el 23/12/2026 en https://tfm-agente.onrender.com con código de acceso personal.
  - Un estudiante responde la GAD-7 y, si quiere, un cuestionario de redes sociales (modelo SMMH del Objetivo 2), y recibe un nivel orientativo comparado con los datos del TFM. **Es orientación, no diagnóstico.**
  - Desde el 24/12/2026, tras 11 pruebas de uso, la página hace las preguntas (perfil opcional, GAD-7 y formulario de redes) y el servidor calcula con esas respuestas. Así Gemini no puede saltarse preguntas ni copiar mal un valor. Si el cuestionario de redes contradice el perfil, no se calcula (reglas en `mcp/tfm_agente/coherencia.py`, probadas con las 192.000 combinaciones de opciones).
  - El chat usa Gemini en su nivel gratuito, con un aviso de privacidad. El MCP ofrece las cifras oficiales y la misma evaluación.
  - Se mantiene despierto solo los días de la defensa, cada 10 minutos de 7:00 a 21:00, hora de España (tarea `agente-activo.yml`).
  - Si la persona lo acepta, el chat guarda su resultado sin datos identificativos (puntuación, nivel, bandas de perfil y el día) en una tabla aparte de Supabase, que se borra el 28/02/2027.
  - El código del tribunal se revoca el 28/01/2027.
  - Pruebas: [`tests/pruebas.md`](tests/pruebas.md), apartado 7.
- `b4_dass_item` existe en el modelo, pero está vacía: no se cargaron las respuestas por ítem del DASS-42.

---
<!-- relacionado -->
**Relacionado:** [README](README.md) · [Problema y objetivos](investigacion/problema.md) · [Respuesta a la Entrega 1](docs/entrega1_objetivo1/02_respuesta_retroalimentacion_entrega1_v3.md) · [Síntesis ETL y KPIs](docs/entrega2_objetivo2/02_sintesis_entrega2_etl_kpis.md) · [Síntesis del modelado](docs/entrega2_objetivo2/01_sintesis_objetivo2_modelado.md) · [Síntesis de la Entrega 3](docs/entrega3_objetivo3/01_sintesis_entrega3_powerbi.md) · [Guía de Power BI](docs/entrega3_objetivo3/guia_power_bi.md) · [Pruebas](tests/pruebas.md)
