# Agente interactivo y MCP del TFM

Servicio que permite consultar el TFM con un asistente de IA. Tiene dos partes:

- **MCP (en construcción, fase 1 hecha):** un conector para Claude Code o Claude Desktop con las cifras oficiales del proyecto, leídas de Supabase en **solo lectura**.
- **Agente interactivo (pendiente):** un chat web en el que un estudiante responde la GAD-7 y un cuestionario sobre redes sociales, y recibe su nivel orientativo comparado con el TFM. **Es una orientación, no un diagnóstico.**

Especificación completa: `Entrega/MCP/especificacion_agente_mcp_v1.md`, en la carpeta de trabajo del grupo (aprobada el 23/12/2026).

## Herramientas disponibles (fase 1)

| Herramienta | Qué devuelve | De dónde sale |
|---|---|---|
| `kpis` | Los 6 KPIs con su redondeo oficial. El KPI 3 marcado como ilustrativo | `dwh_kpi_catalogo`, `dwh_kpi_resultados` |
| `cifra_oficial` | Cifras oficiales con su explicación, por tema | `tfm_agente/datos/cifras.md` |
| `prevalencia_estres` | % de Bajo, Moderado y Alto por bloque, género, edad y estudios, con las fuentes que aportan y avisos | `vw_hechos_estres` y dimensiones |
| `metricas_modelos` | Mejor modelo por fuente: AUC, F1, exactitud, protocolo y alertas | `vw_modelo_resultados` |
| `calidad_dato` | 49 reglas y 17 controles de calidad | `dwh_calidad_reglas`, `dwh_calidad_controles` |
| `ficha_dataset` | Ficha de un dataset (admite nombres aproximados) | `vw_dim_dataset`, `vw_fuentes` y las anteriores |

Todas son de solo lectura: cada consulta usa una transacción `READ ONLY`, con parámetros y filtros de lista cerrada (no hay SQL libre). Las cifras salen ya redondeadas como en `cifras.md` (coma decimal, redondeo medio hacia arriba).

## Uso en local

```
python -m venv .venv            # fuera de OneDrive, mejor
.venv\Scripts\pip install -r requirements.txt
set TFM_DOTENV=<ruta a tu .env, fuera del repositorio>
python servidor_mcp.py          # servidor MCP por stdio
```

Para Claude Code: `claude mcp add tfm-estres -e TFM_DOTENV=<ruta .env> -- <python del venv> <ruta>/mcp/servidor_mcp.py`.

Las variables necesarias están en `.env.ejemplo`. **El `.env` relleno nunca se sube al repositorio.**

## Tests de referencia

```
python -m unittest discover -s tests -v
```

Comprueban que las herramientas reproducen las cifras oficiales: 319.318 registros y 33,68 % de estrés Alto, 7.446 mujeres de 18-25 años con estrés Alto (todas las fuentes), los 6 KPIs, el AUC de cada fuente (con la media 0,786 y el rango 0,73-0,84), 49 reglas (39/10/0) y 17 controles (14/3). Sin credenciales, solo se ejecutan los tests que no consultan Supabase.

**Si cambia `cifras.md`** en la memoria compartida, hay que copiarla a `tfm_agente/datos/cifras.md` y volver a pasar los tests.
