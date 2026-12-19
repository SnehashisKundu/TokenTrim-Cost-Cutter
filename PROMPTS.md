# AI Intake Prompt

## Purpose and source

The source of truth is `INTAKE_SYSTEM_PROMPT` and `GEMINI_WORKLOAD_RESPONSE_SCHEMA` in `src/lib/intakeParser.ts`. Gemini converts an optional plain-English workload description into workload form fields; it does not calculate the cost report. `src/lib/costEngine.ts` calculates the estimate deterministically from the validated fields and static catalog.

## Prompt behavior

The prompt directs the model to:

- Split distinct jobs into separate workload lines.
- Map recognized legacy model names to a model ID in the supported catalog.
- Estimate missing request/token/cache/batch inputs using task-oriented defaults.
- List every guessed or assumed field in `inferredFields` so the user can review it.

The structured response schema requires provider, model ID, volume, token counts, task type, quality requirement, cache share, batchable share, and inferred-field metadata. `validateAndSanitizeLLMOutput` validates the JSON with the shared Zod schema and replaces an unknown model ID with that provider's flagship model, marking `modelId` as inferred.

## Runtime limits and fallback

- Model configured in the route: `gemini-3.5-flash-lite`.
- Temperature: `0.1`.
- Maximum description length: 1,500 characters.
- Request timeout: 8 seconds.
- Missing API key, rate limits, timeout, malformed output, or schema failure should leave the user able to use the manual form.
- The route applies in-memory per-IP and daily request limits; see `src/lib/rateLimit.ts`. These are not shared across instances.

Do not store actual customer workload descriptions in this document. Review AI-inferred values with the user before treating them as facts.
