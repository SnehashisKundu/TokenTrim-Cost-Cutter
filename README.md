# TokenTrim

TokenTrim is a free LLM workload cost-audit tool. Describe a workload or enter its details manually to compare current spend with potential savings from model right-sizing, prompt caching, batch pricing, and smart routing. Reports can be saved and shared with a team.

**Live app:** [ai-tracker-cost-cutter.vercel.app](https://ai-tracker-cost-cutter.vercel.app/)

## Features

- Turn a plain-English workload description into editable workload fields.
- Calculate estimated monthly and annual savings from published model pricing.
- Review a detailed cost report and save a shareable report.
- Optionally email the report.
- Keep workload inputs in the browser so they are restored on return.

## Tech stack

- Next.js App Router, React, and TypeScript
- Tailwind CSS
- Zod for request and workload validation
- Gemini for optional plain-English workload intake
- Supabase for saved reports and Resend for optional email delivery

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

Set local values in `.env.local` and deployment values in the hosting provider's environment settings. Never commit API keys or service-role credentials; keep secret keys server-side.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | Enables AI workload intake. Without it, users can enter workloads manually. |
| `NEXT_PUBLIC_SUPABASE_URL` | For saved reports | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | For saved reports | Server-only key used to save and read reports. |
| `RESEND_API_KEY` | No | Enables report emails. |
| `NEXT_PUBLIC_SITE_URL` | No | Base URL used in report links; defaults to the request origin. |
| `DAILY_LLM_REQUEST_CAP` | No | Daily AI-intake request cap; defaults to `2000`. |

## Checks

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

These checks also run in GitHub Actions for pushes and pull requests targeting `main`.

## Production performance checks

Run Lighthouse against a production build, not `npm run dev`. The development server includes Next.js development and hot-reload work that can distort blocking-time results.

```bash
npm run build
npm start
```

Then audit [http://localhost:3000](http://localhost:3000), or audit the deployed app. Lighthouse values vary by device, network, cache, and audit mode; record those conditions with each result.

The shared Lighthouse screenshot from `2026-12-18` showed FCP/LCP of `0.9 s`, Speed Index `2.0 s`, CLS `0`, and TBT `1,200 ms`. The audit was marked as local development while a production URL was also supplied, so confirm the target and mode before treating those numbers as a production baseline.

## Product walkthrough

Screenshots are grouped by workflow and theme. The image assets are in [`public/ss`](public/ss).

### 01–02 · Configure workloads

| **01 · Day theme** | **02 · Night theme** |
| --- | --- |
| <img src="public/ss/01-workload-setup-day.png" alt="Workload setup in day theme" width="420"> | <img src="public/ss/02-workload-setup-night.png" alt="Workload setup in night theme" width="420"> |

### 03–04 · Review the results dashboard

The dashboard compares current and optimized monthly spend, ranks the savings levers, and shows recommendations by workload.

| **03 · Night theme** | **04 · Day theme** |
| --- | --- |
| <img src="public/ss/03-results-dashboard.png" alt="Results dashboard in night theme" width="340"> | <img src="public/ss/04-results-dashboard-day.png" alt="Results dashboard in day theme" width="340"> |

### 06–08 · Review the cost report

| **06 · Report** | **07 · Report detail** | **08 · Day theme** |
| --- | --- | --- |
| <img src="public/ss/06-cost-report.png" alt="Cost report" width="340"> | <img src="public/ss/07-cost-report-detail.png" alt="Detailed cost report" width="230"> | <img src="public/ss/08-cost-report-day.png" alt="Cost report in day theme" width="230"> |

### 09–12 · Book an architecture call

| **09 · Call workflow** | **10 · Call reference** | **11 · Booking confirmation** |
| --- | --- | --- |
| <img src="public/ss/09-architecture-call.png" alt="Architecture call workflow" width="340"> | <img src="public/ss/10-call-reference.png" alt="Architecture call reference" width="340"> | <img src="public/ss/11-booking-confirmation.png" alt="Call booking confirmation" width="340"> |

**12 · [Open the discovery-call confirmation PDF](public/ss/12-discovery-call-confirmation.pdf)**

### 13–14 · Email the report

| **13 · Report email** | **14 · Email audit** |
| --- | --- |
| <img src="public/ss/13-report-email.png" alt="Report email delivery" width="420"> | <img src="public/ss/14-report-email-audit.png" alt="Email audit" width="420"> |

## Project documentation

- [Architecture](ARCHITECTURE.md) · [Development log](DEVLOG.md) · [Build log](BUILD_LOG.md) · [Retrospective](RETRO.md)
- [Tests](TESTS.md) · [Pricing sources](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md) · [AI prompts](PROMPTS.md)
- [Go-to-market notes](GTM.md) · [Unit economics](UNIT_ECONOMICS.md) · [Customer conversations](CUSTOMER_CONVERSATIONS.md)
- [Landing page copy](LANDING_COPY.md) · [Product metrics](METRICS.md)
