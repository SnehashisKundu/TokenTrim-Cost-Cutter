# Retrospective

## What is working well

- Workload inputs have a shared Zod schema, so manual and AI-assisted paths use the same validation boundary.
- The cost engine applies savings levers sequentially, avoiding counting cache or routing savings against a pre-downgrade model.
- AI intake is optional and has a manual-entry fallback.
- Public report rendering selects report data without the lead contact columns.

## What needs attention

- The model catalog contains static rates and qualitative task tiers. Source URLs are recorded, but a last-verified date and independent benchmark evidence are not.
- The rate limiter and daily request counter are in-memory, so they do not enforce a global limit across multiple server instances.
- No customer interview notes are currently included. The planned interviews mentioned in `BUILD_LOG.md` are not evidence that interviews happened.
- The performance note in `README.md` describes an audit with an ambiguous target/mode; it should not be presented as a production baseline.
- Production usage, conversion, retention, and unit-cost data are not documented.

## Next actions

1. Verify model prices and cache/batch assumptions against provider documentation and record the verification date.
2. Run Lighthouse against the deployed production URL with the device and throttling conditions recorded.
3. Conduct and document real developer interviews, with consent and personal information removed.
4. Add appropriate shared rate limiting and usage instrumentation before treating the AI request cap as a global budget control.
5. Establish funnel and cost metrics before making traction or profitability claims.
