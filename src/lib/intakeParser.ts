// src/lib/intakeParser.ts
import { MODEL_CATALOG } from '@/data/models';
import { WorkloadLine, WorkloadPayloadSchema } from '@/types/workload';

export const INTAKE_SYSTEM_PROMPT = `You are an LLM infrastructure analyst extracting structured workload lines from a developer's plain-English description.

Available valid modelId values (pick the closest match from this exact list):
- OpenAI: "gpt-6-astra" (flagship), "gpt-6.1-terra" (mid), "gpt-6-luna" (small)
- Anthropic: "claude-opus-5.5" (flagship), "claude-sonnet-5.5" (mid), "claude-haiku-5.5" (small)
- Google: "gemini-4-carbon" (flagship), "gemini-3.8-pro" (mid), "gemini-3.8-flash" (small)
- Mistral: "mistral-medium-3.5" (flagship), "mistral-small-4" (mid), "ministral-3-3b" (small)
- DeepSeek: "deepseek-v4-pro" (flagship), "deepseek-r1" (mid), "deepseek-flash" (small)
- Groq (Open-weight): "gpt-oss-120b-groq" (flagship), "llama-3.3-70b-groq" (mid), "llama-3.1-8b-groq" (small)

Rules:
1. Split distinct jobs (e.g., "support bot" + "nightly ticket tagger") into separate workload lines.
2. Map legacy names sensibly (e.g., "GPT-4" or "GPT-4o" -> "gpt-6-astra", "GPT-4o-mini" -> "gpt-6-luna", "Claude Sonnet" -> "claude-sonnet-5.5", "Llama 70B" -> "llama-3.3-70b-groq").
3. Whenever the user omits numbers (like token counts, prompt caching share, or batchable share), estimate realistic engineering defaults:
   - Short chat/classification: ~400 input, ~100 output tokens
   - Long system prompt / RAG: ~2500 input, ~400 output tokens, repeatedPrefixShare: 0.7
   - Nightly/async batch jobs: batchableShare: 0.9
4. IMPORTANT: List every field name that you estimated or assumed (not explicitly stated by the user) inside "inferredFields" so the UI can highlight them for user review.`;

// JSON Schema passed to Gemini Structured Outputs
// src/lib/intakeParser.ts (Sirf GEMINI_WORKLOAD_RESPONSE_SCHEMA ko isse replace karo)
export const GEMINI_WORKLOAD_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    lines: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          provider: {
            type: 'string',
            enum: ['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq'],
          },
          modelId: { type: 'string' },
          requestsPerMonth: { type: 'integer' },
          avgInputTokens: { type: 'integer' },
          avgOutputTokens: { type: 'integer' },
          taskType: {
            type: 'string',
            enum: ['chat', 'classification', 'summarisation', 'code_generation', 'rag_qa', 'agentic'],
          },
          qualityRequirement: {
            type: 'string',
            enum: ['must_stay_frontier', 'good_enough', 'cheapest_that_works'],
          },
          repeatedPrefixShare: { type: 'number' },
          batchableShare: { type: 'number' },
          inferredFields: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: [
          'id',
          'label',
          'provider',
          'modelId',
          'requestsPerMonth',
          'avgInputTokens',
          'avgOutputTokens',
          'taskType',
          'qualityRequirement',
          'repeatedPrefixShare',
          'batchableShare',
          'inferredFields',
        ],
      },
    },
  },
  required: ['lines'],
};

export function validateAndSanitizeLLMOutput(rawJsonString: string): {
  success: boolean;
  lines?: WorkloadLine[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJsonString);
    const result = WorkloadPayloadSchema.safeParse(parsed);

    if (!result.success) {
      return {
        success: false,
        error: 'LLM output failed schema validation.',
      };
    }

    // Verify each modelId exists in our catalog; fallback to provider's flagship if hallucinated
    const validIds = new Set(MODEL_CATALOG.map((m) => m.id));
    const sanitizedLines = result.data.lines.map((line, idx) => {
      let modelId = line.modelId;
      const inferred = new Set(line.inferredFields ?? []);

      if (!validIds.has(modelId)) {
        const fallbackModel =
          MODEL_CATALOG.find((m) => m.provider === line.provider && m.tierLabel === 'flagship') ??
          MODEL_CATALOG[0];
        modelId = fallbackModel.id;
        inferred.add('modelId');
      }

      return {
        ...line,
        id: line.id || `line-${idx + 1}`,
        modelId,
        inferredFields: Array.from(inferred),
      };
    });

    return { success: true, lines: sanitizedLines };
  } catch {
    return {
      success: false,
      error: 'Failed to parse JSON from LLM response.',
    };
  }
}