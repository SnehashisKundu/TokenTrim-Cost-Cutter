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
npm run lint
npm test
npm run build
```

## Production performance checks

Run Lighthouse against a production build, not `npm run dev`. The development server includes Next.js development and hot-reload work that can distort blocking-time results.

```bash
npm run build
npm start
```

Then audit [http://localhost:3000](http://localhost:3000), or audit the deployed app. Lighthouse values vary by device, network, cache, and audit mode; record those conditions with each result.

The shared Lighthouse screenshot from `2026-12-18` showed FCP/LCP of `0.9 s`, Speed Index `2.0 s`, CLS `0`, and TBT `1,200 ms`. The audit was marked as local development while a production URL was also supplied, so confirm the target and mode before treating those numbers as a production baseline.

## Production smoke tests

Screenshots from production smoke tests are in [`public/screenshots`](public/screenshots). See [`BUILD_LOG.md`](BUILD_LOG.md) for the test summary.

| Workflow | Screenshot |
| --- | --- |
| Workload intake | ![Workload intake](public/screenshots/workload.png) |
| Workload submission | ![Workload submission](public/screenshots/wload.png) |
| Cost calculation | ![Cost calculation](<public/screenshots/before calculating.png>) |
| Results dashboard | ![Results dashboard](public/screenshots/dashboard.png) |
| Savings graph | ![Savings graph](<public/screenshots/savings graph.png>) |
| Email delivery | ![Email delivery](public/screenshots/email.png) |
| Public report, page 1 | ![Public report, page 1](public/screenshots/report1p.png) |
| Public report, page 2 | ![Public report, page 2](public/screenshots/report2p.png) |
