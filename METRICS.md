# Product & Growth Metrics — TokenTrim by Meterline

## North Star Metric
**Qualified High-Savings Reports Saved per Week (`Weekly SQL Audits`)** — defined as the count of unique cost reports saved with an email address where identified monthly savings exceed **$1,000/month**.

**Why this is the right North Star:** TokenTrim is an episodic B2B lead-generation tool—an engineering lead audits their LLM bill once a quarter or after a major launch, not daily. Optimizing for Daily Active Users (DAU) would encourage vanity gimmicks. Weekly SQL Audits directly measures whether TokenTrim attracts real production buyers with enough spend pain to convert into Meterline committed-capacity customers.

## Three Input Metrics That Drive the North Star
1. **Audit Completion Rate (`Completed Audits / Unique Landing Visitors`):** Measures landing page clarity and friction in the intake flow (plain-English AI parser vs. manual form). Target: **≥35%**.
2. **Public Report Share Rate (`Public /report/[id] URLs Created / Completed Audits`):** Measures trust in the numbers and visual shareability of the output—the primary organic growth loop when engineers paste savings cards into Slack or X. Target: **≥20%**.
3. **High-Intent Email Capture Rate (`Emails Submitted / Completed Audits with >$500/mo Savings`):** Measures how compelling the post-result value proposition is before asking for contact info. Target: **≥18%**.

## What We Would Instrument First
1. **Funnel Step Events (PostHog / server logs):** `page_view` → `ai_intake_submitted` (with `success` vs. `fallback_to_manual` flag) → `audit_calculated` (bucketed by savings tier: `<$50`, `$50–$1k`, `>$1k`) → `share_link_copied` → `lead_email_submitted`.
2. **AI Intake Accuracy & Fallback Telemetry:** Track how often users edit `inferredFields` after AI extraction and the percentage of requests hitting the `$5/day` spend cap or schema fallback, so we can tune `INTAKE_SYSTEM_PROMPT` defaults.

## Pivot / Kill Threshold (What Number Makes Us Change Direction)
If after **500 completed audits** from targeted engineering traffic (HN/X/outbound):
- **Email capture on `>$1,000/mo` savings reports stays below 5%**, OR
- **Booked architecture calls from those leads stay below 8%**,

we would stop treating TokenTrim as a standalone web calculator and pivot to a **CLI / SDK log analyzer (`npx meterline-audit`)** that reads local OpenAI/Anthropic request logs directly—removing token-estimation friction completely.

### Mobile Lighthouse Audit (2026-12-17)
URL tested: `https://ai-tracker-cost-cutter.vercel.app` (Emulated Moto G Power, Slow 4G)
- **Performance:** 89 / 100 (FCP 1.1s, LCP 1.1s, CLS 0, TBT 440ms)
- **Accessibility:** 100 / 100
- **Best Practices:** 100 / 100
- **SEO:** 100 / 100