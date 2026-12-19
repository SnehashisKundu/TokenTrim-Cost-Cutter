# Landing Page Copy — TokenTrim by Meterline

## Hero Headline (9 words)
Stop paying frontier prices for routine LLM tokens.

## Subheadline (24 words)
Audit your monthly LLM spend in 30 seconds. See exact savings from model right-sizing, prompt caching, batching, and routing—no login required.

## Primary CTA Copy
- **AI Intake Button:** `Auto-Fill Workload`
- **Calculation Confirmation Button:** `Confirm & Calculate Savings`
- **Lead Capture Button:** `Email Report & Get Share Link`
- **High-Savings Banner CTA:** `Book Architecture Call`

## Social Proof Block *(Mocked — labeled per assignment guidelines)*
> *"We were routing 180k daily support classifications through a flagship model. TokenTrim showed us in two minutes how caching plus tier routing cut our bill by 61% without touching our core agent."*
> — **Rohan Mehta**, Head of Platform Engineering at StackPulse *(Mocked testimonial)*

## Frequently Asked Questions (FAQ)

### 1. Is my data stored?
No workload data is saved when you run a calculation in your browser—form inputs stay locally in your browser's `localStorage`. We only store a report in our database if you explicitly click **Share Public Report Link** or enter your email to receive the audit. Even then, your email and company name are strictly stripped from the public `/report/[id]` URL.

### 2. How accurate is this?
All cost calculations are 100% deterministic and use published per-1M-token, prompt-caching, and batch rates from official provider pricing pages (documented in `PRICING_SOURCES.md`). Levers are applied sequentially—meaning caching and batch discounts are calculated on the *recommended* model rather than double-counting savings on the model you are replacing. Actual production savings may vary by ±10% depending on real-world cache hit rates.

### 3. Do I need to connect my OpenAI or Anthropic API key?
No. TokenTrim never asks for your provider API keys or production logs. You can either describe your workload in plain English or enter approximate monthly request counts and token averages manually.

### 4. How do you decide which cheaper model won't hurt quality?
Every model is mapped to a task-specific quality tier (`Tier 1` to `Tier 3`) across six workload types (`chat`, `classification`, `summarisation`, `code generation`, `RAG/Q&A`, and `agentic`). If you select *"Must stay frontier"*, we never recommend a downgrade—instead, we show savings from caching, batching, and routing only easy queries.

### 5. How does Meterline make money if this audit is free?
TokenTrim is free forever. If your audit uncovers more than $1,000/month in savings, we offer an optional call to set up Meterline's drop-in routing gateway and committed-use capacity, which gives you a flat 20% discount off list token rates.