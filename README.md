# What I build? 
Companies often waste money running routine tasks like ticket tagging or basic support chats on expensive frontier LLMs. I built TokenTrim, a free, no-login audit tool where teams describe their workload in plain English and get a deterministic breakdown of exact savings across model right-sizing, prompt caching, batching, and smart routing—plus a PII-stripped shareable report for their team.


This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

- **Live Deployed App:** https://ai-tracker-cost-cutter.vercel.app

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Production smoke test screenshots

Screenshots from the live production smoke tests are in [`public/screenshots`](public/screenshots). See the [build log](BUILD_LOG.md) for the test summary.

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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


### Mobile Lighthouse Audit (2026-12-17)
URL tested: `https://ai-tracker-cost-cutter.vercel.app` (Emulated Moto G Power, Slow 4G)
- **Performance:** 89 / 100 (FCP 1.1s, LCP 1.1s, CLS 0, TBT 440ms)
- **Accessibility:** 100 / 100
- **Best Practices:** 100 / 100
- **SEO:** 100 / 100