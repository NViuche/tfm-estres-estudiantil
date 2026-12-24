# Enlaces del agente interactivo y del MCP

Este documento reúne todas las direcciones del agente del TFM: dónde se abre, cómo se comprueba que funciona, cómo se conecta el MCP y dónde se administra. La especificación vigente es `Entrega/MCP/especificacion_agente_mcp_v10.md`, en la carpeta de trabajo del grupo. Los detalles técnicos están en el [README](README.md).

> **Códigos de acceso.** El chat y el MCP piden un código personal: hay uno para cada integrante y otro para el tribunal. Nicolas los reparte en privado. No se escriben en este documento, ni en el registro, ni en un chat del grupo. Si un código se filtra, avisa a Nicolas para que lo cambie.

## 1. Agente en Render

Dirección del servicio: **https://tfm-agente.onrender.com**

| Dirección | Qué hace | Qué debe salir |
|---|---|---|
| https://tfm-agente.onrender.com/ | Abre el chat de evaluación orientativa. | Escribe tu código personal y marca la casilla de privacidad. Entonces aparecen la caja de escribir y los botones; pulsa «Empezar la evaluación». En un ordenador compartido, al terminar pulsa «Cambiar código» para borrar el tuyo. |
| https://tfm-agente.onrender.com/salud | Comprobación rápida. No pide código. | `"estado": "ok"`, `"chat_configurado": true` y `"tokens_configurados": 6` |
| https://tfm-agente.onrender.com/salud?completo=1 | Hace la comprobación rápida y además consulta Supabase y carga el modelo SMMH. **Pide el código** (cabecera `Authorization`), así que se hace con curl (abajo); en el navegador responde 401. | Además de lo anterior: `"supabase": "319.318"` y `"modelo_smmh": "cargado"` |
| https://tfm-agente.onrender.com/chat | Lo usa la página del chat (POST). No se abre en el navegador. | Responde 401 si no se manda un código válido. |
| https://tfm-agente.onrender.com/mcp | Servidor MCP remoto (HTTP), con 9 herramientas de solo lectura. | Responde 401 si no se manda un código válido. |
| https://tfm-agente.onrender.com/cuestionario/gad7 (y `/smmh`) | Textos de los cuestionarios, que usa la página para hacer las preguntas. No pide código. | Las 7 preguntas de la GAD-7, o las 10 de redes con sus opciones. |
| https://tfm-agente.onrender.com/coherencia | Lo usa la página (POST) para comprobar que el cuestionario de redes no contradice el perfil. | Responde 401 si no se manda un código válido. |

**Para despertarlo, abre https://tfm-agente.onrender.com/salud.** En el plan gratuito, Render apaga el servicio tras 15 minutos sin uso, y la primera visita después tarda unos 50 segundos. `/salud` es la dirección más ligera: no pide código ni consulta Supabase. El servicio está despierto cuando sale `"estado": "ok"` y sigue activo 15 minutos desde el último uso. También se despierta con «Run workflow» en la tarea «Agente activo (defensa)» (apartado 3), que llama a la misma dirección.

**Antes de una demo:**
1. Abre `/salud` y espera a que responda.
2. Comprueba Supabase y el modelo con tu código (en el navegador daría 401):

   ```bash
   curl -s "https://tfm-agente.onrender.com/salud?completo=1" -H "Authorization: Bearer <tu código>"
   ```

3. Abre el chat (`/`).

Si se despierta solo cuando se va a usar, no se gastan las horas gratuitas de Render.

**Prueba completa del chat (unos 3 minutos; recorrido desde el 24/12/2026):**
1. Pulsa «Empezar la evaluación» y rellena el perfil (opcional), por ejemplo Femenino, 18-25 y Grado universitario.
2. Pulsa «Empezar las 7 preguntas» y responde con los botones. La página hace las preguntas.
3. Comprueba que salen el resultado y la comparación con los datos del TFM. Con 1, 1, 2, 1, 2, 1 y 2 y ese perfil salen 10 de 21, nivel Alto, el 64,8 % y el 35,70 %.
4. Pulsa «Hacer el cuestionario de redes», rellena el formulario (el género, el rango de edad y la ocupación vienen del perfil) y comprueba que da una probabilidad. Si algo no cuadra con el perfil (por ejemplo, una edad fuera del rango), lo marca en rojo y no calcula.
5. Cuando pregunte si quieres guardar el resultado, pulsa **«No guardar»** para no dejar filas de prueba. Si pulsas que sí por error, avisa a Nicolas.

## 2. Conectar el MCP

El MCP expone las cifras del TFM (KPI, prevalencia con filtros, modelos, calidad del dato, fichas de los datasets) y la evaluación orientativa (GAD-7 y modelo SMMH). Para conectarlo hace falta la dirección `/mcp` y la cabecera `Authorization: Bearer <tu código>`.

**Claude Code:**

```bash
claude mcp add --transport http tfm-estres https://tfm-agente.onrender.com/mcp --header "Authorization: Bearer <tu código>"
```

**Comprobación con curl** (tiene que listar 9 herramientas):

```bash
curl -s https://tfm-agente.onrender.com/mcp \
  -H "Authorization: Bearer <tu código>" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## 3. Código y automatizaciones (GitHub)

| Enlace | Para qué |
|---|---|
| https://github.com/NViuche/tfm-estres-estudiantil | Repositorio del TFM. Render despliega solo cada vez que se sube algo a `main`. |
| https://github.com/NViuche/tfm-estres-estudiantil/tree/main/mcp | Carpeta del agente y del MCP, con su `README.md`. |
| https://github.com/NViuche/tfm-estres-estudiantil/tree/mcp/agente-interactivo | Rama de desarrollo del agente. Ya está fusionada en `main` y se conserva. |
| https://github.com/NViuche/tfm-estres-estudiantil/actions/workflows/agente-activo.yml | Tarea «Agente activo (defensa)». Mantiene despierto el agente el 26 y el 27/01, de 7:00 a 21:00, hora de España, con una llamada cada 10 minutos. Cualquier otro día se lanza a mano con «Run workflow» unos minutos antes de usarlo. |

## 4. Administración (solo Nicolas)

| Enlace | Para qué |
|---|---|
| https://dashboard.render.com | Servicio `tfm-agente`: registros, despliegues, variables de entorno y rama configurada (`main`). |
| https://aistudio.google.com/apikey | Clave de la API de Gemini, en el nivel gratuito. |
| https://ai.google.dev/gemini-api/docs/rate-limits | Límites del nivel gratuito. Si se supera el límite por minuto, el chat pasa solo a un modelo de reserva. |
| https://supabase.com/dashboard | Base de datos. El agente lee con el usuario de solo lectura y solo escribe, con ese mismo usuario y una conexión aparte, a través de la función de inserción de resultados sin datos identificativos (esquema `tfm_agente`). |

## 5. Fechas

| Fecha | Qué pasa |
|---|---|
| 26 y 27/01/2027 | Defensa: el agente se mantiene despierto. Hay un vídeo de respaldo por si falla la demo en directo. |
| 28/01/2027 | Se revoca el código del tribunal. |
| 28/02/2027 | Se borran solos los resultados guardados (tarea programada en Supabase). |

## 6. Aviso que muestra el agente

La evaluación es orientativa y no es un diagnóstico. Si alguien está en crisis, el agente remite al **024** (línea de atención a la conducta suicida) y al **112** (emergencias).
