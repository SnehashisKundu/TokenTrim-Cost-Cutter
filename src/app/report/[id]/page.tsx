import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { TotalCostReport, WorkloadLine } from '@/types/workload';
import ResultsDashboard from '@/components/ResultDashboard';

type Props = { params: Promise<{ id: string }> };

async function getPublicReport(id: string) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  // Explicitly omit PII columns (lead_email, company_name, role, monthly_spend_band)
  const { data, error } = await supabase
    .from('reports')
    .select('id, created_at, workload_lines, cost_report')
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return {
    id: data.id as string,
    createdAt: data.created_at as string,
    lines: data.workload_lines as WorkloadLine[],
    report: data.cost_report as TotalCostReport,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReport(id);
  if (!record) return { title: 'Report Not Found | Meterline' };

  const savings = Math.round(record.report.totalAnnualSavings).toLocaleString('en-US');
  return {
    title: `$${savings}/yr Potential LLM Savings — Meterline Cost Audit`,
    description: `Breakdown across ${record.lines.length} LLM workload(s) using model tiering, prompt caching, batching, and routing.`,
    openGraph: {
      title: `$${savings}/yr Potential LLM Savings — Meterline`,
      description: 'See how model right-sizing and caching cut API spend without sacrificing quality.',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `$${savings}/yr Potential LLM Savings — Meterline`,
      description: 'LLM API cost audit powered by Meterline.',
    },
  };
}

export default async function PublicReportPage({ params }: Props) {
  const { id } = await params;
  const record = await getPublicReport(id);
  if (!record) notFound();

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Meterline Public Cost Audit
            </span>
            <h1 className="text-2xl font-bold mt-1">Shared Workload Optimization Report</h1>
            <p className="text-sm text-zinc-400">
              Personal and company identifiers have been stripped from this public view.
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-emerald-500 text-zinc-950 font-semibold text-sm hover:bg-emerald-400 transition"
          >
            Run Your Own Audit →
          </Link>
        </div>

        <ResultsDashboard
          report={record.report}
          lines={record.lines}
          existingReportId={record.id}
          isPublicView={true}
        />
      </div>
    </main>
  );
}