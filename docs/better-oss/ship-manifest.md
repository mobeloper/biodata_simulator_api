# Ship manifest: mobeloper/biodata_simulator_api

<!--
Ship manifest for contributing to this repository with better-oss (https://github.com/mobeloper/better-oss).
The ship-gate runs every command in the first table, in order, in a fresh terminal at the top folder of your
clone, before your pull request opens, and stops the PR if one fails. Setup, once per clone:

  cp docs/better-oss/ship-manifest.md ship-manifest.md
  echo ship-manifest.md >> .git/info/exclude        # keep it out of your PR

Do not delete rows to make the gate pass. If a check fails for a reason your change does not touch, move it to the
second table with today's date and the reason. If you change FHIR or HL7 output (formatters/fhir, formatters/hl7v2),
move the validators row up into the first table and run it: CI runs the same checks on every pull request.
-->

## Must pass before a ship

| Check | Command | Source |
|---|---|---|
| Install dependencies | `npm ci` | .github/workflows/ci.yml, CONTRIBUTING.md "Setup" |
| Unit tests | `npm test` | .github/workflows/ci.yml, CONTRIBUTING.md "Setup" |
| OpenAPI spec is current | `npm run openapi && git diff --exit-code openapi.json` | .github/workflows/ci.yml |
| No known vulnerabilities in production dependencies | `npm audit --omit=dev --audit-level=high` | .github/workflows/ci.yml |

## Excluded, with a dated reason

| Check | Command | Date | Why it doesn't count against this PR |
|---|---|---|---|
| FHIR and HL7 external validators | `bash validation/run.sh all` | 2026-12-11 | Needs Java 17+ and Maven and downloads a 195 MB validator on first run; CI runs it on every PR. Move this row up when your PR changes formatters/fhir or formatters/hl7v2 |
