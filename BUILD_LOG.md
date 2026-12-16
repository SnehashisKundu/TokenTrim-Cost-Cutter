# Build Log — TokenTrim by Meterline

## Day 1
2026-12-16
**Hours worked:** 6
**Shipped today:** Built core workload Zod schemas, 6-provider pricing catalog, sequential cost engine, AI intake endpoint with fallback, accessible results dashboard, Supabase report storage, GitHub Actions CI, and deployed live to Vercel (`https://ai-tracker-cost-cutter.vercel.app`).
**Learned:** Sequential lever application prevents double-counting prompt caching and routing savings after a model downgrade, and Next.js 16 `cacheComponents` requires opting out for dynamic Supabase OG routes.
**Stuck on:** Gemini intake initially returned a 404 on `gemini-2.5-flash`; traced via server error logs and updated to `gemini-3.5-flash-lite`.
**Tomorrow:** Run mobile Lighthouse audit on the live URL, test end-to-end public report sharing, and conduct first developer user interview.


## Day 2
2026-12-17
**Hours worked:** 3
**Shipped today:** Completed live production smoke tests on `https://ai-tracker-cost-cutter.vercel.app` across multi-workload AI intake, edge-case prompts, Resend email delivery, and PII-stripped public `/report/[id]` share links. Captured and embedded production screenshots in `README.md`.
**Learned:** Verifying live Resend + Supabase flows with realistic multi-workload prompts caught subtle formatting details and confirmed zero PII leakage on public report routes.
**Stuck on:** Nothing blocking today; ready for Mobile Lighthouse audit and real customer interviews.
**Tomorrow:** Run Mobile Lighthouse check if not done yet, conduct first 2 real developer/founder interviews for `CUSTOMER_CONVERSATIONS.md`, and ship 1 small UX refinement from their feedback.