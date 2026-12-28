# Contributing

Thanks for helping build an open-source synthetic healthcare data generator! All skill levels welcome — clinicians, data scientists, backend and standards (FHIR/HL7) people.

## Find something to work on
The roadmap is the GitHub issue tracker; [ROADMAP.md](ROADMAP.md) shows it by milestone and is regenerated from GitHub (`npm run sync:roadmap`).
- New to the project: [good first issue](https://github.com/mobeloper/biodata_simulator_api/issues?q=is%3Aopen+label%3A%22good+first+issue%22) (beginner-sized, with acceptance criteria and code pointers).
- Anything else: [help wanted](https://github.com/mobeloper/biodata_simulator_api/issues?q=is%3Aopen+label%3A%22help+wanted%22). Labels: area (`fhir`, `hl7`, `signals`, `engine`, `export`, `mcp`, ...), `difficulty: beginner|intermediate|advanced`, `epic` (large; start with a design discussion), `clinical-review` (needs a clinician or biomedical engineer).
- Comment on the issue to claim it before you start, so two people do not do the same work, and link your PR with `Closes #N`.
- Our own validators found real bugs in the generated FHIR (milestone **v0.2**): fixing those is the most valuable first contribution.

## Contributing with better-oss (recommended)
[better-oss](https://github.com/mobeloper/better-oss) is a Claude Code plugin that grades each step of a contribution against written rubrics (is the issue free and small, is the repro rerunnable, does the plan match the issue, does the PR do what it says) and runs this repository's checks before a PR opens. **It grades and drafts; you post every comment and open every PR yourself.** It is pre-1.0 and tested on macOS. If you use Claude Code to contribute here, follow these rules; if you do not, the [pull request rules](#pull-request-rules) below still apply.

**Install** (needs [Claude Code](https://claude.com/claude-code), Python 3.9+, `git` and `gh` logged in; Node 18+ for the installer):
```bash
npx better-oss-cli init
```
or, inside Claude Code: `/plugin install better-oss --marketplace mobeloper/better-oss`, then `/better-oss:init`. Restart Claude Code afterwards. `/better-oss:init --check` verifies your setup.

**Rules**
1. **Make the tool yours first.** Edit `~/.claude/better-oss/voice-guide.md`, `fit-profile.md` and `search-strategy.md`. Until you do, the shipped examples are enforced.
2. **Choose an issue with `/better-oss:issue-select https://github.com/mobeloper/biodata_simulator_api/issues/N`.** Only take issues that are open, unclaimed and have no open pull request ([ROADMAP.md](ROADMAP.md) shows 🔧 for issues that already have one). `/better-oss:issue-scout` can search for candidates.
3. **Claim with a graded comment.** For bugs, write a repro report and claim comment from `defaults/templates/` and run `/better-oss:repro-check`. For `epic` or `difficulty: advanced` issues, post a plan and run `/better-oss:plan-check`, and wait for a maintainer reply before you write code.
4. **Set up the ship manifest** (once per clone): `cp docs/better-oss/ship-manifest.md ship-manifest.md` then `echo ship-manifest.md >> .git/info/exclude`. It lists the checks this repository requires (`npm ci`, `npm test`, the OpenAPI freshness check, `npm audit`). Do not delete a row to get past the gate; move a check to the second table with a date and a reason instead.
5. **Branch from the latest `main`, one issue per branch.** Do not bundle unrelated files into a PR.
6. **Open the PR through Claude Code**, so the ship-gate runs this repository's checks and then `/better-oss:pr-precheck` before it opens. Draft the description from `pr-draft.md` and `test-evidence.md`, link the issue with `Closes #N`, and fill in the repository's [PR template](.github/pull_request_template.md).
7. **After the PR is open, use `/better-oss:monitor`** to draft your next move (review reply, rebase plan, nudge). You post it.
8. **You are responsible for every line you submit.** Understand and be able to explain your change. If a rule in this file conflicts with better-oss's defaults, this file wins.

## Working on the web app
The frontend lives in `web/` (see [web/README.md](web/README.md) and the [design system](docs/design-system.md)). Run `cd web && npm ci && npm run lint && npm run typecheck && npm test && npm run build` before opening a PR; CI runs the same. Import the engine only through `web/lib/engine.ts`, use design tokens instead of raw colours, keep charts accessible (text summary, shapes not only colour), and keep the site static with no third-party requests. A new engine signal needs no UI work to appear; add a manifest entry in `web/lib/signals.ts` to polish it.

## Pull request rules
These apply to every PR, with or without better-oss, and are what `/better-oss:pr-precheck` and maintainers check against.
- Based on current `main`; contains only files related to the linked issue (no unrelated tests or config).
- Tests added or updated, and `npm test` passes. New generators and profiles are deterministic (`engine/rng.js`) and have a cohort-mean or bounds test.
- Adding or renaming a condition, signal, endpoint or response field: update `openapi/spec.js`, run `npm run openapi` and commit `openapi.json` (CI fails if it is stale), update the lists and counts in the docs (README, ROADMAP, `llms.txt`, FAQ) and add a line to `CHANGELOG.md`.
- Changing FHIR or HL7 output: run `bash validation/run.sh all` (see above); CI runs it too.
- Clinical values cite a source in a code comment and in the PR description. Everything is synthetic; never include real patient data.
- Do not change `.github/workflows/`, `Dockerfile`, `docker-compose.yml` or dependencies unless the issue asks for it, and keep `npm audit --omit=dev` clean.

## Ways to help
- **Clinical review**: check reference ranges in `engine/reference.js` and condition shifts in `engine/conditions.js`; cite sources in your PR.
- **Add a condition**: see [docs/adding-a-condition.md](docs/adding-a-condition.md).
- **Signals**: ECG, PPG, HRV, BP, CGM, respiration, spirometry, SpO2, accelerometer and EEG generators exist in `engine/signals/`; improvements to realism, new rhythms or morphologies, multi-channel EEG, gyroscope/GPS and temperature are welcome.
- **Standards**: FHIR R4 and HL7 v2 output exist in `formatters/`; help is wanted to validate them with the official tools, add resource types (Encounter, MedicationStatement, DiagnosticReport, Device) and standard codes for waveforms.
- **Docs, tests, bug reports.** Look for issues labeled `good first issue`.

## Validating FHIR/HL7 changes
If you touch `formatters/fhir/` or `formatters/hl7v2/`, run `bash validation/run.sh all` (needs Java 17+ and Maven; see the README). CI runs the same checks.

## Setup
```bash
npm ci            # reproducible install from package-lock.json (same as CI)
cp .env.sample .env
npm test          # node:test, files in test/*.test.js
npm start
```

## Ground rules
1. **Never commit real patient data or secrets.** All data must be synthetic.
2. **Determinism**: generators take a seed and must return identical output for identical input. Use `engine/rng.js`, never `Math.random()`.
3. **Physiologic bounds**: clamp outputs to plausible limits and add tests (cohort means, bounds).
4. Cite sources for clinical values. Reference data is for simulation, not clinical use.
5. Keep PRs focused; include tests and update docs.

By contributing you agree your work is licensed under AGPL-3.0-or-later. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
