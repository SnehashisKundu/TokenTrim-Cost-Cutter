import { describe, expect, it } from 'vitest';
import { MODEL_CATALOG } from '@/data/models';
import { evaluateWorkloadLine, generateCostReport } from './costEngine';
import { WorkloadLine, WorkloadPayloadSchema } from '@/types/workload';

describe('Spinal Cord: Cost Engine & Catalog Verification', () => {
  it('covers all 6 required providers with flagship, mid, and small tiers', () => {
    const providers = ['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq'] as const;
    for (const p of providers) {
      const models = MODEL_CATALOG.filter((m) => m.provider === p);
      expect(models.some((m) => m.tierLabel === 'flagship')).toBe(true);
      expect(models.some((m) => m.tierLabel === 'mid')).toBe(true);
      expect(models.some((m) => m.tierLabel === 'small')).toBe(true);
    }
  });

  it('prevents double-counting: caching applies to downgraded model and routing is zeroed when downgraded to small', () => {
    const line: WorkloadLine = {
      id: 'line-1',
      label: 'Ticket Classifier',
      provider: 'openai',
      modelId: 'gpt-6-astra', // $10 in / $50 out
      requestsPerMonth: 100_000,
      avgInputTokens: 2000,
      avgOutputTokens: 100,
      taskType: 'classification',
      qualityRequirement: 'cheapest_that_works', // Tier 1+ eligible -> will downgrade to Llama 3.1 8B ($0.05/$0.08)
      repeatedPrefixShare: 0.5, // 50% repeated system prompt
      batchableShare: 0.0,
    };

    const result = evaluateWorkloadLine(line, MODEL_CATALOG);

    // Current cost: (200M * $10) + (10M * $50) = $2000 + $500 = $2500
    expect(result.currentMonthlyCost).toBeCloseTo(2500, 2);

    // Recommended model should be Llama 3.1 8B ($0.05 in / $0.08 out) -> raw cost = $10 + $0.80 = $10.80
    expect(result.recommendedModel.id).toBe('llama-3.1-8b-groq');
    expect(result.levers.downgradeSavings).toBeCloseTo(2500 - 10.8, 2);

    // Caching must be calculated on Llama 3.1 8B ($0.05 -> $0.025 on 100M cached tokens = $2.50), NOT GPT-6 Astra!
    expect(result.levers.cachingSavings).toBeCloseTo(2.5, 2);

    // Since recommendedModel is already 'small', routingSavings MUST be 0 (no double counting)
    expect(result.levers.routingSavings).toBe(0);

    // Optimised spend = 10.80 - 2.50 = 8.30; Meterline 20% discount = 1.66
    expect(result.optimisedMonthlyCost).toBeCloseTo(8.3, 2);
    expect(result.levers.committedDiscountSavings).toBeCloseTo(1.66, 2);
    expect(result.meterlineMonthlyCost).toBeCloseTo(6.64, 2);
  });

  it('applies smart routing when user mandates must_stay_frontier', () => {
    const line: WorkloadLine = {
      id: 'line-2',
      label: 'Complex Agent',
      provider: 'anthropic',
      modelId: 'claude-opus-5.5',
      requestsPerMonth: 50_000,
      avgInputTokens: 4000,
      avgOutputTokens: 1000,
      taskType: 'agentic',
      qualityRequirement: 'must_stay_frontier',
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const result = evaluateWorkloadLine(line, MODEL_CATALOG);
    expect(result.recommendedModel.tierLabel).toBe('flagship');
    expect(result.levers.routingSavings).toBeGreaterThan(0);
  });

  it('validates structured LLM intake output via Zod schema and rejects malformed payloads', () => {
    const valid = WorkloadPayloadSchema.safeParse({
      lines: [
        {
          id: '1',
          label: 'Support Bot',
          provider: 'openai',
          modelId: 'gpt-6-astra',
          requestsPerMonth: 40000,
          avgInputTokens: 1500,
          avgOutputTokens: 300,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixShare: 0.7,
          batchableShare: 0,
          inferredFields: ['avgInputTokens', 'avgOutputTokens'],
        },
      ],
    });
    expect(valid.success).toBe(true);

    const invalid = WorkloadPayloadSchema.safeParse({
      lines: [{ provider: 'unknown-vendor', requestsPerMonth: -5 }],
    });
    expect(invalid.success).toBe(false);
  });

  it('aggregates multi-line workloads accurately', () => {
    const report = generateCostReport(
      [
        {
          id: '1',
          label: 'Line A',
          provider: 'openai',
          modelId: 'gpt-6-astra',
          requestsPerMonth: 10_000,
          avgInputTokens: 1000,
          avgOutputTokens: 500,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixShare: 0.2,
          batchableShare: 0.1,
        },
        {
          id: '2',
          label: 'Line B',
          provider: 'anthropic',
          modelId: 'claude-opus-5.5',
          requestsPerMonth: 20_000,
          avgInputTokens: 2000,
          avgOutputTokens: 200,
          taskType: 'summarisation',
          qualityRequirement: 'cheapest_that_works',
          repeatedPrefixShare: 0.5,
          batchableShare: 0.8,
        },
      ],
      MODEL_CATALOG
    );

    expect(report.lineResults).toHaveLength(2);
    expect(report.totalAnnualSavings).toBeCloseTo(report.totalMonthlySavings * 12, 2);
  });
});