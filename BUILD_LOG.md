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


## Day 3
2026-12-18
**Hours worked:** 3
**Shipped today:** Recorded Mobile Lighthouse audit scores (`89 / 100 / 100 / 100` on `https://ai-tracker-cost-cutter.vercel.app`). Audited the Concept C (Paper/Ink receipt) redesign spec with Day/Night theme variables and typography (`Fraunces`, `Schibsted Grotesk`, `JetBrains Mono`). Wired the live **Book an architecture call** CTA to `https://cal.id/snehashis` with pre-filled savings context.
**Learned:** Structured A/B follow-ups unlock much sharper UI feedback than open-ended "what do you think?" messages—our first genuine critique directly drove the Concept C visual redesign direction.
**Stuck on:** Still collecting 2 more real developer replies for `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:** Finalize Concept C CSS/theme toggle & `layout.tsx` metadata fix, log remaining customer conversations, and prepare for the Dec 20 finish line.


## Day 4
2026-12-19
**Hours worked:** 3
**Shipped today:** Rolled out the Concept C (Paper/Ink receipt) CSS updates with Day (`#F1ECE2`) and Night (`#12100E`) theme toggling, updated `layout.tsx` metadata/title (`TokenTrim by Meterline`), and refined page layout spacing and dropdown widths. Re-ran Lighthouse mobile audit and verified the full end-to-end flow in an Incognito window (Auto-Fill → Calculate → Email report → PII-stripped `/report/[id]` → `cal.id/snehashis` booking link).
**Learned:** Lighthouse Performance scores fluctuate between runs due to TBT (Total Blocking Time) and browser extensions—testing in an Incognito window gives a much cleaner baseline, and hard borders/solid shadows keep visual stability at `CLS 0`.
**Stuck on:** Nothing major—minor JS bundle/TBT optimization can stay as a post-launch polish item.
**Tomorrow:** Record the 2-minute demo video, finalize `README.md` / `CUSTOMER_CONVERSATIONS.md`, and submit ahead of the Dec 20 deadline.