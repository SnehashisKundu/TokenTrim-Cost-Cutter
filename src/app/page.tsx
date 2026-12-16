'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { MODEL_CATALOG } from '@/data/models';
import { generateCostReport } from '@/lib/costEngine';
import {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
  WorkloadLineSchema,
} from '@/types/workload';
import ResultsDashboard from '@/components/ResultDashboard';
import {
  Sparkles,
  Plus,
  Trash2,
  AlertCircle,
  Calculator,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';

const STORAGE_KEY = 'meterline_workload_v1';

function subscribeToHydration() {
  return () => {};
}

function getClientHydrationSnapshot() {
  return true;
}

function getServerHydrationSnapshot() {
  return false;
}

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: 'line-default-1',
    label: 'Customer Support Chat Assistant',
    provider: 'openai',
    modelId: 'gpt-6-astra',
    requestsPerMonth: 40000,
    avgInputTokens: 1800,
    avgOutputTokens: 300,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixShare: 0.65,
    batchableShare: 0,
    inferredFields: [],
  },
  {
    id: 'line-default-2',
    label: 'Nightly Ticket Classification',
    provider: 'anthropic',
    modelId: 'claude-opus-5.5',
    requestsPerMonth: 200000,
    avgInputTokens: 600,
    avgOutputTokens: 50,
    taskType: 'classification',
    qualityRequirement: 'cheapest_that_works',
    repeatedPrefixShare: 0.4,
    batchableShare: 0.9,
    inferredFields: [],
  },
];

function getInitialLines(): WorkloadLine[] {
  if (typeof window === 'undefined') return DEFAULT_LINES;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = WorkloadLineSchema.array().safeParse(JSON.parse(saved));
      if (parsed.success && parsed.data.length > 0) {
        return parsed.data;
      }
    }
  } catch {
    // Ignore corrupt storage
  }

  return DEFAULT_LINES;
}

export default function HomePage() {
  const [lines, setLines] = useState<WorkloadLine[]>(getInitialLines);
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot
  );

  // Plain-English intake state
  const [plainText, setPlainText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [intakeNotice, setIntakeNotice] = useState<{
    type: 'info' | 'warning';
    text: string;
  } | null>(null);

  // Review gate: user reviews AI-extracted fields before viewing cost report
  const [needsReviewConfirm, setNeedsReviewConfirm] = useState(false);

  // Persist to localStorage on every change
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage quota issues
    }
  }, [lines, hydrated]);

  // Deterministic cost report
  const report = useMemo(() => {
    try {
      return generateCostReport(lines, MODEL_CATALOG);
    } catch {
      return null;
    }
  }, [lines]);

  async function handlePlainEnglishParse(e: React.FormEvent) {
    e.preventDefault();
    if (!plainText.trim()) return;

    setIsParsing(true);
    setIntakeNotice(null);

    try {
      const res = await fetch('/api/parse-workload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: plainText }),
      });
      const data = await res.json();

      if (data.fallbackToManual || !Array.isArray(data.lines)) {
        setIntakeNotice({
          type: 'warning',
          text:
            data.message ||
            'AI intake fell back to manual mode. Adjust your workload lines below.',
        });
      } else {
        setLines(data.lines);
        setNeedsReviewConfirm(true);
        setIntakeNotice({
          type: 'info',
          text: 'Extracted workload lines below. Fields highlighted in amber were inferred by AI—review or edit them, then confirm to view your cost audit.',
        });
      }
    } catch {
      setIntakeNotice({
        type: 'warning',
        text: 'Network error reaching AI intake. Manual editor remains active below.',
      });
    } finally {
      setIsParsing(false);
    }
  }

  function updateLine(index: number, patch: Partial<WorkloadLine>) {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== index) return line;
        const next = { ...line, ...patch };
        // If provider changed, default modelId to that provider's flagship
        if (patch.provider && patch.provider !== line.provider) {
          const firstForProvider = MODEL_CATALOG.find((m) => m.provider === patch.provider);
          if (firstForProvider) next.modelId = firstForProvider.id;
        }
        return next;
      })
    );
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: `Workload #${prev.length + 1}`,
        provider: 'openai',
        modelId: 'gpt-6.1-terra',
        requestsPerMonth: 10000,
        avgInputTokens: 1000,
        avgOutputTokens: 200,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0.3,
        batchableShare: 0,
        inferredFields: [],
      },
    ]);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  function resetSample() {
    setLines(DEFAULT_LINES);
    setNeedsReviewConfirm(false);
    setIntakeNotice(null);
  }

  if (!hydrated) return null;

  const isInferred = (line: WorkloadLine, field: string) =>
    Boolean(line.inferredFields?.includes(field));

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* HEADER */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center font-mono font-black text-zinc-950 text-sm">
              M
            </div>
            <span className="font-bold tracking-tight text-white">
              TokenTrim <span className="text-zinc-300 font-normal text-xs">by Meterline</span>
            </span>
          </div>
          <button
            type="button"
            onClick={resetSample}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Example
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* HERO */}
        <section className="space-y-3 max-w-3xl">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Free LLM API Cost & Routing Audit • No Login Required
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Stop paying frontier prices for routine LLM tokens.
          </h1>
          <p className="text-base text-zinc-300">
            Describe your production workloads or enter token volumes below. We calculate exact savings across model right-sizing, prompt caching, 24h batching, and smart routing—backed by published provider rates.
          </p>
        </section>

        {/* STEP 1: PLAIN-ENGLISH AI INTAKE */}
        <section
          aria-label="Plain-English Workload Intake"
          className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <label htmlFor="plain-intake" className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Describe your workload in plain English (Optional)
            </label>
            <span className="text-xs font-mono text-zinc-300">{plainText.length}/1500</span>
          </div>

          <form onSubmit={handlePlainEnglishParse} className="space-y-3">
            <textarea
              id="plain-intake"
              rows={3}
              maxLength={1500}
              placeholder='e.g., "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              value={plainText}
              onChange={(e) => setPlainText(e.target.value)}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-700 p-3.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-zinc-300">
                AI only parses your description into structured fields below. All cost math is deterministic.
              </p>
              <button
                type="submit"
                disabled={isParsing || !plainText.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-bold text-sm transition"
              >
                <Sparkles className="w-4 h-4" />
                {isParsing ? 'Extracting Fields...' : 'Auto-Fill Workload'}
              </button>
            </div>
          </form>

          {intakeNotice && (
            <div
              role="status"
              className={`rounded-xl p-3.5 text-xs flex items-start gap-2.5 border ${
                intakeNotice.type === 'warning'
                  ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                  : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{intakeNotice.text}</span>
            </div>
          )}
        </section>

        {/* STEP 2: STRUCTURED WORKLOAD LINES EDITOR */}
        <section aria-label="Workload Configuration" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              Workload Lines ({lines.length})
            </h2>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add Workload Line
            </button>
          </div>

          <div className="space-y-4">
            {lines.map((line, idx) => {
              const providerModels = MODEL_CATALOG.filter((m) => m.provider === line.provider);

              return (
                <div
                  key={line.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor={`${line.id}-label`} className="sr-only">
                      Workload {idx + 1} name
                    </label>
                    <input
                      id={`${line.id}-label`}
                      type="text"
                      value={line.label}
                      onChange={(e) => updateLine(idx, { label: e.target.value })}
                      className="bg-transparent border-b border-zinc-700 focus:border-emerald-500 text-base font-bold text-white focus:outline-none pb-1 w-full max-w-md"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${line.label}`}
                        onClick={() => removeLine(idx)}
                        className="text-zinc-400 hover:text-red-400 p-1 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    {/* Provider */}
                    <div>
                      <label htmlFor={`${line.id}-provider`} className="block text-zinc-300 mb-1">
                        Provider{' '}
                        {isInferred(line, 'provider') && (
                          <span className="text-amber-400 font-mono">(Inferred)</span>
                        )}
                      </label>
                      <select
                        id={`${line.id}-provider`}
                        value={line.provider}
                        onChange={(e) =>
                          updateLine(idx, { provider: e.target.value as ProviderId })
                        }
                        className={`w-full rounded-lg bg-zinc-950 border p-2.5 text-zinc-100 ${
                          isInferred(line, 'provider') ? 'border-amber-500/60' : 'border-zinc-700'
                        }`}
                      >
                        <option value="openai">OpenAI</option>
                        <option value="anthropic">Anthropic</option>
                        <option value="google">Google (Gemini)</option>
                        <option value="mistral">Mistral</option>
                        <option value="deepseek">DeepSeek</option>
                        <option value="groq">Groq (Open-Weight Llama)</option>
                      </select>
                    </div>

                    {/* Model */}
                    <div>
                      <label htmlFor={`${line.id}-model`} className="block text-zinc-300 mb-1">
                        Current Model{' '}
                        {isInferred(line, 'modelId') && (
                          <span className="text-amber-400 font-mono">(Inferred)</span>
                        )}
                      </label>
                      <select
                        id={`${line.id}-model`}
                        value={line.modelId}
                        onChange={(e) => updateLine(idx, { modelId: e.target.value })}
                        className={`w-full rounded-lg bg-zinc-950 border p-2.5 text-zinc-100 ${
                          isInferred(line, 'modelId') ? 'border-amber-500/60' : 'border-zinc-700'
                        }`}
                      >
                        {providerModels.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} (${m.inputPricePer1M}/${m.outputPricePer1M})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Task Type */}
                    <div>
                      <label htmlFor={`${line.id}-task`} className="block text-zinc-300 mb-1">
                        Task Type{' '}
                        {isInferred(line, 'taskType') && (
                          <span className="text-amber-400 font-mono">(Inferred)</span>
                        )}
                      </label>
                      <select
                        id={`${line.id}-task`}
                        value={line.taskType}
                        onChange={(e) => updateLine(idx, { taskType: e.target.value as TaskType })}
                        className={`w-full rounded-lg bg-zinc-950 border p-2.5 text-zinc-100 ${
                          isInferred(line, 'taskType') ? 'border-amber-500/60' : 'border-zinc-700'
                        }`}
                      >
                        <option value="chat">Chat / Assistant</option>
                        <option value="classification">Classification / Extraction</option>
                        <option value="summarisation">Summarisation</option>
                        <option value="code_generation">Code Generation</option>
                        <option value="rag_qa">RAG / Q&A</option>
                        <option value="agentic">Agentic / Multi-Step</option>
                      </select>
                    </div>

                    {/* Quality Requirement */}
                    <div>
                      <label htmlFor={`${line.id}-quality`} className="block text-zinc-300 mb-1">
                        Quality Bar{' '}
                        {isInferred(line, 'qualityRequirement') && (
                          <span className="text-amber-400 font-mono">(Inferred)</span>
                        )}
                      </label>
                      <select
                        id={`${line.id}-quality`}
                        value={line.qualityRequirement}
                        onChange={(e) =>
                          updateLine(idx, {
                            qualityRequirement: e.target.value as QualityRequirement,
                          })
                        }
                        className={`w-full rounded-lg bg-zinc-950 border p-2.5 text-zinc-100 ${
                          isInferred(line, 'qualityRequirement')
                            ? 'border-amber-500/60'
                            : 'border-zinc-700'
                        }`}
                      >
                        <option value="must_stay_frontier">Must stay frontier (Tier 3)</option>
                        <option value="good_enough">Good enough is fine (Tier 2+)</option>
                        <option value="cheapest_that_works">Cheapest that works (Tier 1+)</option>
                      </select>
                    </div>

                    {/* Requests/Month */}
                    <div>
                      <label htmlFor={`${line.id}-reqs`} className="block text-zinc-300 mb-1">
                        Requests / Month{' '}
                        {isInferred(line, 'requestsPerMonth') && (
                          <span className="text-amber-400 font-mono">(Inferred)</span>
                        )}
                      </label>
                      <input
                        id={`${line.id}-reqs`}
                        type="number"
                        min={0}
                        value={line.requestsPerMonth}
                        onChange={(e) =>
                          updateLine(idx, {
                            requestsPerMonth: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className={`w-full rounded-lg bg-zinc-950 border p-2.5 text-zinc-100 font-mono ${
                          isInferred(line, 'requestsPerMonth')
                            ? 'border-amber-500/60'
                            : 'border-zinc-700'
                        }`}
                      />
                    </div>

                    {/* Avg Input Tokens */}
                    <div>
                      <label htmlFor={`${line.id}-in-tok`} className="block text-zinc-300 mb-1">
                        Avg Input Tokens{' '}
                        {isInferred(line, 'avgInputTokens') && (
                          <span className="text-amber-400 font-mono">(Inferred)</span>
                        )}
                      </label>
                      <input
                        id={`${line.id}-in-tok`}
                        type="number"
                        min={1}
                        value={line.avgInputTokens}
                        onChange={(e) =>
                          updateLine(idx, {
                            avgInputTokens: Math.max(1, Number(e.target.value)),
                          })
                        }
                        className={`w-full rounded-lg bg-zinc-950 border p-2.5 text-zinc-100 font-mono ${
                          isInferred(line, 'avgInputTokens')
                            ? 'border-amber-500/60'
                            : 'border-zinc-700'
                        }`}
                      />
                    </div>

                    {/* Avg Output Tokens */}
                    <div>
                      <label htmlFor={`${line.id}-out-tok`} className="block text-zinc-300 mb-1">
                        Avg Output Tokens{' '}
                        {isInferred(line, 'avgOutputTokens') && (
                          <span className="text-amber-400 font-mono">(Inferred)</span>
                        )}
                      </label>
                      <input
                        id={`${line.id}-out-tok`}
                        type="number"
                        min={0}
                        value={line.avgOutputTokens}
                        onChange={(e) =>
                          updateLine(idx, {
                            avgOutputTokens: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className={`w-full rounded-lg bg-zinc-950 border p-2.5 text-zinc-100 font-mono ${
                          isInferred(line, 'avgOutputTokens')
                            ? 'border-amber-500/60'
                            : 'border-zinc-700'
                        }`}
                      />
                    </div>

                    {/* Caching & Batching Sliders */}
                    <div className="space-y-2">
                      <div>
                        <div className="flex justify-between text-zinc-300">
                          <label htmlFor={`${line.id}-prefix`}>
                            Repeated Prefix{' '}
                            {isInferred(line, 'repeatedPrefixShare') && (
                              <span className="text-amber-400 font-mono">(Inf)</span>
                            )}
                          </label>
                          <span className="font-mono text-zinc-200">
                            {Math.round(line.repeatedPrefixShare * 100)}%
                          </span>
                        </div>
                        <input
                          id={`${line.id}-prefix`}
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(line.repeatedPrefixShare * 100)}
                          onChange={(e) =>
                            updateLine(idx, {
                              repeatedPrefixShare: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-emerald-500"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-zinc-300">
                          <label htmlFor={`${line.id}-batch`}>
                            24h Batchable{' '}
                            {isInferred(line, 'batchableShare') && (
                              <span className="text-amber-400 font-mono">(Inf)</span>
                            )}
                          </label>
                          <span className="font-mono text-zinc-200">
                            {Math.round(line.batchableShare * 100)}%
                          </span>
                        </div>
                        <input
                          id={`${line.id}-batch`}
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(line.batchableShare * 100)}
                          onChange={(e) =>
                            updateLine(idx, {
                              batchableShare: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-emerald-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* STEP 3: REVIEW CONFIRMATION GATE (AFTER AI INTAKE) OR LIVE RESULTS */}
        {needsReviewConfirm ? (
          <div className="rounded-2xl border border-amber-500/50 bg-amber-950/20 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-amber-200 flex items-center gap-2">
                <Calculator className="w-4 h-4" /> Review Extracted Fields Before Calculating
              </h3>
              <p className="text-xs text-amber-100/90">
                Verify the amber-highlighted assumptions above. Once confirmed, our deterministic engine will compute your savings breakdown.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNeedsReviewConfirm(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" /> Confirm & Calculate Savings
            </button>
          </div>
        ) : (
          report && <ResultsDashboard report={report} lines={lines} />
        )}
      </div>
    </main>
  );
}