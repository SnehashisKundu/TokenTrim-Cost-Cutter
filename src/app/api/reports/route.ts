import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Resend } from 'resend';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { WorkloadPayloadSchema } from '@/types/workload';
import { generateCostReport } from '@/lib/costEngine';
import { MODEL_CATALOG } from '@/data/models';

const SaveReportSchema = z.object({
  reportId: z.string().uuid().optional(),
  lines: WorkloadPayloadSchema.shape.lines,
  lead: z
    .object({
      email: z.string().email(),
      companyName: z.string().max(120).optional(),
      role: z.string().max(80).optional(),
      monthlySpendBand: z.string().max(50).optional(),
    })
    .optional(),
});

// Simple IP rate limiter for lead submission abuse protection
const leadIpHits = new Map<string, { count: number; resetAt: number }>();

function checkLeadRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = leadIpHits.get(ip);
  if (!entry || now > entry.resetAt) {
    leadIpHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 8) return false;
  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!checkLeadRateLimit(ip)) {
      return NextResponse.json({ error: 'Too many submissions. Try again in a minute.' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = SaveReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid report payload.' }, { status: 400 });
    }

    const { reportId, lines, lead } = parsed.data;
    const costReport = generateCostReport(lines, MODEL_CATALOG);
    const supabase = getSupabaseAdmin();

    if (!supabase) {
      return NextResponse.json(
        { error: 'Database credentials not configured.' },
        { status: 503 }
      );
    }

    let finalReportId = reportId;

    if (finalReportId) {
      const { error } = await supabase
        .from('reports')
        .update({
          workload_lines: lines,
          cost_report: costReport,
          ...(lead && {
            lead_email: lead.email,
            company_name: lead.companyName || null,
            role: lead.role || null,
            monthly_spend_band: lead.monthlySpendBand || null,
          }),
        })
        .eq('id', finalReportId);

      if (error) throw error;
    } else {
      const { data, error } = await supabase
        .from('reports')
        .insert({
          workload_lines: lines,
          cost_report: costReport,
          lead_email: lead?.email || null,
          company_name: lead?.companyName || null,
          role: lead?.role || null,
          monthly_spend_band: lead?.monthlySpendBand || null,
        })
        .select('id')
        .single();

      if (error || !data) throw error;
      finalReportId = data.id;
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin;
    const shareUrl = `${siteUrl}/report/${finalReportId}`;

    // Send transactional email via Resend if lead email was submitted
    if (lead?.email && process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const annualSavingsFmt = Math.round(costReport.totalAnnualSavings).toLocaleString('en-US');
      const monthlySavingsFmt = Math.round(costReport.totalMonthlySavings).toLocaleString('en-US');

      await resend.emails.send({
        from: 'Meterline Optimizer <onboarding@resend.dev>',
        to: lead.email,
        subject: `Your LLM Cost Audit: $${annualSavingsFmt}/yr in potential savings`,
        html: `
          <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
            <h2>Your Meterline LLM Cost Audit is Ready</h2>
            <p>We analyzed your ${lines.length} workload line(s) and found <strong>$${monthlySavingsFmt}/month ($${annualSavingsFmt}/year)</strong> in potential savings.</p>
            <p style="margin: 24px 0;">
              <a href="${shareUrl}" style="background: #0f172a; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: 600;">
                View & Share Your Full Report →
              </a>
            </p>
            ${
              costReport.totalMonthlySavings > 1000
                ? `<p style="background: #f0fdf4; border-left: 4px solid #16a34a; padding: 12px;">
                    <strong>High-Savings Workload Detected:</strong> Want to lock in Meterline's 20% committed-use discount and automated routing gateway? Reply to this email to book a 15-minute architecture review.
                   </p>`
                : ''
            }
            <p style="color: #64748b; font-size: 12px;">Note: Your email and company details are stripped from the public report URL.</p>
          </div>
        `,
      });
    }

    return NextResponse.json({
      reportId: finalReportId,
      shareUrl,
      costReport,
    });
  } catch (err) {
    console.error('Report save error:', err);
    return NextResponse.json({ error: 'Failed to save report.' }, { status: 500 });
  }
}