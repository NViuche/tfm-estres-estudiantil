# Cifras oficiales del proyecto

Las mismas que la chuleta de la guía de defensa (`Entrega/Memoria/Guia/Guia_Defensa_TFM_v8.pdf`, anexo A, incluidas la fila del coste del proyecto y las tres del agente interactivo), comprobadas contra la base de datos y los Power BI el 23/11/2026 y revisadas el 06/12/2026 (rediseño del Power BI, AUC del DWH y KPI 3 ilustrativo). Usad siempre estas cifras, con los mismos redondeos y la coma decimal.

| Ámbito | Cifra | Qué es |
|---|---|---|
| Datos | 11 datasets · 12 ficheros · 4 bloques | Dreaddit tiene un fichero de entrenamiento y otro de prueba |
| Datos | 334.318 · 319.318 | Registros cargados · registros de las 9 fuentes reales (incluidos en el modelado) |
| Datos | 3 sintéticos (15.000 registros) | Student Habits, Social Media/Sleep y Mental Health Lifestyle: solo capa descriptiva |
| Calidad | 49 reglas: 39 OK, 10 avisos, 0 errores | Reglas de calidad del dato. Cifra oficial; ver la limitación de la regla B1.3 en `memoria-final-y-defensa.md` (serían 38 OK y 11 avisos) |
| Calidad | 17 controles: 14 OK, 3 avisos | Carga, ETL, migración, seguridad e informe |
| Calidad | Género 95,6 % · edad 20,7 % · estudios 15,3 % | Completitud de las dimensiones |
| Modelo | 20 tablas (8 dimensiones + 12 hechos) | Modelo relacional v2 en MySQL |
| Modelo | 6 vistas en estrella | Capa de consumo para Power BI |
| Modelo | 19 tablas + 8 vistas | Esquema `tfm` en Supabase. La validación con MySQL compara **20 objetos**: las 19 tablas más la vista `vw_fuentes` (20 de 20 coinciden en número de filas). Las otras 7 vistas se construyen sobre esas tablas |
| Modelo | 7.446 | Mujeres de 18-25 años con estrés Alto, en 7 fuentes (prueba de las dimensiones conformes) |
| KPIs | 33,68 % · 2,89 · 72,69 % · 49,41 % · 2,58 · 17,01 % | Estrés Alto · brecha de ansiedad por género · riesgo crítico · búsqueda de tratamiento · poder discriminante LIWC · cobertura demográfica. El KPI 3 (riesgo crítico, 72,69 %) sale de Depression Student y se presenta como **indicador ilustrativo**, no como evidencia (decisión del grupo del 05/12/2026) |
| EDA | r = 0,71 · 0,59 · 0,42 | Aislamiento–depresión · preocupación · comparación social |
| EDA | 72,4 % frente a 35,1 % | Tratamiento con y sin antecedentes familiares (estudiantes del Mental Health Dataset). Es la cifra oficial |
| Calidad | 175.284 filas idénticas (67 %) · sin ellas, 65,7 % frente a 36,6 % | Duplicados exactos del Mental Health Dataset, que se conservan (sin identificador ni fecha). Prueba de robustez: sin ellos quedan 17.988 estudiantes; la brecha por antecedentes baja a unos 29 puntos y el tratamiento frente al estrés sigue plano (47-50 %) |
| Modelos | 8 tareas · AUC 0,73-0,84 · media 0,786 | El rango es el del mejor modelo en las 7 fuentes con señal real (todas menos Depression Student). La media excluye las 2 fuentes con alerta: Depression Student (0,998) y Academic Stress (0,729; n = 140, su accuracy no supera al baseline). Sin las dos, el rango sería 0,76-0,84 |
| Modelos | 0,838 · 0,82 · 0,998 | NLP híbrido · NLP solo texto · Depression Student (alerta) |
| Modelos | AUC por fuente: Dreaddit 0,838 · SMMH 0,797 · MH Survey 0,785 · Mental Health Dataset 0,770 · Anxiety 0,765 · DASS-42 0,763 · Academic Stress 0,729 | Mejor modelo de cada fuente, de `dwh_modelo_resultados`: los que muestran Power BI y la web y los que usan la guía y la memoria. **Citad siempre estos.** La síntesis del modelado entregada en el Objetivo 2 trae otros en la tercera cifra decimal (SMMH 0,793, MH Survey 0,789, Academic Stress 0,730), de una ejecución anterior; no se modifica porque ya está entregada |
| Power BI | 5 páginas + 3 ocultas · 20 tablas · 56 medidas | Informe rediseñado tras la Entrega 3 (diciembre de 2026). Las 20 tablas son las 18 del modelo más los 2 parámetros de campo del Explorador; Power BI Desktop cuenta además 3 tablas de fechas automáticas. La versión entregada tenía 11 páginas + 2 ocultas, 18 tablas, 18 relaciones y 53 medidas |
| Insights | 9 · 81,8 % | Insights del documento · peso de la mayor fuente |
| API pública | 12 · 6 · 8 · 49 filas | Vistas `tfm_datasets`, `tfm_kpis`, `tfm_modelos` y `tfm_calidad` |
| Proyecto | 1.250 horas · 16.460 € | Horas estimadas (10 ECTS × 25 h × 5 personas) y coste a 13,17 €/hora |
| Agente | 0-4 Bajo · 5-9 Moderado · 10-21 Alto | Cortes de la GAD-7 en el constructo común (máximo 21 puntos) |
| Agente | 13.464 · AUC 0,797 · n = 481 | Respuestas de la fuente GAD-7 · modelo SMMH (Random Forest) del segundo indicador |
| Agente | 9 herramientas · 58 pruebas · 0 € | Herramientas de solo lectura del MCP (el chat añade `guardar_resultado`, que escribe solo con consentimiento) · pruebas automáticas · coste |

## Influenciadores clave (página Factores, con «Alto» elegido)

No reportado 1,70x · Percepción emocional 1,68x · Otro 1,66x · menores de 18 años 1,51x.
