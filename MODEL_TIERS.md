# Model Tiers

## Tier scale

The application uses a task-specific integer scale in `src/data/models.ts`:

| Tier | Catalog label | Meaning in the UI/calculator |
| --- | --- | --- |
| 1 | Small | Lowest quality threshold accepted by the selected workload requirement. |
| 2 | Mid | Intermediate task suitability. |
| 3 | Flagship | Highest tier represented in the current catalog. |

Each model has a separate tier score for chat, classification, summarisation, code generation, RAG/Q&A, and agentic workloads. These scores are application heuristics; they are not a guarantee of equivalent output quality or a published benchmark result.

## Selection rules

`src/lib/costEngine.ts` maps `must_stay_frontier` to Tier 3, `good_enough` to Tier 2, and `cheapest_that_works` to Tier 1. It considers catalog models whose score meets the chosen minimum for that task and recommends the lowest estimated raw monthly cost, unless the current model is already cheaper or equal.

The eligible-model comparison is cross-provider. Smart routing, when eligible, looks for a cheaper small-tier sibling from the recommended model's provider. If the recommendation is already labeled small, routing savings are zeroed.

## Catalog coverage

The static catalog contains three labels (flagship, mid, small) for each of six provider groups: OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq-hosted open-weight models. Model names, scores, and prices can be reviewed in `src/data/models.ts`.

`benchmarkNote` values in the catalog are descriptive product notes. They should not be presented as independently verified benchmarks without evidence and a dated methodology.
