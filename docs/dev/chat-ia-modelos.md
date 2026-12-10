# Modelos de IA por proveedor

Lista **volátil**: caduca cada pocos meses. Refréscala aquí, no en `AGENTS.md`.

⚠️ **Los modelos de IA caducan con frecuencia**. Antes de tocar la lista,
verificar contra la API real (`/models` de cada proveedor o una llamada de chat).
Historial de retiradas: los 4 modelos de Google (`gemini-2.5-flash` "no longer
available to new users", `gemini-2.0-flash`, `gemini-1.5-*`), `poolside/laguna-m.1`
(no existe), los 5 modelos de Groq (`llama-3.3-70b-versatile`, `llama-4-scout`,
`llama-3.1-8b`, `mixtral-8x7b`, `gemma2-9b`), `nvidia/nemotron-3-super-120b-a12b:free`
en OpenRouter y los tres de LLM7 (`codestral-latest`, `GLM-5.3-Flash`,
`minimax-m2.7`).

## Última verificación: 2026-12-10

| Proveedor | Cómo se verificó | Estado |
|---|---|---|
| **LLM7.io** | `/v1/models` (público) + chat real con `Bearer unused` | ✅ verificado |
| **OpenRouter** | `/api/v1/models` (público, sin clave) | ✅ verificado |
| **Groq** | `/openai/v1/models` | ⚠️ 401 sin clave: no re-verificado |
| **Mistral** | `/v1/models` | ⚠️ 401 sin clave: no re-verificado |
| **Google Gemini** | `/v1beta/models` | ⚠️ 403 sin clave: no re-verificado |
| **NVIDIA** | `/v1/models` vía Worker | ⚠️ sin clave y el proxy devuelve 1042: no re-verificado |
| **Chrome Built-in AI** | — | sesión de IA nativa del navegador |

Los cuatro ⚠️ siguen con la lista de la verificación del **2026-09-26**. Al
tener clave, refrescarlos con el botón 🔄 del panel (o `refreshAiModels()` en
consola) y actualizar esta tabla.

### Lista verificada

- **Groq** (2026-09-26): `qwen/qwen3.8-27b` (default), `openai/gpt-oss-20b`,
  `openai/gpt-oss-120b`, `allam-2-7b`
- **Mistral** (2026-09-26): `open-mistral-nemo` (default),
  `ministral-8b-latest`, `codestral-latest`, `mistral-small-latest`,
  `mistral-medium-latest`
- **OpenRouter** (2026-12-10): `nvidia/nemotron-3-ultra-550b-a55b:free`
  (default), `nvidia/nemotron-3.5-lightning:free`,
  `google/gemma-4-31b-it:free`
- **Google Gemini** (2026-09-26): `gemini-3.8-flash` (default),
  `gemini-3.5-flash`, `gemini-3.5-flash-lite`, `gemini-3.7-flash`
- **LLM7.io** (2026-12-10): `gemma4:31b` (default), `gpt-oss:20b`,
  `mistral-Nemo-Instruct-2407`
- **NVIDIA** vía proxy (2026-09-26): `nvidia/nemotron-3-ultra-550b-a55b`
  (default), `nvidia/nemotron-3-super-120b-a12b`,
  `nvidia/nemotron-3.5-lightning-30b-a3b`, `moonshotai/kimi-k3`,
  `z-ai/glm-5.3`, `z-ai/glm-5.3-flash`, `openai/gpt-oss-20b`

### Qué encontró la verificación del 2026-12-10

- **LLM7**: de 89 modelos, `/models` solo marca **3** con `tier: "turbo"`, que
  es el único accesible sin suscripción: `gemma4:31b` (256k, visión, ~0,6 s),
  `gpt-oss:20b` (128k) y `mistral-Nemo-Instruct-2407` (128k). Los tres son
  `reasoning: false` y `availability_last_hour_percent: 100`. El resto son
  `pro` (403 sin suscripción) o modelos de audio/imagen que el filtro común ya
  descarta. `gemma4:31b` pasa a ser el default: es el más nuevo y rápido.
- **OpenRouter**: hay 11 modelos `:free`; sigue existiendo el default
  `nemotron-3-ultra-550b-a55b:free`, pero `nemotron-3-super-120b-a12b:free` ya
  no. Se añaden `nemotron-3.5-lightning:free` (1M de contexto) y
  `gemma-4-31b-it:free`.
- **Cuota anónima de LLM7**: tras unas pocas llamadas responde
  `429 Your free token allowance has been reached, retry in ...`. Es por IP y
  por ventana de 24 h; la suite de tests no depende de la API real (usa
  `fetch` mockeado), así que no la agota.

## Avisos

⚠️ Los `<option>` de `#iaModel<Provider>` en `index.html` van **en orden
alfabético** (por la etiqueta visible), igual que los que pinta
`populateAiModelSelect()`. `defaultModel` **debe existir entre ellos y venir
marcado con `selected`** (ya no hace falta que sea el primero: el orden es
alfabético).

⚠️ Los modelos `openai/gpt-oss-*` de Groq son **reasoning**: pueden devolver
`content` vacío porque gastan el `max_tokens` en `reasoning`. No usarlos como
default.

⚠️ `mistral-large-latest` responde *"not available in your subscription tier"*.
El tier free da 429 (`Rate limit exceeded`) de forma intermitente.

## Cómo refrescar

El catálogo remoto lo hace solo `autoRefreshAiModels()` (TTL 24 h, ver
[`chat-ia.md`](./chat-ia.md) → "Auto-refresh del catálogo de modelos"). Esta
lista fija es el respaldo cuando `/models` falla o el proveedor no lo expone.

Para revisarla a mano:

```powershell
# Público, sin clave
curl https://api.llm7.io/v1/models
curl https://openrouter.ai/api/v1/models

# Con clave (groq, mistral, google: ?key=...)
curl -H "Authorization: Bearer $env:GROQ_API_KEY" https://api.groq.com/openai/v1/models
```

En LLM7, filtrar por `tier == "turbo"` antes de mirar nada: el resto no
funciona sin suscripción.
