# Unit Economics — TokenTrim Lead-Gen Funnel

## Customer Lifetime Value (LTV) to Meterline
Meterline sells committed-use LLM API capacity at a 20% discount off list price while capturing wholesale volume spreads and routing efficiency margins.
- **Average Converted Customer Spend:** $8,000/month ($96,000/year) in committed API volume.
- **Meterline Net Gross Margin:** **28%** (blend of ~15% wholesale commit spread from upstream providers + ~13% margin gained by routing routine traffic to lower-cost tiers under fixed-price routing contracts).
- **Gross Profit per Customer / Year:** `$96,000 × 0.28 = $26,880/year`.
- **Average Retention:** 24 months (50% annual logo churn in a fast-moving API market, conservative 2-year lifespan).
- **Customer LTV:** `$26,880 × 2 = $53,760` (or **$26,880** on a 1-year payback basis).

## Customer Acquisition Cost (CAC) by GTM Channel
- **Infrastructure & Tool Hosting (Baseline):** ~$45/month (Vercel Pro + Supabase + Resend + <$1/day Gemini Flash intake cap).
- **Channel 1 — Hacker News / X Organic + Viral Report Links:** ~$0 ad spend; ~15 hours of founder/growth engineering time ($750 imputed) yielding ~12 paying customers over 60 days → **CAC ≈ $65**.
- **Channel 2 — Targeted Founder/Eng Outbound (60 startups):** ~20 hours of manual audit prep ($1,000 imputed) yielding ~4 paying customers → **CAC ≈ $250**.
- **Blended CAC:** **~$115 per paying customer** (LTV:CAC ratio > 230x, well above SaaS/infra benchmarks).

## Funnel Conversion Rates Required for Profitability
Assuming a sales-assisted onboarding cost of **$600** per closed customer (solutions engineer call + gateway setup), total fully-loaded CAC is **~$715**. To break even on Year-1 gross profit ($26,880), Meterline only needs **1 paying customer per 37 qualified leads**.

Target funnel math per **1,000 Cold Visitors**:
- **Visitor → Completed Audit:** 35% (350 audits)
- **Completed Audit → Email Captured:** 15% (52 leads)
- **Email Lead → High-Savings Qualified (`>$1,000/mo` savings):** 30% (16 SQLs)
- **SQL → Booked Architecture Call:** 35% (5.6 calls)
- **Call → Closed Paying Customer:** 25% (**1.4 paying customers per 1,000 visitors**)
- **Year-1 Gross Profit per 1,000 Visitors:** `1.4 × $26,880 = $37,632` vs. `~$1,000` total acquisition/onboarding cost.

## Path to $1M ARR in 18 Months
Note: Meterline recognizes net revenue / gross margin spread of **$26,880 ARR per customer** (or $96,000 GMV).
- **Customers Needed for $1M Net ARR:** `$1,000,000 / $26,880 ≈ 38 active paying customers` (or ~11 customers if measured on $96k gross API revenue).
- **What Must Be True:**
  1. **Traffic Volume:** TokenTrim must attract **~28,000 cumulative visitors** over 18 months (~1,550/month) via 2 viral HN/X launches, shared `/report/[id]` cards, and CLI distribution.
  2. **Conversion Consistency:** Maintain ≥15% email capture on audits and ≥25% close rate on `>$1,000/mo` savings calls.
  3. **Gateway Reliability:** Meterline's OpenAI-compatible proxy must add <25ms latency and zero accuracy regressions so Year-1 retention stays ≥80%.