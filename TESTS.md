# Tests and Verification

## Automated checks

The package scripts are defined in `package.json`:

```bash
npm test
npm run lint
npm run build
```

The Vitest suites currently cover:

- Provider catalog presence for OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq, with flagship, mid, and small tiers.
- Cost calculations, sequential savings levers, routing eligibility, and multi-workload aggregation.
- Zod workload validation, valid structured intake, malformed JSON, invalid numeric input, and hallucinated model-ID handling.

The current test files are `src/lib/costEngine.test.ts` and `src/lib/intakeParser.test.ts`.

## Manual production checks recorded

`BUILD_LOG.md` records production smoke tests on 2026-12-17 for multi-workload intake, edge-case descriptions, Resend delivery, and public report sharing. These are historical log entries, not a substitute for rerunning the checks against the current deployment.

Recommended manual checks when integrations are configured:

1. Submit a plain-English description and verify inferred values are marked for review.
2. Exercise blank, oversized, malformed, and unavailable-AI input paths; confirm manual entry remains usable.
3. Save a report, open its share URL, and verify lead contact fields are not exposed.
4. Send a report email with Resend configured and verify the link and savings copy.
5. Check day/night themes and narrow mobile widths.

## CI status

No `.github/workflows` directory is present in this checkout, so this repository state cannot establish that GitHub Actions is green on the latest commit. Run the checks above locally and verify the hosting/repository CI directly before answering a CI-status question.
