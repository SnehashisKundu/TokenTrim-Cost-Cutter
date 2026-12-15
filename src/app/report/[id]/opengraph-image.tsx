import { ImageResponse } from 'next/og';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { TotalCostReport } from '@/types/workload';

export const runtime = 'nodejs';
export const alt = 'Meterline LLM Cost Optimization Report';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = getSupabaseAdmin();

  let currentSpend = 0;
  let annualSavings = 0;
  let lineCount = 0;

  if (supabase) {
    const { data } = await supabase
      .from('reports')
      .select('cost_report, workload_lines')
      .eq('id', id)
      .single();

    if (data?.cost_report) {
      const report = data.cost_report as TotalCostReport;
      currentSpend = Math.round(report.currentMonthlySpend);
      annualSavings = Math.round(report.totalAnnualSavings);
      lineCount = Array.isArray(data.workload_lines) ? data.workload_lines.length : 1;
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          color: '#fafafa',
          padding: '64px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#34d399', letterSpacing: '-0.02em' }}>
            METERLINE // TOKEN AUDIT
          </div>
          <div
            style={{
              fontSize: 20,
              color: '#a1a1aa',
              border: '1px solid #27272a',
              padding: '8px 18px',
              borderRadius: '999px',
            }}
          >
            {lineCount} Workload{lineCount === 1 ? '' : 's'} Analyzed
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ fontSize: 28, color: '#a1a1aa' }}>Potential Annual LLM Savings</div>
          <div style={{ fontSize: 108, fontWeight: 800, color: '#34d399', lineHeight: 1 }}>
            ${annualSavings.toLocaleString('en-US')}/yr
          </div>
          <div style={{ fontSize: 28, color: '#d4d4d8', marginTop: '8px' }}>
            Current baseline spend: ${currentSpend.toLocaleString('en-US')}/month
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#71717a', fontSize: 22 }}>
          <span>Model Downgrade • Prompt Caching • Batching • Routing</span>
          <span>meterline.dev</span>
        </div>
      </div>
    ),
    { ...size }
  );
}