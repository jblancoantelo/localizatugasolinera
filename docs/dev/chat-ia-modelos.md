# Modelos de IA por proveedor

Lista **volátil**: caduca cada pocos meses. Refréscala aquí, no en `AGENTS.md`.

⚠️ **Los modelos de IA caducan con frecuencia**. Antes de tocar la lista, verificar contra la API real (`/models` de cada proveedor o una llamada de chat). Historial de retiradas: los 4 modelos de Google (`gemini-2.5-flash` "no longer available to new users", `gemini-2.0-flash`, `gemini-1.5-*`), `poolside/laguna-m.1` (no existe) y los 5 modelos de Groq (`llama-3.3-70b-versatile`, `llama-4-scout`, `llama-3.1-8b`, `mixtral-8x7b`, `gemma2-9b`) devolvían 404.

## Lista verificada

Modelos verificados contra las APIs el 2026-09-26:

- Groq: `qwen/qwen3.8-27b` (default), `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `allam-2-7b`
- Mistral: `open-mistral-nemo` (default), `ministral-8b-latest`, `codestral-latest`, `mistral-small-latest`, `mistral-medium-latest`
- OpenRouter: `nvidia/nemotron-3-ultra-550b-a55b:free` (default), `nvidia/nemotron-3-super-120b-a12b:free`
- Google Gemini: `gemini-3.8-flash` (default), `gemini-3.5-flash`, `gemini-3.5-flash-lite`, `gemini-3.7-flash`
- LLM7.io: `codestral-latest` (default), `GLM-5.3-Flash`, `minimax-m2.7`, `mistral-Nemo-Instruct-2407`
- NVIDIA (vía proxy): `nvidia/nemotron-3-ultra-550b-a55b` (default), `nvidia/nemotron-3-super-120b-a12b`, `nvidia/nemotron-3.5-lightning-30b-a3b`, `moonshotai/kimi-k3`, `z-ai/glm-5.3`, `z-ai/glm-5.3-flash`, `openai/gpt-oss-20b`
- Chrome Built-in AI: session de IA nativa del navegador

## Avisos

⚠️ Los `<option>` de `#iaModel<Provider>` en `index.html` van **en orden alfabético** (por la etiqueta visible), igual que los que pinta `populateAiModelSelect()`. `defaultModel` **debe existir entre ellos y venir marcado con `selected`** (ya no hace falta que sea el primero: el orden es alfabético).

⚠️ Los modelos `openai/gpt-oss-*` de Groq son **reasoning**: pueden devolver `content` vacío porque gastan el `max_tokens` en `reasoning`. No usarlos como default.

⚠️ `mistral-large-latest` responde *"not available in your subscription tier"*. El tier free da 429 (`Rate limit exceeded`) de forma intermitente.

## Cómo refrescar

El catálogo remoto lo hace solo `autoRefreshAiModels()` (TTL 24 h, ver
[`chat-ia.md`](./chat-ia.md) → "Auto-refresh del catálogo de modelos"). Esta
lista fija es el respaldo cuando `/models` falla o el proveedor no lo expone.
