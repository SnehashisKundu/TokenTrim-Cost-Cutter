# Go-To-Market Plan — TokenTrim by Meterline

## Exact Target User
**Staff/Principal AI Engineers, Heads of Platform, and Technical Co-Founders** at **Seed to Series B B2B SaaS companies** spending **$3,000 to $40,000/month** on LLM APIs (typically 5–30 engineers, post-product-market-fit, scaling usage faster than gross margins). They own the OpenAI/Anthropic bill directly and report infrastructure spend to the CEO or board.

## The Trigger Moment
Three concrete events push this buyer to search for a solution:
1. **The AWS/OpenAI End-of-Month Invoice Shock:** Monthly LLM spend crosses $5k–$10k for the first time after a feature launch, and gross margins drop below 70%.
2. **Board/Investor Margin Review:** An investor asks why inference COGS scales linearly with customers.
3. **Search Queries:** They search *"reduce OpenAI API bill"*, *"prompt caching vs fine tuning cost"*, *"LLM model router benchmark"*, or *"when to switch from GPT to Claude Haiku / Llama"*.

## Where They Spend Time Online
- **Communities & Forums:** Hacker News (`Show HN` / `Ask HN` inference threads), r/LocalLLaMA, r/LLMDevs, and Latent Space / MLOps Community Discord servers.
- **Newsletters:** *Ben's Bites*, *The Neuron*, *Ahead of AI* (Sebastian Raschka), and *Import AI*.
- **X (Twitter) Lists:** AI infrastructure engineers following Simon Willison, Swyx, Chip Huyen, and Groq/OpenRouter engineering threads.

## First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–7 — Launch on Hacker News & X with a Real Tear-Down (Target: 45 users):** Publish a `Show HN` post titled *"Show HN: Free calculator showing how much prompt caching + tier routing cuts your LLM bill"* paired with a transparent X thread auditing 3 common open-source RAG/agent architectures using public shareable report links (`/report/[id]`).
2. **Days 8–18 — Direct Founder/Eng-Lead Outbound via GitHub & Discord (Target: 35 users):** Identify 60 Seed/Series A startups actively shipping LLM features (via GitHub repos importing `openai`/`anthropic` SDKs andYC launch directories). Send a personalized 3-sentence DM offering a pre-filled TokenTrim audit link for their public product workflow—no sales pitch, just the numbers.
3. **Days 19–30 — Viral Share Loop & Newsletter Features (Target: 20 users):** Every generated report includes a 1-click public URL with a dynamic Open Graph savings card (`$XX,XXX/yr saved`) designed to be pasted into internal Slack `#engineering` channels and X threads, plus pitching a guest cost-benchmark blurb to *MLOps Community* and *Latent Space*.

## Proprietary Distribution Channel Only Meterline Can Use
**Meterline Gateway Telemetry & Onboarding Benchmarks:** Because Meterline operates a live routing gateway and committed-capacity pool, Meterline can publish a monthly *"Anonymized LLM Spend & Routing Efficiency Index"* using real production token ratios across thousands of workloads—and embed TokenTrim directly inside Meterline's SDK CLI (`npx meterline audit`) so any developer inspecting local logs gets an instant savings link.

## Good Week-1 Numbers
- **Unique Calculator Runs:** 350+ completed workload audits
- **Shareable Report Links Generated:** 75+ public URLs created (~21% share rate)
- **Qualified Emails Captured (Spend > $1k/mo):** 40+ leads
- **High-Savings Calls Booked (Savings > $1,000/mo):** 6+ discovery calls