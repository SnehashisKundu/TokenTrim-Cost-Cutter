'use client';

import React, { useState } from 'react';
import { TotalCostReport, WorkloadLine } from '@/types/workload';
import {
  Check,
  Copy,
  TrendingDown,
  Sparkles,
  PhoneCall,
  Bell,
  Mail,
  ShieldCheck,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';

interface ResultsDashboardProps {
  report: TotalCostReport;
  lines: WorkloadLine[];
  existingReportId?: string;
  isPublicView?: boolean;
}

export default function ResultsDashboard({
  report,
  lines,
  existingReportId,
  isPublicView = false,
}: ResultsDashboardProps) {
  const [reportId, setReportId] = useState<string | undefined>(existingReportId);
  const [shareUrl, setShareUrl] = useState<string>(
    existingReportId && typeof window !== 'undefined'
      ? `${window.location.origin}/report/${existingReportId}`
      : ''
  );
  const [copied, setCopied] = useState(false);
  const [showMathDetails, setShowMathDetails] = useState(false);

  // Lead form state
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [monthlySpendBand, setMonthlySpendBand] = useState('$1k - $10k/mo');
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  // Low-savings price drop alert state
  const [alertEmail, setAlertEmail] = useState('');
  const [alertSaved, setAlertSaved] = useState(false);

  const isHighSavings = report.totalMonthlySavings > 1000;
  const isAlreadyEfficient = report.totalMonthlySavings < 50;

  const savingsPct =
    report.currentMonthlySpend > 0
      ? Math.round((report.totalMonthlySavings / report.currentMonthlySpend) * 100)
      : 0;

  const formatMoney = (val: number) =>
    val >= 100 ? `$${Math.round(val).toLocaleString('en-US')}` : `$${val.toFixed(2)}`;

  const leversList = [
    {
      label: '1. Model Right-Sizing (Downgrade)',
      value: report.aggregatedLevers.downgradeSavings,
      color: 'bg-emerald-400',
    },
    {
      label: '2. Prompt Prefix Caching',
      value: report.aggregatedLevers.cachingSavings,
      color: 'bg-teal-400',
    },
    {
      label: '3. Async Batch Pricing (24h)',
      value: report.aggregatedLevers.batchSavings,
      color: 'bg-cyan-400',
    },
    {
      label: '4. Easy-Query Smart Routing (30%)',
      value: report.aggregatedLevers.routingSavings,
      color: 'bg-sky-400',
    },
    {
      label: '5. Meterline Committed Capacity (20%)',
      value: report.aggregatedLevers.committedDiscountSavings,
      color: 'bg-indigo-400',
    },
  ];
  const maxLever = Math.max(...leversList.map((l) => l.value), 1);

  async function handleGenerateShareLink() {
    if (shareUrl) {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      return;
    }

    setSavingStatus('saving');
    setErrorMsg('');
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, lines }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate link');
      setReportId(data.reportId);
      setShareUrl(data.shareUrl);
      await navigator.clipboard.writeText(data.shareUrl);
      setCopied(true);
      setSavingStatus('idle');
      setTimeout(() => setCopied(false), 2500);
    } catch (err: unknown) {
      setSavingStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create share link');
    }
  }

  async function handleSaveAndEmailReport(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setSavingStatus('saving');
    setErrorMsg('');
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          lines,
          lead: {
            email: email.trim(),
            companyName: companyName.trim() || undefined,
            role: role.trim() || undefined,
            monthlySpendBand,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save report');
      setReportId(data.reportId);
      setShareUrl(data.shareUrl);
      setSavingStatus('saved');
    } catch (err: unknown) {
      setSavingStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong');
    }
  }

  async function handlePriceDropSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!alertEmail.trim()) return;
    try {
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          lines,
          lead: { email: alertEmail.trim(), role: 'Price Drop Alert Subscriber' },
        }),
      });
      setAlertSaved(true);
    } catch {
      setAlertSaved(true);
    }
  }

  return (
    <section aria-label="Optimization Results" className="space-y-8">
      {/* SCREENSHOT-WORTHY SUMMARY RIBBON */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/90 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 font-mono">
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
            {savingsPct}% COST REDUCTION
          </span>
          <span className="text-zinc-300">
            {formatMoney(report.totalAnnualSavings)}/yr potential savings across {lines.length}{' '}
            workload{lines.length === 1 ? '' : 's'}
          </span>
        </div>
        <span className="text-zinc-400 font-mono">TokenTrim Audit // Meterline</span>
      </div>

      {/* 1. HEADLINE NUMBERS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5">
          <p className="text-xs font-mono uppercase text-zinc-400">Current Monthly Spend</p>
          <p className="text-3xl font-bold text-zinc-100 mt-2">
            {formatMoney(report.currentMonthlySpend)}
            <span className="text-sm font-normal text-zinc-400">/mo</span>
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5">
          <p className="text-xs font-mono uppercase text-zinc-400">Optimised List Spend</p>
          <p className="text-3xl font-bold text-teal-300 mt-2">
            {formatMoney(report.optimisedMonthlySpend)}
            <span className="text-sm font-normal text-zinc-400">/mo</span>
          </p>
          <p className="text-xs text-zinc-400 mt-1">Via downgrade, caching, batch & routing</p>
        </div>

        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-5">
          <p className="text-xs font-mono uppercase text-emerald-300">With Meterline (20% Off)</p>
          <p className="text-3xl font-bold text-emerald-400 mt-2">
            {formatMoney(report.meterlineMonthlySpend)}
            <span className="text-sm font-normal text-emerald-300/80">/mo</span>
          </p>
          <p className="text-xs text-emerald-300/90 mt-1">Committed capacity + routing gateway</p>
        </div>

        <div className="rounded-xl border border-emerald-500 bg-gradient-to-br from-emerald-950/60 to-zinc-900 p-5">
          <p className="text-xs font-mono uppercase text-emerald-300 flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4" /> Total Annual Savings
          </p>
          <p className="text-3xl font-extrabold text-white mt-2">
            {formatMoney(report.totalAnnualSavings)}
            <span className="text-sm font-normal text-zinc-300">/yr</span>
          </p>
          <p className="text-xs text-emerald-300 mt-1">
            {formatMoney(report.totalMonthlySavings)}/mo saved
          </p>
        </div>
      </div>

      {/* 2. CONDITIONAL BANNER: HIGH SAVINGS (>$1,000/mo) OR HONEST LOW SAVINGS (<$50/mo) */}
      {isHighSavings && (
        <div className="rounded-2xl border border-emerald-500/60 bg-gradient-to-r from-emerald-950/70 via-zinc-900 to-zinc-900 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" /> High-Volume Workload Detected
            </span>
            <h3 className="text-xl font-bold text-white">
              Capture {formatMoney(report.totalAnnualSavings)}/yr without rewriting your app
            </h3>
            <p className="text-sm text-zinc-300 max-w-2xl">
              Meterline’s drop-in OpenAI-compatible gateway handles automatic model routing, prefix caching, and gives you a flat 20% committed-use discount across providers.
            </p>
          </div>
          <a
            href="#save-report-section"
            className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm transition"
          >
            <PhoneCall className="w-4 h-4" /> Book Architecture Call
          </a>
        </div>
      )}

      {isAlreadyEfficient && (
        <div className="rounded-2xl border border-zinc-700 bg-zinc-900/90 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-zinc-100">
              Your stack is already lean ({formatMoney(report.totalMonthlySavings)}/mo delta)
            </h3>
            <p className="text-sm text-zinc-300 max-w-xl">
              We won’t invent fake savings—you’re already near the efficiency frontier for this volume. Drop your email and we’ll alert you the day a provider cuts token prices for your exact models.
            </p>
          </div>
          {alertSaved ? (
            <span className="text-sm font-medium text-emerald-400 flex items-center gap-1.5">
              <Check className="w-4 h-4" /> Subscribed to stack price alerts
            </span>
          ) : (
            <form onSubmit={handlePriceDropSignup} className="flex w-full md:w-auto gap-2">
              <label htmlFor="price-drop-email" className="sr-only">
                Email for price drop alerts
              </label>
              <input
                id="price-drop-email"
                type="email"
                required
                placeholder="you@company.com"
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                className="px-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-sm transition shrink-0"
              >
                <Bell className="w-4 h-4" /> Tell me when prices drop
              </button>
            </form>
          )}
        </div>
      )}

      {/* 3. SAVINGS BY LEVER CHART (ORDERED EXECUTION) */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-white">Where Your Savings Come From</h3>
            <p className="text-xs text-zinc-400">
              Applied sequentially so savings never double-count: caching and batching are computed on the post-downgrade model.
            </p>
          </div>
          {!isPublicView && (
            <button
              type="button"
              onClick={handleGenerateShareLink}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-700 bg-zinc-950 hover:bg-zinc-800 text-xs font-semibold text-zinc-200 transition"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied Public Share URL!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Share Public Report Link
                </>
              )}
            </button>
          )}
        </div>

        <div className="space-y-3 pt-2">
          {leversList.map((lever) => {
            const pct = Math.min(100, Math.round((lever.value / maxLever) * 100));
            return (
              <div key={lever.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-200 font-medium">{lever.label}</span>
                  <span className="font-mono text-zinc-200">{formatMoney(lever.value)}/mo</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${lever.color} transition-all duration-500`}
                    style={{ width: `${lever.value > 0 ? Math.max(pct, 3) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* EXPANDABLE MATH METHODOLOGY ACCORDION */}
        <div className="pt-2 border-t border-zinc-800/80">
          <button
            type="button"
            aria-expanded={showMathDetails}
            onClick={() => setShowMathDetails((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition"
          >
            <Info className="w-3.5 h-3.5" />
            {showMathDetails ? 'Hide calculation order & anti-double-counting rules' : 'How this math works (no double-counting)'}
            {showMathDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showMathDetails && (
            <ol className="mt-3 space-y-1.5 text-xs text-zinc-300 list-decimal list-inside bg-zinc-950/80 p-4 rounded-xl border border-zinc-800">
              <li>
                <strong>Model Downgrade:</strong> Selects the cheapest catalog model meeting your task quality tier (`Tier 1`, `2`, or `3`). All subsequent levers calculate against this model&apos;s rates—never the expensive baseline.
              </li>
              <li>
                <strong>Prompt Caching:</strong> Applies the recommended model&apos;s published cache-read discount strictly to the repeated prefix share of input tokens.
              </li>
              <li>
                <strong>Batch Pricing:</strong> Applies the provider&apos;s 24-hour async batch discount (typically 50%) to the remaining post-cache spend on batchable traffic.
              </li>
              <li>
                <strong>Smart Routing:</strong> If your quality requirement keeps you on a flagship or mid-tier model, assumes 30% of easy queries route to that provider&apos;s small model. Zeroed (`$0`) if already downgraded to a small model.
              </li>
              <li>
                <strong>Meterline Committed Capacity:</strong> Applies a flat 20% committed-use discount on top of your optimised spend.
              </li>
            </ol>
          )}
        </div>
      </div>

      {/* 4. PER-LINE BREAKDOWN & TOP 3 MODELS COMPARISON */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-white">Workload Line Breakdown</h3>
        {report.lineResults.map((item) => (
          <div
            key={item.lineId}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <h4 className="text-base font-bold text-white">{item.label}</h4>
                <p className="text-sm text-zinc-300 mt-1">{item.recommendationReason}</p>
              </div>
              <div className="flex items-center gap-3 text-sm font-mono bg-zinc-950 px-4 py-2 rounded-xl border border-zinc-800">
                <span className="text-zinc-400">{formatMoney(item.currentMonthlyCost)}/mo</span>
                <ArrowRight className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400 font-bold">
                  {formatMoney(item.meterlineMonthlyCost)}/mo
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-zinc-400 border-b border-zinc-800">
                    <th className="pb-2 font-medium">Top Eligible Option</th>
                    <th className="pb-2 font-medium">Provider</th>
                    <th className="pb-2 font-medium">Task Quality</th>
                    <th className="pb-2 font-medium">Base Monthly Cost</th>
                    <th className="pb-2 font-medium">Engineering Trade-Off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {item.topThreeOptions.map((opt, i) => (
                    <tr key={opt.model.id} className="text-zinc-200">
                      <td className="py-2.5 font-semibold flex items-center gap-2">
                        {opt.model.name}
                        {i === 0 && (
                          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            Recommended
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 uppercase font-mono text-zinc-400">
                        {opt.model.provider}
                      </td>
                      <td className="py-2.5">Tier {opt.qualityTier}/3</td>
                      <td className="py-2.5 font-mono">{formatMoney(opt.projectedMonthlyCost)}/mo</td>
                      <td className="py-2.5 text-zinc-300">{opt.tradeOff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* 5. EMAIL REPORT CAPTURE */}
      {!isPublicView && (
        <div
          id="save-report-section"
          className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 md:p-8 space-y-4"
        >
          <div className="flex items-start gap-3">
            <Mail className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-lg font-bold text-white">
                Email Yourself This Audit & Unlock Your Shareable Link
              </h3>
              <p className="text-sm text-zinc-300">
                Get a permanent link with a live Open Graph preview card. Your email and company name are automatically stripped from the public URL.
              </p>
            </div>
          </div>

          {savingStatus === 'saved' ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 space-y-2">
              <p className="text-sm font-semibold text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> Report sent to {email}!
              </p>
              {shareUrl && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <code className="text-xs bg-zinc-950 px-3 py-1.5 rounded border border-zinc-800 text-zinc-300">
                    {shareUrl}
                  </code>
                  <button
                    type="button"
                    onClick={handleGenerateShareLink}
                    className="text-xs px-3 py-1.5 rounded bg-emerald-500 text-zinc-950 font-semibold"
                  >
                    {copied ? 'Copied!' : 'Copy Public URL'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveAndEmailReport} className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="lead-email" className="block text-xs font-medium text-zinc-300 mb-1">
                  Work Email *
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  placeholder="alex@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="lead-company" className="block text-xs font-medium text-zinc-300 mb-1">
                  Company Name (Optional — hidden on public URL)
                </label>
                <input
                  id="lead-company"
                  type="text"
                  placeholder="Acme AI"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="lead-role" className="block text-xs font-medium text-zinc-300 mb-1">
                  Role (Optional)
                </label>
                <input
                  id="lead-role"
                  type="text"
                  placeholder="Staff ML Engineer / Founder"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="lead-spend-band" className="block text-xs font-medium text-zinc-300 mb-1">
                  Current Monthly LLM Spend Band (Optional)
                </label>
                <select
                  id="lead-spend-band"
                  value={monthlySpendBand}
                  onChange={(e) => setMonthlySpendBand(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Under $1k/mo">Under $1k/mo</option>
                  <option value="$1k - $10k/mo">$1k – $10k/mo</option>
                  <option value="$10k - $50k/mo">$10k – $50k/mo</option>
                  <option value="$50k+/mo">$50k+/mo</option>
                </select>
              </div>

              {errorMsg && (
                <p role="alert" className="md:col-span-2 text-xs text-red-400">
                  {errorMsg}
                </p>
              )}

              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingStatus === 'saving'}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-bold text-sm transition"
                >
                  {savingStatus === 'saving' ? 'Saving & Sending...' : 'Email Report & Get Share Link'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}