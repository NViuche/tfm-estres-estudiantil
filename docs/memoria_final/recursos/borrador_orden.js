// Orden de las figuras y tablas del borrador de la memoria. El texto las cita con F("id") y T("id"), y el generador
// comprueba que aparecen exactamente en este orden: así la numeración automática de Word y las citas no se descuadran.
module.exports = {
  figuras: [
    // capítulo 2
    "arquitectura",
    // capítulo 4: análisis exploratorio
    "academic", "anxiety", "mhsurvey", "smmh", "socialmedia_sint", "dreaddit", "depstudent", "dass_subescalas", "dass_demograficos", "tratamiento",
    // capítulo 4: modelo de datos, datawarehouse, modelado e informe
    "modelo_v1", "estrella", "dwh", "auc", "resumen", "explorador", "senales", "factores", "confianza", "agente",
    // anexos
    "modelo_v2",
  ],
  tablas: [
    // capítulos 1 a 3
    "fases", "dafo", "objetivos", "viabilidad", "herramientas", "rrhh", "reparto", "horas", "cronograma", "riesgos",
    // capítulo 4
    "inventario", "patrones", "incidencias", "retro1", "cambios_v2", "criterios", "etl", "kpis", "diseno_modelado",
    "resultados_modelos", "modelo_semantico", "retro3", "paginas", "insights", "dama", "retros", "agente_herramientas",
    // anexos
    "anexo_dicc", "anexo_reglas", "anexo_kpis", "anexo_modelos",
  ],
};
