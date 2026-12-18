'use client';

import React, { useState } from 'react';
import { MODEL_CATALOG } from '@/data/models';
import { TotalCostReport, WorkloadLine } from '@/types/workload';
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  Mail,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';

interface ResultsDashboardProps {
  report: TotalCostReport;
  lines: WorkloadLine[];
  existingReportId?: string;
  isPublicView?: boolean;
  onEdit?: () => void;
}

export default function ResultsDashboard({
  report,
  lines,
  existingReportId,
  isPublicView = false,
  onEdit,
}: ResultsDashboardProps) {
  const [reportId, setReportId] = useState<string | undefined>(existingReportId);
  const [shareUrl, setShareUrl] = useState<string>(
    existingReportId && typeof window !== 'undefined'
      ? `${window.location.origin}/report/${existingReportId}`
      : ''
  );
  const [copied, setCopied] = useState(false);
  const [showMathDetails, setShowMathDetails] = useState(false);
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [monthlySpendBand, setMonthlySpendBand] = useState('$1k - $10k/mo');
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [alertEmail, setAlertEmail] = useState('');
  const [alertSaved, setAlertSaved] = useState(false);
  const [alertSaving, setAlertSaving] = useState(false);

  const isHighSavings = report.totalMonthlySavings > 1000;
  const isAlreadyEfficient = report.totalMonthlySavings < 50;
  const savingsPct =
    report.currentMonthlySpend > 0
      ? Math.round((report.totalMonthlySavings / report.currentMonthlySpend) * 100)
      : 0;
  const formatMoney = (value: number) =>
    value >= 100 ? `$${Math.round(value).toLocaleString('en-US')}` : `$${value.toFixed(2)}`;

  const leversList = [
    { label: 'Model right-sizing', value: report.aggregatedLevers.downgradeSavings },
    { label: 'Prompt prefix caching', value: report.aggregatedLevers.cachingSavings },
    { label: 'Async batch pricing (24h)', value: report.aggregatedLevers.batchSavings },
    { label: 'Easy-query smart routing (30%)', value: report.aggregatedLevers.routingSavings },
    {
      label: 'Meterline committed capacity (20%)',
      value: report.aggregatedLevers.committedDiscountSavings,
    },
  ];
  const maxLever = Math.max(...leversList.map((lever) => lever.value), 1);

  async function handleGenerateShareLink() {
    if (shareUrl) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch (error) {
        setErrorMsg(error instanceof Error ? error.message : 'Could not copy the report link.');
      }
      return;
    }

    setSavingStatus('saving');
    setErrorMsg('');
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, lines }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not generate link');
      setReportId(data.reportId);
      setShareUrl(data.shareUrl);
      await navigator.clipboard.writeText(data.shareUrl);
      setCopied(true);
      setSavingStatus('idle');
      setTimeout(() => setCopied(false), 2500);
    } catch (error: unknown) {
      setSavingStatus('error');
      setErrorMsg(error instanceof Error ? error.message : 'Failed to create share link');
    }
  }

  async function handleSaveAndEmailReport(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;

    setSavingStatus('saving');
    setErrorMsg('');
    try {
      const response = await fetch('/api/reports', {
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
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save report');
      setReportId(data.reportId);
      setShareUrl(data.shareUrl);
      setSavingStatus('saved');
    } catch (error: unknown) {
      setSavingStatus('error');
      setErrorMsg(error instanceof Error ? error.message : 'Something went wrong');
    }
  }

  async function handlePriceDropSignup(event: React.FormEvent) {
    event.preventDefault();
    if (!alertEmail.trim()) return;

    setAlertSaving(true);
    setErrorMsg('');
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          lines,
          lead: { email: alertEmail.trim(), role: 'Price Drop Alert Subscriber' },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save your price alert.');
      setAlertSaved(true);
    } catch (error: unknown) {
      setErrorMsg(error instanceof Error ? error.message : 'Could not save your price alert.');
    } finally {
      setAlertSaving(false);
    }
  }

  return (
    <section className="audit-view" aria-label="Optimization Results">
      <div className="audit-hero">
        <div className="audit-hero-top">
          <div className="audit-hero-inner">
            <p className="audit-eyebrow">
              Audit no. 0001 <span>·</span> {lines.length} workloads <span>·</span> you pay today
            </p>
            <div className="current-spend">
              <span>{formatMoney(report.currentMonthlySpend)}</span>
              <small>/mo</small>
              <i aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="audit-savings">
          <div className="audit-hero-inner">
            <p className="audit-eyebrow">You could pay</p>
            <div className="optimized-spend">
              {formatMoney(report.meterlineMonthlySpend)}
              <small>/mo</small>
            </div>
            <h1>
              That cuts {formatMoney(report.totalAnnualSavings)} a year (
              {formatMoney(report.totalMonthlySavings)} a month).
            </h1>
          </div>
        </div>
      </div>

      <div className="audit-content">
        <section className="audit-levers" aria-labelledby="audit-levers-heading">
          <div className="audit-section-heading">
            <div>
              <h2 id="audit-levers-heading">What got cut</h2>
              <p>
                Applied in order so nothing is counted twice: caching and batching run on the
                post-downgrade model.
              </p>
            </div>
            {!isPublicView && (
              <button type="button" className="text-action" onClick={handleGenerateShareLink}>
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied ? 'Copied' : shareUrl ? 'Copy report link' : 'Share report'}
              </button>
            )}
          </div>

          <div className="lever-list">
            {leversList.map((lever, index) => {
              const percentage = Math.min(100, Math.round((lever.value / maxLever) * 100));
              return (
                <div className="lever-row" key={lever.label}>
                  <div className="lever-label">
                    <span>{index + 1}. {lever.label}</span>
                    <strong>{formatMoney(lever.value)}/mo</strong>
                  </div>
                  <div className="lever-track">
                    <span
                      className={index === 0 ? 'lever-fill lever-fill-primary' : 'lever-fill'}
                      style={{ width: `${lever.value > 0 ? Math.max(percentage, 3) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="math-details">
            <button
              type="button"
              aria-expanded={showMathDetails}
              onClick={() => setShowMathDetails((previous) => !previous)}
            >
              <Info aria-hidden="true" />
              {showMathDetails ? 'Hide calculation details' : 'How this math works'}
              {showMathDetails ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
            </button>
            {showMathDetails && (
              <ol>
                <li>
                  <strong>Model right-sizing:</strong> Selects the lowest-cost catalog model that
                  meets the task quality tier.
                </li>
                <li>
                  <strong>Prompt caching:</strong> Applies published cache-read pricing to repeated
                  input prefixes.
                </li>
                <li>
                  <strong>Batch pricing:</strong> Applies the provider&apos;s 24-hour batch discount
                  to eligible traffic after caching.
                </li>
                <li>
                  <strong>Smart routing:</strong> Routes a portion of easy queries to a cheaper
                  model when the quality bar allows.
                </li>
                <li>
                  <strong>Committed capacity:</strong> Applies the modeled Meterline capacity
                  discount to optimized spend.
                </li>
              </ol>
            )}
          </div>
        </section>

        <section className="audit-workloads" aria-labelledby="audit-workloads-heading">
          <h2 id="audit-workloads-heading">Cut by workload</h2>
          <div className="audit-workload-list">
            {report.lineResults.map((item, index) => {
              const line = lines.find((workload) => workload.id === item.lineId);
              const currentModel = MODEL_CATALOG.find((model) => model.id === line?.modelId);
              return (
                <article className="audit-workload-card" key={item.lineId}>
                  <div className="audit-workload-heading">
                    <div className="audit-workload-description">
                      <p className="workload-kicker">Workload {String(index + 1).padStart(2, '0')}</p>
                      <h3>{item.label}</h3>
                      <p className="recommendation-reason">{item.recommendationReason}</p>
                    </div>
                    <div className="workload-cost">
                      <span>{currentModel?.name ?? 'Current model'}</span>
                      <s>{formatMoney(item.currentMonthlyCost)}</s>
                      <ArrowRight aria-hidden="true" />
                      <strong>{formatMoney(item.meterlineMonthlyCost)}</strong>
                    </div>
                  </div>

                  <div className="audit-table-wrap">
                    <table className="audit-table">
                      <thead>
                        <tr>
                          <th>Option</th>
                          <th>Provider</th>
                          <th>Quality</th>
                          <th>Base cost</th>
                          <th>Trade-off</th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.topThreeOptions.map((option, optionIndex) => (
                          <tr key={option.model.id}>
                            <td>
                              <strong>{option.model.name}</strong>
                              {optionIndex === 0 && <span className="pick-tag">Pick</span>}
                            </td>
                            <td>{option.model.provider}</td>
                            <td>Tier {option.qualityTier}/3</td>
                            <td>{formatMoney(option.projectedMonthlyCost)}/mo</td>
                            <td>{option.tradeOff}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {isHighSavings && (
          <aside className="architecture-cta">
            <div>
              <h2>Capture {formatMoney(report.totalAnnualSavings)}/yr without rewriting your app.</h2>
              <p>
                Meterline&apos;s drop-in OpenAI-compatible gateway handles model routing and prefix
                caching, plus a flat 20% committed-use discount across providers.
              </p>
            </div>
            <a href="#save-report-section">
              <PhoneCall aria-hidden="true" /> Book an architecture call
            </a>
          </aside>
        )}

        {isAlreadyEfficient && (
          <aside className="architecture-cta">
            <div>
              <h2>Your stack is already lean ({formatMoney(report.totalMonthlySavings)}/mo delta).</h2>
              <p>
                We won&apos;t invent fake savings. Get an alert when a provider cuts prices for your
                models.
              </p>
            </div>
            {alertSaved ? (
              <span className="success-message"><Check aria-hidden="true" /> Price alert saved</span>
            ) : (
              <form className="price-alert-form" onSubmit={handlePriceDropSignup}>
                <label className="sr-only" htmlFor="price-drop-email">Email for price alerts</label>
                <input
                  id="price-drop-email"
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={alertEmail}
                  onChange={(event) => setAlertEmail(event.target.value)}
                />
                <button type="submit" disabled={alertSaving}>
                  <Bell aria-hidden="true" />
                  {alertSaving ? 'Saving…' : 'Alert me'}
                </button>
              </form>
            )}
          </aside>
        )}

        {!isPublicView && (
          <section className="clip-report" id="save-report-section">
            <div className="clip-report-heading">
              <div>
                <h2>Clip your report</h2>
                <p>
                  Get a permanent share link with a preview card. Your email and company details
                  stay private.
                </p>
              </div>
              {onEdit && (
                <button type="button" className="text-action" onClick={onEdit}>
                  Edit workloads
                </button>
              )}
            </div>

            {savingStatus === 'saved' ? (
              <div className="report-saved">
                <p><ShieldCheck aria-hidden="true" /> Report saved for {email}.</p>
                {shareUrl && (
                  <div className="share-link">
                    <code>{shareUrl}</code>
                    <button type="button" onClick={handleGenerateShareLink}>
                      {copied ? 'Copied' : 'Copy link'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveAndEmailReport} className="clip-report-form">
                <div>
                  <label htmlFor="lead-email">Work email *</label>
                  <input
                    id="lead-email"
                    type="email"
                    required
                    placeholder="alex@company.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="lead-company">Company (optional)</label>
                  <input
                    id="lead-company"
                    type="text"
                    placeholder="Acme AI"
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="lead-role">Role (optional)</label>
                  <input
                    id="lead-role"
                    type="text"
                    placeholder="Staff ML engineer"
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="lead-spend-band">Monthly spend</label>
                  <select
                    id="lead-spend-band"
                    value={monthlySpendBand}
                    onChange={(event) => setMonthlySpendBand(event.target.value)}
                  >
                    <option value="Under $1k/mo">Under $1k/mo</option>
                    <option value="$1k - $10k/mo">$1k – $10k/mo</option>
                    <option value="$10k - $50k/mo">$10k – $50k/mo</option>
                    <option value="$50k+/mo">$50k+/mo</option>
                  </select>
                </div>
                {errorMsg && <p className="form-error" role="alert">{errorMsg}</p>}
                <button type="submit" className="button-dark" disabled={savingStatus === 'saving'}>
                  <Mail aria-hidden="true" />
                  {savingStatus === 'saving' ? 'Saving report…' : 'Email report & get share link'}
                </button>
              </form>
            )}
          </section>
        )}
      </div>
      <p className="audit-footnote">
        {savingsPct}% estimated reduction · Published provider rates · Deterministic cost math
      </p>
    </section>
  );
}
