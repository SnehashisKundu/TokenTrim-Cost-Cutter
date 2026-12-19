# Architecture

## Overview

TokenTrim is a Next.js App Router application that turns user-entered LLM workloads into a deterministic cost report. AI-assisted intake is optional; the cost calculation and manual form do not depend on Gemini.

```text
Browser workload form
  ├─ optional plain-English intake ──> POST /api/parse-workload ──> Gemini
  │                                      └─ schema validation and sanitization
  └─ manual or reviewed workload lines
                   │
                   v
          deterministic cost engine
                   │
                   v
             results dashboard
                   ├─ POST /api/reports ──> Supabase reports table
                   │                         └─ optional email via Resend
                   └─ /report/[id] ───────> public report view
```

## Main modules

| Area | Responsibility |
| --- | --- |
| `src/app/page.tsx` | Workload form, theme control, client-side result flow, and browser persistence. |
| `src/types/workload.ts` | Zod schemas and TypeScript types for workload inputs and cost reports. |
| `src/data/models.ts` | Static model, rate, cache, batch, and task-tier catalog. |
| `src/lib/costEngine.ts` | Pure cost and savings calculation; applies levers in a fixed order. |
| `src/lib/intakeParser.ts` | Gemini intake prompt, structured-output schema, and response validation. |
| `src/app/api/parse-workload/route.ts` | Optional AI intake endpoint with input limits, rate checks, timeout, and manual fallback. |
| `src/app/api/reports/route.ts` | Validates and recalculates reports, saves them to Supabase, and optionally sends email through Resend. |
| `src/app/report/[id]/page.tsx` | Public report page; selects report fields without lead contact columns. |
| `src/components/ResultDashboard.tsx` | Results, savings levers, sharing, and lead capture UI. |

## Calculation order

For each workload, the engine calculates current spend, selects the cheapest catalog model meeting the task's minimum tier, then applies prompt-cache savings, batch savings, eligible smart-routing savings, and finally the configured 20% committed-capacity discount. It aggregates each workload into the report after calculating line-level results.

These are modeled estimates based on the static catalog and user-provided or AI-inferred workload inputs. They are not provider invoices or a guarantee of production savings.

## Data and configuration boundaries

- Gemini, Supabase service-role, and Resend credentials are server-side environment variables; see `README.md`.
- Supabase persistence is optional at runtime but required for saved public reports.
- Public report pages omit `lead_email`, `company_name`, `role`, and `monthly_spend_band` from their database selection. Workload details are still visible to anyone with the share URL.
- AI intake uses in-memory rate-limit state. It is not a shared, durable counter across multiple server instances.
- Model rates and quality tiers are compiled into the application from `src/data/models.ts`; they are not fetched live from providers.
