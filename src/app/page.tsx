'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { MODEL_CATALOG } from '@/data/models';
import { generateCostReport } from '@/lib/costEngine';
import {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
  WorkloadLineSchema,
} from '@/types/workload';
import dynamic from 'next/dynamic';
import {
  Plus,
  Trash2,
  AlertCircle,
  Calculator,
  Check,
  RotateCcw,
  Scissors,
} from 'lucide-react';

const ResultsDashboard = dynamic(() => import('@/components/ResultDashboard'));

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

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';

  try {
    const savedTheme = localStorage.getItem('tokentrim-theme');
    return savedTheme === 'dark' ? 'dark' : 'light';
  } catch (error) {
    console.warn('Could not restore the saved theme preference.', error);
    return 'light';
  }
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
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [view, setView] = useState<'input' | 'results'>('input');
  const [isHeroCutScrolling, setIsHeroCutScrolling] = useState(false);
  const heroHeadingRef = useRef<HTMLHeadingElement>(null);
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

  useEffect(() => {
    const heading = heroHeadingRef.current;
    if (!hydrated || !heading || view !== 'input') return;

    let animationResetTimer: ReturnType<typeof setTimeout> | undefined;
    let previousScrollY = window.scrollY;
    let lastScrollDirection = 0;
    let candidateDirection = 0;
    let candidateDistance = 0;
    let animationFrame: number | undefined;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - previousScrollY;
      previousScrollY = currentScrollY;
      if (!delta) return;

      const direction = Math.sign(delta);
      if (direction === lastScrollDirection) {
        candidateDirection = 0;
        candidateDistance = 0;
        return;
      }

      if (direction !== candidateDirection) {
        candidateDirection = direction;
        candidateDistance = Math.abs(delta);
      } else {
        candidateDistance += Math.abs(delta);
      }

      if (candidateDistance < 4) return;

      const { top, bottom } = heading.getBoundingClientRect();
      if (bottom <= 0 || top >= window.innerHeight) {
        lastScrollDirection = 0;
        candidateDirection = 0;
        candidateDistance = 0;
        return;
      }

      lastScrollDirection = direction;
      candidateDirection = 0;
      candidateDistance = 0;
      if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
      clearTimeout(animationResetTimer);
      setIsHeroCutScrolling(false);
      animationFrame = requestAnimationFrame(() => {
        animationFrame = requestAnimationFrame(() => {
          animationFrame = undefined;
          setIsHeroCutScrolling(true);
          animationResetTimer = setTimeout(() => {
            animationResetTimer = undefined;
            setIsHeroCutScrolling(false);
          }, 600);
        });
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(animationResetTimer);
      if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
    };
  }, [hydrated, view]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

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

  const formatMoney = (value: number) =>
    value >= 100 ? `$${Math.round(value).toLocaleString('en-US')}` : `$${value.toFixed(2)}`;

  function showInput() {
    setIsHeroCutScrolling(false);
    setView('input');
  }

  function showResults() {
    if (!report) {
      setIntakeNotice({
        type: 'warning',
        text: 'We could not calculate this workload. Check the values and try again.',
      });
      return;
    }

    setNeedsReviewConfirm(false);
    setIsHeroCutScrolling(false);
    setView('results');
  }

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
    showInput();
  }

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
    setTheme(nextTheme);
    try {
      localStorage.setItem('tokentrim-theme', nextTheme);
    } catch (error) {
      console.warn('Could not save the theme preference.', error);
    }
  }

  if (!hydrated) return null;

  const isInferred = (line: WorkloadLine, field: string) =>
    Boolean(line.inferredFields?.includes(field));

  return (
    <main className="tokentrim-app min-h-screen" data-view={view}>
      {/* HEADER */}
      <header className="site-header sticky top-0 z-20">
        <div className="site-header-inner">
          <button
            type="button"
            className="site-brand"
            onClick={showInput}
            aria-label="Edit workloads"
          >
            <Scissors aria-hidden="true" />
            <span>TOKENTRIM</span>
          </button>
          <div className="site-actions">
            <button
              type="button"
              onClick={resetSample}
              className="reset-example"
            >
              <RotateCcw aria-hidden="true" /> Reset Example
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'day' : 'night'} theme`}
              className="theme-toggle"
            >
              {theme === 'dark' ? 'DAY' : 'NIGHT'}
            </button>
          </div>
        </div>
      </header>

      {view === 'input' && (
      <>
      <div className="entry-page">
        {/* HERO */}
        <section className="entry-hero">
          <p className="eyebrow">
            Free LLM cost audit
          </p>
          <h1
            ref={heroHeadingRef}
            className={isHeroCutScrolling ? 'is-scroll-active' : undefined}
          >
            Cut the{' '}
            <span className="hero-cutout">
              LLM
              <Scissors className="hero-cutout-mark" aria-hidden="true" />
            </span>{' '}
            bill.
          </h1>
          <p>
            Describe your workload. See model, caching, batching and routing changes with projected savings.
          </p>
          <ul className="hero-proof" aria-label="Audit details">
            <li>
              <Check aria-hidden="true" />
              <span>Provider-published rates</span>
            </li>
            <li>
              <Check aria-hidden="true" />
              <span>Deterministic cost math</span>
            </li>
            <li>
              <Check aria-hidden="true" />
              <span>No login</span>
            </li>
          </ul>
        </section>

        <div className="cut-divider" aria-hidden="true">
          <Scissors />
          <span />
        </div>

        {/* STEP 1: PLAIN-ENGLISH AI INTAKE */}
        <section
          aria-label="Plain-English Workload Intake"
          className="intake-card"
        >
          <div className="intake-heading">
            <label htmlFor="plain-intake" className="field-label">
              Describe it in a sentence (optional)
            </label>
            <span className="char-count">{plainText.length}/1500</span>
          </div>

          <form onSubmit={handlePlainEnglishParse} className="intake-form">
            <textarea
              id="plain-intake"
              rows={4}
              maxLength={1500}
              placeholder="We run a support bot, 40k chats a month, plus a nightly job tagging 200k tickets."
              value={plainText}
              onChange={(e) => setPlainText(e.target.value)}
              className="intake-textarea"
            />
            <div className="intake-footer">
              <p>
                AI drafts the workload fields for your review.
              </p>
              <button
                type="submit"
                disabled={isParsing || !plainText.trim()}
                className="button-dark"
              >
                {isParsing ? 'Auto-filling...' : 'Auto-fill'}
              </button>
            </div>
          </form>

          {intakeNotice && (
            <div
              role="status"
              className={`intake-notice ${
                intakeNotice.type === 'warning'
                  ? 'intake-notice-warning'
                  : 'intake-notice-info'
              }`}
            >
              <AlertCircle aria-hidden="true" />
              <span>{intakeNotice.text}</span>
            </div>
          )}
        </section>

        {/* STEP 2: STRUCTURED WORKLOAD LINES EDITOR */}
        <section aria-label="Workload Configuration" className="workload-section">
          <div className="workload-section-heading">
            <h2>
              Your workloads <span>{lines.length}</span>
            </h2>
            <button
              type="button"
              onClick={addLine}
              className="button-outline"
            >
              <Plus aria-hidden="true" /> Add workload
            </button>
          </div>

          <div className="workload-list">
            {lines.map((line, idx) => {
              const providerModels = MODEL_CATALOG.filter((m) => m.provider === line.provider);

              return (
                <div
                  key={line.id}
                  className="workload-card"
                >
                  <div className="workload-card-heading">
                    <label htmlFor={`${line.id}-label`} className="sr-only">
                      Workload {idx + 1} name
                    </label>
                    <span className="workload-index">{String(idx + 1).padStart(2, '0')}</span>
                    <input
                      id={`${line.id}-label`}
                      type="text"
                      value={line.label}
                      onChange={(e) => updateLine(idx, { label: e.target.value })}
                      className="workload-name"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${line.label}`}
                        onClick={() => removeLine(idx)}
                        className="remove-workload"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="workload-fields">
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
                    <div>
                      <div className="range-label">
                        <label htmlFor={`${line.id}-prefix`}>
                          Repeated Prefix{' '}
                          {isInferred(line, 'repeatedPrefixShare') && (
                            <span className="inferred-tag">(Inf)</span>
                          )}
                        </label>
                        <span>{Math.round(line.repeatedPrefixShare * 100)}%</span>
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
                      />
                    </div>

                    <div>
                      <div className="range-label">
                        <label htmlFor={`${line.id}-batch`}>
                          24h Batchable{' '}
                          {isInferred(line, 'batchableShare') && (
                            <span className="inferred-tag">(Inf)</span>
                          )}
                        </label>
                        <span>{Math.round(line.batchableShare * 100)}%</span>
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
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {needsReviewConfirm && (
          <div className="review-confirmation" role="status">
            <Calculator aria-hidden="true" />
            <p>
              Review the highlighted fields above. Selecting “Confirm & see what gets cut”
              accepts the extracted values and opens your audit.
            </p>
          </div>
        )}
      </div>
      <footer className="estimate-bar">
        <div className="estimate-bar-inner">
          <div className="estimate-cost">
            <span className="estimate-label">Estimated cut</span>
            <div>
              <s>{report ? formatMoney(report.currentMonthlySpend) : '—'}</s>
              <span aria-hidden="true">→</span>
              <strong>{report ? formatMoney(report.meterlineMonthlySpend) : '—'}<small>/mo</small></strong>
            </div>
          </div>
          <div className="estimate-year">
            <span className="estimate-label">Saved per year</span>
            <strong>{report ? formatMoney(report.totalAnnualSavings) : '—'}</strong>
          </div>
          <button type="button" onClick={showResults} disabled={!report} className="button-signal">
            {needsReviewConfirm ? 'Confirm & see what gets cut' : 'See what gets cut'}
          </button>
        </div>
      </footer>
      </>
      )}

      {view === 'results' && report && (
        <ResultsDashboard
          report={report}
          lines={lines}
          onEdit={showInput}
        />
      )}
    </main>
  );
}