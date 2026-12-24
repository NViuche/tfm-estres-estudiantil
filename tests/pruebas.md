# Pruebas y validación

Las pruebas del análisis son **comprobaciones sobre los datos, sobre la carga en MySQL, sobre el informe de Power BI y sobre la migración a Supabase**. El agente interactivo y el MCP de `mcp/` son la única parte con tests unitarios (apartado 7).

## 1. Reglas de calidad del dato (antes de la carga)

Notebook: [`notebooks/05_reglas_calidad_dato.ipynb`](../notebooks/05_reglas_calidad_dato.ipynb). Se evalúan 49 reglas sobre los 12 datasets originales (nombres de columna, nulos en el target, rangos válidos, duplicados, etc.).

**Resultado: 39 OK · 10 AVISO · 0 ERROR.** Los avisos no bloquean la carga; cada uno lleva su acción de tratamiento.

## 2. Validación de la carga (después de la ingesta)

Notebook: [`notebooks/07b_validacion_carga_datos.ipynb`](../notebooks/07b_validacion_carga_datos.ipynb). Abre la base de datos en modo solo lectura y cada comprobación termina en **OK** o **FALLA**.

| Bloque | Qué comprueba |
|---|---|
| Objetos | Existen las 11 tablas de hechos, las 7 dimensiones y las 6 vistas de la estrella |
| Filas por tabla | Cada tabla tiene exactamente las filas cargadas (suman 334.318) |
| Estrella | Los 12 datasets aparecen en `vw_hechos_estres`; las 9 fuentes incluidas suman 319.318 registros |
| Integridad | Sin claves naturales repetidas ni claves nulas o huérfanas hacia las dimensiones |
| Calidad | Reglas aplicadas en la ingesta: textos corruptos de Dreaddit excluidos, edades del DASS en 13–90 |
| Filtro global | «Mujeres de 18–25 con estrés Alto» reproduce los 7.446 casos de la verificación de la carga |

El notebook de ETL (`08_etl_transformaciones_kpis.ipynb`) añade dos controles: 14 relaciones hecho-dimensión con 0 claves huérfanas, y el cuadre 334.318 − 15.000 sintéticos = 319.318.

**Limitación conocida:** 67 de los 39.767 respondentes del DASS (0,17 %) no contestaron el género y quedaron como «Otro» en lugar de «No reportado» (efecto de 0,02 puntos en la cobertura demográfica).

## 3. Validación del informe de Power BI

Comprobaciones hechas antes de dar por bueno el informe ([`powerbi/`](../powerbi/)):

| Comprobación | Resultado |
|---|---|
| Exportación MySQL → CSV (`scripts/exportar_mysql_cli.py`) | 18 objetos; filas idénticas a MySQL; ningún nulo exportado como texto «NULL» |
| Columnas del modelo semántico frente a las cabeceras de los CSV | Coinciden en las 18 tablas (17/11/2026) |
| Modelo TMDL cargado con la biblioteca de Power BI Desktop | Sin errores: 53 medidas, sin conflictos de nombres ni referencias DAX rotas |
| Campos usados por los objetos visuales de las 13 páginas (informe local y de Supabase) | Todos existen en el modelo, incluidas las columnas calculadas `vw_hechos_estres[nivel_estres]` y `vw_modelo_resultados[familia]` |
| Posición de los objetos visuales | Todos caben en su página (1280 × 720; Modelos 1280 × 1230; Explorar 1280 × 1000; Calidad 1280 × 1450; Fuentes 1280 × 990; tooltip 320 × 240) |
| Revisión en Power BI Desktop | Validado: menú de 11 botones en una línea y sin páginas ocultas, logos, tooltip de página, *Obtener detalles* con botón Volver, filtros sincronizados, árbol de descomposición e influenciadores clave; tablas de Fuentes y nota de Modelos sin barras de desplazamiento (PDF del 17/11/2026) |
| KPIs de la página Inicio frente a `dwh_kpi_resultados` | Coinciden con la última ejecución; las 3 ejecuciones guardadas dan los mismos valores |
| Página 8 (Calidad) frente a SQL sobre Supabase y MySQL | 49 reglas (39 OK, 10 avisos, 0 errores) y 17 controles (14 OK, 3 avisos) en las dos bases, sin claves huérfanas hacia `dim_dataset`; completitud de los 12 datasets: género 95,6 %, edad 20,7 %, nivel educativo 15,3 % y nivel de estrés 100 % |
| Tablas de calidad por las dos vías (`cargar_calidad_dato.py` y exportación desde MySQL) | Mismo contenido; solo cambia el formato decimal |

Valores de control, sin filtros, en el informe y en SQL sobre MySQL:

| Medida | Valor |
|---|---|
| Registros (9 fuentes incluidas) | 319.318 |
| % Estrés Alto | 33,7 % |
| Cobertura demográfica | 17,0 % |
| Brecha de género en ansiedad (DASS) | 2,89 |
| % Búsqueda de tratamiento | 49,4 % |
| AUC medio del mejor modelo, sin alertas | 0,786 |
| Datasets con alerta | 2 |
| Reglas de calidad superadas | 39 de 49 (79,6 %) |
| Controles de validación superados | 14 de 17 |
| Datasets en Fuentes (incluidos / sintéticos) · columnas originales | 12 (9 / 3) · 576 |
| DASS-42, 18-25 años: depresión · ansiedad · estrés medios | 35,0 · 30,4 · 35,2 (23.039 respondentes; 35,5 % con estrés severo) |
| DASS-42, 18-25 años: ansiedad y estrés, mujeres frente a hombres | 31,0 frente a 28,1 · 35,7 frente a 32,8 |
| DASS-42: estrés Alto por edad (<18 → >50) | 48,3 % → 35,5 % → 30,0 % → 26,1 % → 18,0 % |
| Comparación de algoritmos | Regresión Logística a menos de 0,015 de AUC del mejor en las 8 fuentes; menor sobreajuste en 7 de 8 |

## 4. Validación de la migración a Supabase

`supabase/scripts/migrar_mysql_a_supabase.py` compara Supabase con MySQL al terminar cada migración (05/11/2026):

| Comprobación | Resultado |
|---|---|
| Filas por tabla (17 tablas, incluida `hechos_estres` con 334.318) | 17 de 17 coinciden con MySQL |
| Cifras de control calculadas con SQL en las dos bases | 7 de 7 iguales: 319.318 registros, 33,68 % de estrés Alto, 17,0 % de cobertura, 49,41 % de tratamiento, 3.549 posts, AUC 0,786 y 2 datasets con alerta |
| Usuario `tfm_lector` (`probar_lector.py`) | Lee el esquema `tfm`; la escritura queda bloqueada |
| Correcciones de texto | Bloques, KPIs y modelos con tildes; antecedentes familiares «No / Sí» |
| Informe de Power BI conectado a Supabase | Mismos valores de control que el informe local |
| Prototipo web construido desde Supabase | Mismas cifras que el informe (319.318 registros, 33,7 % de estrés Alto) |
| Filas por tabla tras la calidad del dato y `vw_fuentes` (17/11/2026, leídas con `tfm_lector`) | 19 tablas y la vista `vw_fuentes`: 20 de 20 coinciden con MySQL |
| Cifras de control en Supabase (19/11/2026, leídas con `tfm_lector`) | 19 tablas y 8 vistas en `tfm`; 334.318 hechos, 319.318 incluidos, 33,68 % de estrés Alto, 49 reglas y 12 fuentes; el lector no puede crear tablas; comparadas con MySQL, 20 de 20 tablas y vistas con las mismas filas |
| Tarea programada `supabase-activo.yml` | Ejecución manual del 17/11/2026 y primera automática (jueves 19/11/2026) correctas |
| Influenciadores clave del prototipo frente a Power BI | Mismo orden de factores (No reportado, Percepción emocional, Otro, <18, Hábitos digitales); valores algo menores porque Power BI aplica su propio modelo |
| Ruta de ejemplo del árbol (prototipo frente al PDF entregado) | Mismas cifras en cada nivel: 34,1 % → 39,0 % → 37,6 % → 40,4 / 35,8 / 35,2 / 35,0 % |
| API de lectura pública (`publicar_api_lectura.py`, 11/11/2026; repetida el 17/11/2026 y el 19/11/2026) | `tfm_datasets`, `tfm_kpis`, `tfm_modelos` y `tfm_calidad` responden con 12, 6, 8 y 49 filas; crear, modificar o borrar por la API da error; la clave pública no accede al esquema `tfm` ni a sus tablas |

## 5. Revisión general del repositorio

Comprobaciones hechas sobre el repositorio antes de cerrar la Entrega 3 (11/11/2026; repetidas el 17/11/2026 tras añadir las páginas Fuentes y DASS-42 y el 19/11/2026 tras añadir la síntesis):

| Comprobación | Resultado |
|---|---|
| Los dos modelos TMDL (`powerbi/` y `supabase/powerbi/`) cargados con la biblioteca de Power BI | Sin errores: 21 tablas, 20 relaciones, 53 medidas y las columnas calculadas `nivel_estres` y `familia` |
| Campos y posición de los objetos visuales en los dos informes | Todos existen en el modelo y caben en su página |
| Scripts de Python (31) y ficheros JSON de los dos informes (254) | Compilan y se leen sin errores |
| Prototipo final (`prototipo/v12`) | JavaScript válido; los tres bloques de datos incrustados (datos, imágenes y arquitectura) se leen bien; las rutas del repositorio que enlaza existen y los 9 datasets de la ficha tienen su fuente |
| Imágenes del informe regeneradas con `scripts/generar_imagenes.py` | Idénticas a las del repositorio |
| Enlaces relativos entre los documentos Markdown | 162 enlaces, ninguno roto |
| Usuario `tfm_lector` en Supabase | Lee bloques, KPIs, antecedentes y modelos con tildes; la escritura sigue bloqueada |
| Ficheros que no deben subirse (CSV, `.env`, `.pbix`, caché de Power BI) y credenciales | Ninguno en el repositorio; los scripts leen las credenciales del `.env` local y los parámetros de conexión llevan valores de ejemplo |

## 6. Validación del informe rediseñado (diciembre de 2026)

Tras la retroalimentación de la Entrega 3, el informe pasó a 5 páginas + 3 ocultas, con menú lateral y paneles dibujados en el fondo. Comprobaciones:

| Comprobación | Resultado |
|---|---|
| Modelo TMDL cargado con la biblioteca de Power BI Desktop | Sin errores: 23 tablas (20 más las 3 de fechas automáticas, incluidos los parámetros de campo «Ver por» y «Medir») y 56 medidas |
| Campos y posición de los objetos visuales en los dos informes (local y Supabase) | Todos existen en el modelo y caben en su página (1280 × 720; tooltip del dataset 320 × 240; tooltip del KPI 400 × 300) |
| Revisión en Power BI Desktop (PDF del 05/12/2026) | Validado por el equipo: las 5 páginas sin scroll (en Factores, 6 influenciadores sin bajar), el menú lateral y los botones llevan a su página, la ficha del dataset se abre con *Obtener detalles* y los dos tooltips se ven completos |
| Cifras de los PDF local y de Supabase | 33,68 % de estrés Alto, 319.318 y 334.318 registros, KPIs 2,89 · 72,69 % · 49,41 % · 2,58 · 17,01 %, 49 reglas (10 avisos, 0 errores) y completitud de género 95,6 %, edad 20,7 % y estudios 15,3 %: iguales que en la versión entregada |
| Los dos `.pbix` de entrega | Abren en la página Resumen |
| Prototipo web v15 | Las 5 páginas (con Factores interactivo: factores con su gráfica y segmentos de 44,6 % y 40,0 %, frente al 44,5 % y el 41,2 % de Power BI), la ficha del dataset y la pestaña Arquitectura se ven bien en Edge, en modo claro y oscuro; las direcciones antiguas (`#panorama`…) llevan a la página que las sustituye; solo lleva la clave pública de Supabase |
| Alerta de Depression Student (06/12/2026) | Texto nuevo en las 4 filas de `dwh_modelo_resultados`, en MySQL y en Supabase (0 filas con el texto anterior); CSV del Power BI local exportados de nuevo; MySQL y Supabase siguen coincidiendo en 20 de 20 tablas y vistas |
| Prototipo web v16 | Reconstruido desde Supabase (304 celdas, 319.318 registros, 33,7 % de estrés Alto); la tabla de modelos de Señales muestra el texto nuevo de la alerta |
| Presentación de la defensa | El .pptx (30 diapositivas) se exportó a PDF con PowerPoint y se revisaron todas: sin textos cortados ni solapados, y las cifras coinciden con la chuleta de la guía |

## 7. Validación del agente interactivo y del MCP (diciembre de 2026)

Código: [`mcp/`](../mcp/README.md). Servicio: https://tfm-agente.onrender.com. Direcciones y forma de comprobarlo: [`mcp/enlaces_agente_mcp.md`](../mcp/enlaces_agente_mcp.md).

**Tests unitarios** (`mcp/tests/`, con `python -m unittest discover -s tests` desde `mcp/`). Resultado del 24/12/2026: **58 tests OK** (35 el 23/12). Se omite 1: la equivalencia con el notebook 09, que necesita el CSV de SMMH (`TFM_SMMH_CSV`). En local dio las mismas probabilidades en las 470 filas.

| Archivo | Qué comprueba |
|---|---|
| `test_cifras.py` | Formato español (coma decimal, punto de millar, ROUND_HALF_UP) y las cifras oficiales: 33,68 %, 319.318, AUC 0,765 de Anxiety, 49 reglas y 17 controles |
| `test_evaluacion.py` | Cortes de la GAD-7 (0-4, 5-9, 10-21), respuestas no válidas, comparación con la fuente GAD-7 (13.464 respuestas, 17,47 % Alto, percentil 69,2 % con 7 puntos), aviso de fuente mayoritariamente masculina y validación del cuestionario SMMH |
| `test_coherencia.py` | Las reglas de coherencia entre el perfil y el cuestionario de redes en las **192.000 combinaciones** de opciones de la página, comparadas con una versión de referencia. Comprueba también que lo que rellena la página nunca deje el formulario sin ninguna edad válida |
| `test_agente.py` | Bucle del agente con un Gemini simulado: llamadas a herramientas, `thoughtSignature` intacta, números en coma flotante, bloqueo por seguridad, protocolo de crisis (024 y 112), historial manipulado y falta de clave. API: `/salud`, 401 sin código, 503 sin Gemini sin revelar nombres de variables, MCP remoto con 9 herramientas |

**Prueba real con Gemini** (`mcp/tests/probar_chat_real.py`), adaptada el 24/12/2026 a la página que pasa los cuestionarios:
- 10 puntos con el perfil Femenino, 18-25 y Grado dan nivel Alto «con tu perfil»;
- el formulario de redes da una probabilidad;
- al responder «No», no se guarda nada;
- 55 años con un perfil de 18-25 no da resultado;
- un mensaje de crisis activa el protocolo.

**Simulación completa del 24/12/2026** (sin Gemini y sin escribir en Supabase):
- los valores de los desplegables coinciden con los del servidor;
- los 96 perfiles: ninguno deja el formulario de redes sin salida;
- las 16.384 combinaciones de respuestas de la GAD-7, más 92 perfiles comparados contra Supabase;
- 5.400 combinaciones del cuestionario de redes contra el modelo;
- el guardado con los 96 perfiles.

Encontró dos fallos, ya corregidos y fijados con tests:
- con «Secundaria o menos» y 26 años o más, la ocupación que se rellenaba chocaba con las reglas;
- con perfiles sin respuestas en la fuente GAD-7 no había percentil: ahora se compara con toda la fuente y se dice.

**Comprobación del servicio en Render** (23/12/2026, desplegado desde `main`): todo OK.

| Comprobación | Resultado |
|---|---|
| `/salud` | `ok`, chat configurado, 6 códigos de acceso |
| `/salud?completo=1` (con código; sin él, 401) | Supabase 319.318 y modelo SMMH cargado |
| `/chat` y `/mcp` sin código | 401 |
| MCP `tools/list` con código | 9 herramientas |
| `kpis` y respuesta del chat | 33,68 % de estrés Alto |

Si se supera el límite por minuto del nivel gratuito, el chat pasa solo a un modelo de reserva de Gemini.

## Detalle de las 49 reglas

| Dataset | Regla | Evaluados | Incumplen | % incumplen | Estado | Accion |
|---|---|---|---|---|---|---|
| B1.1 AcademicStress | R1: columnas sin espacios sobrantes en el nombre | 9 | 0 | 0.0 | OK | strip() aplicado a los nombres al cargar |
| B1.1 AcademicStress | R2: indice de estres nulo | 140 | 0 | 0.0 | OK | Excluir registro del analisis del target |
| B1.1 AcademicStress | R3: indice de estres fuera de rango [1,5] | 140 | 0 | 0.0 | OK | Ninguna necesaria si 0 |
| B1.1 AcademicStress | R4: registros duplicados completos | 140 | 0 | 0.0 | OK | Eliminar duplicados si aparecen |
| B1.2 Anxiety | R1: GAD_T nulo | 13464 | 0 | 0.0 | OK | Excluir del analisis de ansiedad |
| B1.2 Anxiety | R2: GAD_T fuera de rango [0,21] | 13464 | 0 | 0.0 | OK | Revisar calculo de la escala si >0 |
| B1.2 Anxiety | R3: Edad fuera de rango plausible [13,90] | 13464 | 0 | 0.0 | OK | Filtrar registros fuera de rango |
| B1.2 Anxiety | R4: Horas de juego semanales imposibles (>112) | 13434 | 10 | 0.07 | AVISO | Tratar como atipico/captura erronea (winsorizar o excluir) |
| B1.2 Anxiety | R5: Work nulo (impide filtrar estudiantes) | 13464 | 38 | 0.28 | AVISO | Los nulos quedan fuera del subset estudiantil |
| B1.3 MHSurvey | R: depression nulo | 87 | 0 | 0.0 | OK | Excluir del analisis si aparece |
| B1.3 MHSurvey | R: depression fuera de rango [1,5] | 87 | 0 | 0.0 | OK | Revisar codificacion si >0 |
| B1.3 MHSurvey | R: anxiety nulo | 87 | 0 | 0.0 | OK | Excluir del analisis si aparece |
| B1.3 MHSurvey | R: anxiety fuera de rango [1,5] | 87 | 0 | 0.0 | OK | Revisar codificacion si >0 |
| B1.3 MHSurvey | R: cgpa en formato texto-rango (no numerico) | 87 | 0 | 0.0 | OK | Recodificar a ordinal antes del modelado (Objetivo 2) |
| B1.4 StudentHabits | R1: parental_education_level nulo | 1000 | 91 | 9.1 | AVISO | Imputar por moda o excluir columna en el modelado |
| B1.4 StudentHabits | R2: exam_score fuera de rango [0,100] | 1000 | 0 | 0.0 | OK | Recortar a [0,100] si >0 |
| B1.4 StudentHabits | R3: suma de horas diarias imposible (>24h) | 1000 | 0 | 0.0 | OK | Marcar como inconsistencia de captura |
| B1.4 StudentHabits | R4: student_id duplicado | 1000 | 0 | 0.0 | OK | Debe ser clave unica (PK) |
| B2.1 SocialMedia | R1: user_id duplicado | 11000 | 0 | 0.0 | OK | Debe ser clave unica (PK) |
| B2.1 SocialMedia | R2: stress_level fuera del dominio {Low,Medium,High} | 11000 | 0 | 0.0 | OK | Revisar codificacion si >0 |
| B2.1 SocialMedia | R3: horas de pantalla fuera de rango [0,24] | 11000 | 0 | 0.0 | OK | Recortar o excluir si >0 |
| B2.1 SocialMedia | R4: sleep_hours fuera de rango [0,24] | 11000 | 0 | 0.0 | OK | Recortar o excluir si >0 |
| B2.2 SMMH | R: '9. How often do you find yourself using ...' fuera de escala Likert [1,5] | 481 | 0 | 0.0 | OK | Revisar codificacion si >0 |
| B2.2 SMMH | R: '10. How often do you get distracted by S...' fuera de escala Likert [1,5] | 481 | 0 | 0.0 | OK | Revisar codificacion si >0 |
| B2.2 SMMH | R: '11. Do you feel restless if you haven't ...' fuera de escala Likert [1,5] | 481 | 0 | 0.0 | OK | Revisar codificacion si >0 |
| B2.2 SMMH | R: edad no numerica o nula | 481 | 0 | 0.0 | OK | Excluir de analisis por edad |
| B2.3 Lifestyle | R1: Mental Health Condition nulo (NaN semantico) | 3000 | 595 | 19.83 | AVISO | Recodificar NaN -> 'Ninguna' (ausencia de diagnostico) |
| B2.3 Lifestyle | R2: Stress Level fuera del dominio {Low,Moderate,High} | 3000 | 0 | 0.0 | OK | Revisar codificacion si >0 |
| B2.3 Lifestyle | R3: Sleep Hours fuera de rango [0,24] | 3000 | 0 | 0.0 | OK | Recortar o excluir si >0 |
| B3.1 Dreaddit | R1: texto vacio o nulo (train) | 2838 | 0 | 0.0 | OK | Excluir del corpus NLP |
| B3.1 Dreaddit | R2: label fuera del dominio {0,1} (train) | 2838 | 0 | 0.0 | OK | Revisar etiquetado si >0 |
| B3.1 Dreaddit | R3: id duplicado (train) | 2838 | 0 | 0.0 | OK | Debe ser clave unica (PK) |
| B3.1 Dreaddit | R4: solapamiento de ids entre train y test | 715 | 0 | 0.0 | OK | Garantiza evaluacion sin fuga de datos (data leakage) |
| B3.1 Dreaddit | R5: train y test con distinto CONJUNTO de columnas | 1 | 0 | 0.0 | OK | Ambas particiones deben compartir esquema |
| B3.1 Dreaddit | R6: train y test con distinto ORDEN de columnas | 1 | 1 | 100.0 | AVISO | Mismo conjunto, distinto orden: alinear por nombre (pandas) o reordenar test con tr.columns antes de modelar |
| B3.1 Dreaddit | R7: texto = artefacto de Excel ('#NAME?', etc.) en train | 2838 | 4 | 0.14 | AVISO | Excluir del corpus NLP: son celdas corruptas de la fuente original |
| B3.1 Dreaddit | R8: texto = artefacto de Excel en test | 715 | 0 | 0.0 | OK | Excluir del corpus NLP |
| B3.2 DepressionStudent | R1: Depression fuera del dominio {Yes,No} | 502 | 0 | 0.0 | OK | Revisar codificacion si >0 |
| B3.2 DepressionStudent | R2: Academic Pressure fuera de rango [1,5] | 502 | 0 | 0.0 | OK | Revisar escala si >0 |
| B3.2 DepressionStudent | R3: Edad fuera de rango estudiantil [15,60] | 502 | 0 | 0.0 | OK | Revisar registros fuera de rango |
| B3.2 DepressionStudent | R4: registros duplicados completos | 502 | 0 | 0.0 | OK | Eliminar si aparecen |
| B4.1 DASS | R1: edad fuera de rango plausible [13,90] | 39775 | 8 | 0.02 | AVISO | Filtrar (valores tipo '1998' son anos de nacimiento mal capturados) |
| B4.1 DASS | R2: items DASS fuera de escala [1,4] (42 columnas) | 39775 | 0 | 0.0 | OK | Revisar registro completo si >0 |
| B4.1 DASS | R3: marca palabras inexistentes (VCL6/9/12) - validez dudosa | 39775 | 5192 | 13.05 | AVISO | Opcional: excluir o sensibilizar el analisis (control del codebook) |
| B4.1 DASS | R4: genero fuera del dominio {1,2,3} | 39775 | 67 | 0.17 | AVISO | Tratar como no informado |
| B4.2 MentalHealth | R1: columna duplicada SocialWeakness.1 == SocialWeakness | 1 | 0 | 0.0 | OK | Eliminar SocialWeakness.1 (duplicado exacto verificado) |
| B4.2 MentalHealth | R2: SelfEmployed nulo | 261328 | 4356 | 1.67 | AVISO | Imputar 'No' o categoria 'Desconocido' |
| B4.2 MentalHealth | R3: Treatment fuera del dominio {Yes,No} | 261328 | 0 | 0.0 | OK | Revisar si >0 |
| B4.2 MentalHealth | R4: Occupation fuera del dominio esperado | 261328 | 0 | 0.0 | OK | Revisar categorias nuevas si >0 |

---
<!-- relacionado -->
**Relacionado:** [README](../README.md) · [Seguimiento](../SEGUIMIENTO.md) · [Resultados del modelado](../resultados/README.md) · [Diccionario de datos](../docs/entrega1_objetivo1/03_diccionario_de_datos.md) · [Guía de Power BI](../docs/entrega3_objetivo3/guia_power_bi.md)
