# Pricing Sources

## Source of truth

`src/data/models.ts` contains the static catalog. Input and output prices are stored in USD per one million tokens, alongside cache-read/write prices and a batch discount assumption. The app does not fetch provider pricing live.

| Provider | Catalog source URL |
| --- | --- |
| OpenAI | [API pricing](https://developers.openai.com/api/docs/pricing) |
| Anthropic | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Google | [Vertex AI Model Garden pricing](https://cloud.google.com/model-garden/pricing); [Google AI Studio pricing](https://aistudio.google.com/docs/pricing) |
| Mistral | [Mistral pricing](https://mistral.ai/pricing/) |
| DeepSeek | [DeepSeek API pricing](https://api-docs.deepseek.com/quick_start/pricing/) |
| Groq | [Groq pricing](https://groq.com/pricing) |

## Important assumptions

- A source URL in the catalog is a reference, not proof that a rate was recently checked. The code does not record a per-model retrieval or verification date.
- Provider rates may vary by model version, region, context size, service tier, cached-token rules, and batch eligibility.
- Cache and batch rates are modeled separately from standard input/output rates. Confirm each value and eligibility rule against the provider's current documentation before relying on an estimate.
- The 20% committed-capacity saving is a product assumption in `src/lib/costEngine.ts`, not a provider list price.
- Estimates use the catalog version deployed with the application. Review and update `src/data/models.ts` when provider pricing changes.
