# Documento de insights (Entrega 3)

| Archivo | Qué es |
|---|---|
| `Insights_PowerBI_TFM_Estres.docx` | **Entregable de la Entrega 3**: el documento Word con los insights que pide la rúbrica. Contiene: resumen, método de exploración (con la página Explorar del informe), 9 insights (qué muestran, cómo se encontraron, comprobación, implicación y cautela, con capturas del informe), una sección de calidad y gobierno del dato, limitaciones y un anexo para reproducirlos. Enlaza la versión web interactiva del informe (https://claude.ai/artifact/7DuVNnNh38qLgELbcKAG8b) |
| `generar_insights.js` | Genera el `.docx` con la librería `docx` de Node. Solo hace falta si cambian las cifras o el texto |
| [`v4/Insights_PowerBI_TFM_Estres_v4.docx`](v4/Insights_PowerBI_TFM_Estres_v4.docx) | **Versión 4, vigente** (10/12/2026): la versión 3 con las correcciones de la memoria final v3. La variación de la búsqueda de tratamiento por nivel de estrés es de 1,1 puntos sin antecedentes y de 1,4 con ellos; se usa «exactitud» en lugar de «accuracy»; no se cita la rúbrica; los influenciadores hablan del bloque de percepción emocional; y en Dreaddit gana un híbrido con Regresión Logística. Mismas cifras y capturas |
| [`v4/generar_insights.js`](v4/generar_insights.js) | Genera la versión 4 |
| [`v3/Insights_PowerBI_TFM_Estres_v3.docx`](v3/Insights_PowerBI_TFM_Estres_v3.docx) | **Versión 3** (se conserva sin cambios) (09/12/2026): la versión 2 con el recuento de fuentes de la memoria final, «11 datasets públicos (12 ficheros, porque Dreaddit trae uno de entrenamiento y otro de prueba)»; las reglas de calidad se evaluaron sobre los 12 ficheros. Mismos insights, cifras y capturas |
| [`v3/generar_insights.js`](v3/generar_insights.js) | Genera la versión 3 |
| [`v2/Insights_PowerBI_TFM_Estres_v2.docx`](v2/Insights_PowerBI_TFM_Estres_v2.docx) | **Versión 2** (se conserva sin cambios) (diciembre de 2026), con el informe rediseñado tras la retroalimentación de la Entrega 3: los mismos 9 insights y las mismas cifras, con las capturas y las rutas de las 5 páginas nuevas (Resumen, Explorador, Señales, Factores y Confianza). Los insights 2, 3 y 6 citan los influenciadores clave de la página Factores. La versión entregada no se modifica |
| [`v2/generar_insights.js`](v2/generar_insights.js) | Genera la versión 2 |

Los 9 insights:
1. Buscar ayuda depende de los antecedentes familiares, no del nivel de estrés.
2. Las mujeres reportan más estrés que los hombres en casi todas las fuentes.
3. El estrés Alto disminuye con la edad.
4. A más nivel educativo, menos estrés Alto y severo.
5. El lenguaje delata el estrés, sobre todo fuera de los foros de ansiedad.
6. El porcentaje global lo marca una sola fuente: se comparan tendencias, no niveles.
7. La señal predictiva es real pero moderada, y dos fuentes exigen cautela.
8. Los datos de origen son de buena calidad, pero la completitud demográfica limita los cruces.
9. Un modelo simple basta: la Regresión Logística iguala a los algoritmos complejos sin sobreajustar.

Todas las cifras se comprobaron con los datos del informe (Supabase), también dentro de cada dataset para descartar efectos de composición.

## Regenerarlo

Con Node y la librería `docx` instalada (`npm install docx`), desde esta carpeta:

```
node generar_insights.js ../../../figuras/powerbi Insights_PowerBI_TFM_Estres.docx
```

Las capturas (las 11 páginas, `figuras/powerbi/p0_inicio.png` … `p10_dass.png`) salen del PDF del informe entregado ([`../informe_powerbi_TFM_Estres.pdf`](../informe_powerbi_TFM_Estres.pdf)), con la ruta de ejemplo desplegada en Explorar. Al abrir el `.docx` en Word, si el índice aparece vacío: clic derecho → *Actualizar campos*.

---
<!-- relacionado -->
**Relacionado:** [README](../../../README.md) · [Guía de Power BI](../guia_power_bi.md) · [Seguimiento](../../../SEGUIMIENTO.md) · [Prototipo web](../../../prototipo/README.md)

La versión 2 se genera igual, con las capturas del informe rediseñado (`figuras/powerbi/v2`, sacadas de [`../informe_powerbi_TFM_Estres_v2.pdf`](../informe_powerbi_TFM_Estres_v2.pdf)):

```
node v2/generar_insights.js ../../../figuras/powerbi/v2 v2/Insights_PowerBI_TFM_Estres_v2.docx
```
