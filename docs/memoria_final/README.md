# Memoria final y defensa

Material de trabajo del grupo para la fase final del TFM, después de la Entrega 3: la memoria (unas 50 páginas, estructura A–H de la guía del TFM) y la defensa (25 minutos de presentación y 15 de preguntas).

| Archivo | Qué es |
|---|---|
| [`Indice_Memoria_TFM.docx`](Indice_Memoria_TFM.docx) | Índice de trabajo de la memoria (A4 horizontal, 7 páginas). Para cada apartado: qué debe contener, de qué documento sale, si se reutiliza, se adapta o se redacta, las páginas estimadas (50,5 en total) y el responsable. Incluye los anexos, las decisiones pendientes, las cifras de referencia, la bibliografía candidata y notas para la defensa |
| [`Plantilla_Memoria_TFM.docx`](Plantilla_Memoria_TFM.docx) | Plantilla de Word de la memoria final (23 páginas): estructura A–H con todos los apartados del índice, estilos comunes (Times New Roman 12, interlineado 1,5, títulos en Arial), índices automáticos de contenido, figuras y tablas, y bibliografía en APA 7. Cada apartado trae en gris qué va, de dónde sale y su extensión orientativa; esas indicaciones se borran antes de entregar |
| [`Memoria_TFM_final_v2.pdf`](Memoria_TFM_final_v2.pdf) ([Word](Memoria_TFM_final_v2.docx)) | **Memoria final, v2 (vigente)** (09/12/2026, 76 páginas; cuerpo de 50): el contenido de la v5 sin la página de notas del borrador, con el hito del 10/12 del cronograma como «Tutoría de revisión de la memoria». Es la que se sube al campus el 10/12 |
| [`Memoria_TFM_final.docx`](Memoria_TFM_final.docx) | **Memoria final** (se conserva sin cambios) (09/12/2026): el contenido de la v5 sin la página de notas |
| [`Memoria_TFM_borrador_v5.docx`](Memoria_TFM_borrador_v5.docx) | **Borrador de la memoria final, v5** (se conserva sin cambios) (07/12/2026, 77 páginas con anexos; cuerpo de 50): la v4 con la figura de arquitectura actualizada (`recursos/figuras/arquitectura_memoria.png`, generada con `arquitectura_memoria.py`: 11 datasets en 12 ficheros, servicio web v16, consulta diaria a Supabase; la figura de la Entrega 3 se conserva) y el patrón 2 en lenguaje no causal. |
| [`Memoria_TFM_borrador_v4.docx`](Memoria_TFM_borrador_v4.docx) | **Borrador de la memoria final, v4** (se conserva sin cambios) (07/12/2026, 77 páginas con anexos; cuerpo de 50): la v3 con tres aclaraciones del modelo de datos: `b4_dass_item` vacía y fuera de la vista de hechos (las dimensiones conformes las comparten 11 de las 12 tablas de hechos), los 12 ficheros en 11 tablas (Dreaddit comparte tabla) y las 19 tablas de Supabase sin las de origen `b1_*`–`b4_*` |
| [`Memoria_TFM_borrador_v3.docx`](Memoria_TFM_borrador_v3.docx) | **Borrador de la memoria final, v3** (se conserva sin cambios) (07/12/2026, 77 páginas con anexos; cuerpo de 50): la v2 más la prueba de robustez de las 175.284 filas idénticas del Mental Health Dataset (67 %), que se conservan por no tener identificador ni fecha; sin ellas, el tratamiento con y sin antecedentes familiares queda en 65,7 % frente a 36,6 % (cifra oficial: 72,4 % frente a 35,1 %). Va en el apartado de calidad del dato, la tabla de incidencias y las limitaciones |
| [`Memoria_TFM_borrador_v2.docx`](Memoria_TFM_borrador_v2.docx) | **Borrador de la memoria final, v2** (se conserva sin cambios) (07/12/2026, 77 páginas con anexos; cuerpo de 50): la v1 con la revisión aprobada por el grupo: bibliografía verificada (DOI y URL comprobados, APA 7), redacción del rango y la media de AUC, Depression Student como dato descriptivo, trabajos relacionados (2.1), riesgos y respuesta (3.7), cumplimiento de los objetivos específicos (5.1) y glosario (Anexo I). Sin marcas PENDIENTE |
| [`Memoria_TFM_borrador_v1.docx`](Memoria_TFM_borrador_v1.docx) | **Borrador de la memoria final, v1** (se conserva sin cambios) (diciembre de 2026, 73 páginas con anexos): estructura A–H completa con resumen ejecutivo, introducción, viabilidad (marco conceptual, DAFO, arquitectura y objetivos), planificación, desarrollo en 4 fases, conclusiones, bibliografía en APA 7 y anexos A–H. Lo pendiente de completar por el grupo va en gris con la marca PENDIENTE |
| [`Guia_Defensa_TFM.pdf`](Guia_Defensa_TFM.pdf) ([Word](Guia_Defensa_TFM.docx)) | Guía de estudio para la defensa (47 páginas): guion de 25 minutos, el proyecto en dos minutos y el recorrido completo. Lo central son **5 partes, una por integrante**, en el orden en que se hizo el proyecto: datos, EDA y calidad, modelo y ETL con KPIs, modelado y NLP, y Power BI con nube e insights (incluido el rediseño del informe tras la retroalimentación de la Entrega 3). Cada parte indica quién la presenta y quién apoya en las preguntas, y tiene su relato, las cifras que hay que memorizar, qué mostrar y las preguntas probables del tribunal con su respuesta. Cada concepto técnico o sigla lleva su definición en una **nota al pie** de la página donde aparece (la primera vez en cada parte), para quien no tiene perfil técnico. Al final: preguntas transversales, chuleta de cifras, glosario y dónde está cada documento |
| [`Presentacion_Defensa_TFM.pptx`](Presentacion_Defensa_TFM.pptx) | Presentación de la defensa (30 diapositivas, 16:9, con notas del orador). Sigue el guion de 25 minutos de la guía: cada parte empieza con una diapositiva que dice quién la presenta, cuántos minutos dura y quién apoya en las preguntas, y lleva las cifras oficiales y las capturas del informe rediseñado |
| [`recursos/`](recursos/) | Generadores de los cuatro Word, en Node con la librería `docx`. Las definiciones de las notas al pie y del glosario están en `glosario_defensa.js`. `presentacion_defensa.js` (librería `pptxgenjs`) genera, desde una sola lista de diapositivas, el .pptx y la carpeta `presentacion_deck/`, que son las mismas diapositivas en HTML para la versión publicada en claude.ai |

La guía de defensa es un documento interno de estudio y no forma parte de la memoria entregable.

## Cómo se regeneran

Desde `recursos/`, con la librería `docx` de Node instalada:

```
node indice_memoria.js ../Indice_Memoria_TFM.docx
node guia_defensa.js ../Guia_Defensa_TFM.docx
node plantilla_memoria.js ../Plantilla_Memoria_TFM.docx
node memoria_borrador.js ../Memoria_TFM_final_v2.docx --final   # sin --final, con la página de notas del borrador
```

`guia_defensa.js` toma las figuras del propio repositorio: `figuras/eda`, `figuras/diagramas/corregidos`, `figuras/modelado`, `figuras/powerbi/v2` (capturas del informe rediseñado) y `docs/memoria_final/recursos/figuras` (arquitectura actualizada). Después de generarla, abre el Word, actualiza el índice (clic derecho → *Actualizar campos*) y expórtalo a PDF (*Archivo → Exportar → PDF*).

**Relacionado:** [Síntesis de la Entrega 3](../entrega3_objetivo3/01_sintesis_entrega3_powerbi.md) · [Seguimiento](../../SEGUIMIENTO.md) · [README](../../README.md)
