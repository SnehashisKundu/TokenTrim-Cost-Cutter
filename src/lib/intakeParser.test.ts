import { describe, expect, it } from 'vitest';
import { validateAndSanitizeLLMOutput } from './intakeParser';

describe('LLM Intake Output Validator', () => {
  it('accepts valid structured JSON and preserves inferredFields markers', () => {
    const mockLLMResponse = JSON.stringify({
      lines: [
        {
          id: 'line-1',
          label: 'Customer Support Bot',
          provider: 'openai',
          modelId: 'gpt-6-astra',
          requestsPerMonth: 40000,
          avgInputTokens: 1500,
          avgOutputTokens: 250,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixShare: 0.65,
          batchableShare: 0,
          inferredFields: ['avgInputTokens', 'avgOutputTokens', 'repeatedPrefixShare'],
        },
      ],
    });

    const res = validateAndSanitizeLLMOutput(mockLLMResponse);
    expect(res.success).toBe(true);
    expect(res.lines).toHaveLength(1);
    expect(res.lines?.[0].inferredFields).toContain('avgInputTokens');
  });

  it('sanitizes hallucinated model IDs to a valid provider model and marks modelId as inferred', () => {
    const hallucinatedResponse = JSON.stringify({
      lines: [
        {
          id: 'line-1',
          label: 'Nightly Tagger',
          provider: 'anthropic',
          modelId: 'claude-99-ultra-fake',
          requestsPerMonth: 200000,
          avgInputTokens: 500,
          avgOutputTokens: 50,
          taskType: 'classification',
          qualityRequirement: 'cheapest_that_works',
          repeatedPrefixShare: 0.2,
          batchableShare: 0.9,
          inferredFields: [],
        },
      ],
    });

    const res = validateAndSanitizeLLMOutput(hallucinatedResponse);
    expect(res.success).toBe(true);
    expect(res.lines?.[0].modelId).toBe('claude-opus-5.5');
    expect(res.lines?.[0].inferredFields).toContain('modelId');
  });

  it('gracefully fails on malformed JSON or negative token counts', () => {
    expect(validateAndSanitizeLLMOutput('{ broken json').success).toBe(false);
    expect(
      validateAndSanitizeLLMOutput(
        JSON.stringify({
          lines: [{ provider: 'openai', requestsPerMonth: -100 }],
        })
      ).success
    ).toBe(false);
  });
});