# Agente interactivo y MCP del TFM

Servicio para usar el TFM con un asistente de IA. **No es solo para consultar cifras:** un estudiante puede hacer, conversando, una evaluación orientativa de su nivel de ansiedad y estrés y ver cómo se compara con los datos del TFM. **Es una orientación, no un diagnóstico.**

- **MCP (fases 1 y 2, hechas el 23/12/2026):** conector para Claude Code o Claude Desktop con 9 herramientas de solo lectura: las cifras oficiales del proyecto y la evaluación orientativa (GAD-7 y modelo SMMH).
- **Chat web (fase 3, hecha y desplegada el 23/12/2026; mejorada el 24/12):** la página pasa el perfil, la GAD-7 y el cuestionario de redes, y el agente (Gemini) explica los resultados y responde sobre el proyecto. Detalle en «API, agente y chat web».

Enlaces del agente y del MCP, con cómo despertarlo y cómo comprobarlo: [enlaces_agente_mcp.md](enlaces_agente_mcp.md).

Especificación vigente: `Entrega/MCP/especificacion_agente_mcp_v9.md`, en la carpeta de trabajo del grupo. La v1 se aprobó el 23/12/2026; cada versión recoge sus cambios y la v9, los del 24/12: la página pasa los cuestionarios y hay reglas de coherencia.

## Herramientas de cifras

| Herramienta | Qué devuelve | De dónde sale |
|---|---|---|
| `kpis` | Los 6 KPIs con su redondeo oficial. El KPI 3 marcado como ilustrativo | `dwh_kpi_catalogo`, `dwh_kpi_resultados` |
| `cifra_oficial` | Cifras oficiales con su explicación, por tema | `tfm_agente/datos/cifras.md` |
| `prevalencia_estres` | % de Bajo, Moderado y Alto por bloque, género, edad y estudios, con las fuentes que aportan y avisos | `vw_hechos_estres` y dimensiones |
| `metricas_modelos` | Mejor modelo por fuente: AUC, F1, exactitud, protocolo y alertas | `vw_modelo_resultados` |
| `calidad_dato` | 49 reglas y 17 controles de calidad | `dwh_calidad_reglas`, `dwh_calidad_controles` |
| `ficha_dataset` | Ficha de un dataset (admite nombres aproximados) | `vw_dim_dataset`, `vw_fuentes` y las anteriores |

Todas son de solo lectura: cada consulta usa una transacción `READ ONLY`, con parámetros y filtros de lista cerrada (no hay SQL libre). Las cifras salen ya redondeadas como en `cifras.md` (coma decimal, redondeo medio hacia arriba).

## Evaluación orientativa del estudiante (fase 2)

Tres herramientas, expuestas en el MCP y que usará también el chat web. **Orientación, no diagnóstico**: el resultado siempre incluye el aviso y los recursos de ayuda (024 y 112), y las instrucciones del servidor piden al asistente hacer las preguntas de una en una y aplicar el protocolo de crisis.

| Herramienta | Entrada | Qué devuelve |
|---|---|---|
| `cuestionario` | «gad7» o «smmh» | Preguntas y opciones de respuesta |
| `evaluacion.evaluar_gad7` | Las 7 respuestas de la GAD-7 (0-3) y, opcionales, género, rango de edad y estudios | Puntuación (0-21), gravedad de la escala, nivel del TFM (0-4 Bajo, 5-9 Moderado, 10-21 Alto), percentil en la fuente GAD-7 del TFM (13.464 respuestas, por su puntuación original) y % de nivel Alto en esa fuente y en las 9 fuentes reales con el mismo perfil |
| `smmh.predecir_smmh` | Cuestionario de redes sociales: edad, tiempo diario, 10 preguntas de 1 a 5, plataformas, género, relación y ocupación | Probabilidad de sentirse deprimido/a o decaído/a con frecuencia (4-5 sobre 5) según el Random Forest del Objetivo 2 (`modelos/modelo_B2_SMMH.pkl`, AUC 0,797, n = 481), sus variables más influyentes y la comparación con la encuesta |

- Las preguntas de la GAD-7 están en `evaluacion.py` y las del cuestionario SMMH, traducidas del original, en `smmh.py`.
- El `.pkl` necesita **scikit-learn 1.9.1**, la versión con que se entrenó.
- `tests/test_evaluacion.py` comprueba con las 470 respuestas válidas del CSV original que el cuestionario produce **las mismas variables y la misma probabilidad** que el notebook 09. Ese test necesita el CSV, que no se versiona: `set TFM_SMMH_CSV=<ruta a smmh.csv>`.
- Limitación: la fuente GAD-7 del TFM es sobre todo masculina (encuesta a jugadores) y el aviso lo indica; la pregunta 16 del cuestionario original («¿cómo te sientes con esas comparaciones?») no documenta qué significan el 1 y el 5. Se presenta como «1 muy mal - 5 muy bien» (supuesto decidido el 23/12/2026); en los datos apenas se relaciona con el objetivo (r = 0,035) y mueve la probabilidad entre 4 y 6 puntos.

## API, agente y chat web (fase 3)

`api.py` (FastAPI) sirve todo desde un único servicio de Render, desplegado en **https://tfm-agente.onrender.com** (plan gratuito; Root Directory `mcp`, arranque `uvicorn api:app --host 0.0.0.0 --port $PORT`, comprobación `/salud`). Se duerme tras 15 minutos sin uso y tarda unos 50 s en despertar: la tarea `.github/workflows/agente-activo.yml` lo mantiene despierto solo los días de la defensa, y se puede lanzar a mano desde Actions antes de usarlo.

| Ruta | Qué es | Acceso |
|---|---|---|
| `/` | Página del chat (`web/index.html`): aviso de orientación, perfil, GAD-7, formulario de redes, tarjetas con el resultado y aviso de crisis | Pide el código al entrar |
| `/cuestionario/{gad7,smmh}` | Textos de los cuestionarios, que la página usa para hacer las preguntas | Abierta (solo textos) |
| `/coherencia` | Contradicciones entre el perfil y el cuestionario de redes (`tfm_agente/coherencia.py`) | Código de acceso |
| `/chat` | Agente con **Gemini, nivel gratuito** (API REST, `gemini-3.5-flash-lite` con modelos de reserva) y las 9 herramientas, más `guardar_resultado` (solo el chat) | Código de acceso |
| `/mcp` | El mismo MCP, en remoto | Código de acceso |
| `/salud` | Comprobación; `?completo=1` consulta Supabase y carga el modelo | Abierta; `?completo=1` pide código |

- **La página pasa los cuestionarios; el agente explica (desde el 24/12/2026).** En las pruebas, Gemini se saltaba la herramienta, reescribía preguntas y llegó a calcular la GAD-7 con 6 respuestas. Ahora la página hace todo el recorrido:
  1. Con el código y la casilla de privacidad, pide un perfil opcional (desplegables de género, edad y estudios).
  2. Hace las 7 preguntas de la GAD-7 con sus textos literales y botones.
  3. Ofrece el cuestionario de redes como formulario.
  4. Manda las respuestas al agente en un mensaje con prefijo y JSON (`agente.PREFIJO_GAD7` y `PREFIJO_SMMH`).

  El servidor obliga a Gemini a llamar a la herramienta (`functionCallingConfig` ANY) y **calcula con los valores de la página**, no con los que copie el modelo. Lo mismo pasa en `guardar_resultado`. El formulario de redes se rellena con lo que ya se sabe por el perfil: el género (bloqueado), el rango de edad y la ocupación según los estudios. Antes de calcular, `coherencia.py` comprueba que no haya contradicciones; por ejemplo, la edad fuera del rango del perfil o «jubilado/a» con 30 años. Si las hay, no se calcula. Las pruebas del 24/12 están en `Entrega/MCP/Pruebas` y las versiones de la página, en `Entrega/MCP/Versiones_web` (carpeta de trabajo del grupo).
- **Mismo patrón que el bot de championship-app:** llamada REST a `generateContent`, modelo configurable con `GEMINI_MODEL` y modelo de reserva (`gemini-flash-lite-latest`; `gemini-2.5-flash` se quitó el 24/12/2026 porque ya no admite cuentas nuevas) si el preferido da 404, 429, 500 o 503.
- **Sin estado en el servidor:** el navegador guarda la conversación en memoria (se borra al cerrar la pestaña) y la reenvía en cada mensaje; las partes vuelven intactas, con su `thoughtSignature`, como exige Gemini. El servidor no guarda la conversación; solo guarda el resultado anónimo si la persona lo acepta (ver abajo).
- **Privacidad:** en el nivel gratuito, según las condiciones de Google, las conversaciones pueden usarse para mejorar sus productos. La web lo avisa y pide aceptarlo antes del primer mensaje, y pide no escribir datos identificativos.
- **Seguridad:** un código por persona (`TFM_TOKENS`), límite de 40 mensajes por hora y persona (además de los límites del nivel gratuito de Gemini), y red de seguridad de crisis en el servidor (si el mensaje tiene señales de riesgo, la respuesta incluye siempre el 024 y el 112). Si los filtros de Gemini bloquean una respuesta, el chat da un mensaje amable con los recursos de ayuda.
- **Resultado sin datos identificativos, con consentimiento (desde el 23/12/2026):** al terminar, el agente pregunta una vez si se quiere guardar el resultado. Solo si la persona dice que sí, `guardar_resultado` llama a la función `tfm_agente.guardar_respuesta` (SECURITY DEFINER) de Supabase, que inserta la puntuación GAD-7, el nivel (calculado en la base de datos), la probabilidad SMMH si la hay, las bandas de género, edad y estudios y el día (sin hora). No hay texto libre ni IP. Está en el esquema `tfm_agente`, fuera de `tfm` y fuera de la API REST; `tfm_lector` puede ejecutar la función pero no leer ni escribir la tabla, y hay un tope de 500 resultados al día. Es la única escritura del agente: usa el mismo usuario `tfm_lector`, en una conexión aparte sin el modo de solo lectura (`db.llamar_funcion_escritura`), y la inserción la hace la función como su dueño. No se llama «anónimo» porque, con pocas filas, el día y las bandas podrían ayudar a reconocer a alguien. El MCP **no** tiene esta herramienta. El esquema entero se borra el **28/02/2027** con una tarea de `pg_cron`. Pruebas: `tests/test_guardado.py`.
- **Pruebas:**
  - `tests/test_agente.py` prueba el bucle con un Gemini simulado y la API: 401 sin código, MCP remoto, `/salud`, `/coherencia`, y que manden las respuestas de la página.
  - `tests/test_coherencia.py` recorre las 192.000 combinaciones de opciones del perfil y del formulario de redes.
  - `tests/probar_chat_real.py` hace una evaluación completa con Gemini de verdad y consume cuota gratuita.

En local: `uvicorn api:app --port 8011` desde esta carpeta, con `TFM_DOTENV` apuntando al `.env`, y abrir http://localhost:8011.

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
