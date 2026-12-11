# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` — runs `nodemon server.js` (ES modules, `"type": "module"`); listens on `PORT` from `.env`, default 8080.
- `npm test` — node:test suite in `test/*.test.js` (single file: `node --test test/engine.test.js`). No linter or build step.
- Firebase function (in `functions/`, separate package, Node 16, CommonJS): `npm run serve` (emulator), `npm run deploy`.

## Architecture

Express API that returns simulated health/biosignal data (shaped like Metriport's API responses).

- `server.js` — app setup (JSON/urlencoded, CORS restricted to `http://localhost:4200`), mounts routes, default `/` route. Much commented-out legacy code (MongoDB, CommonJS) is dead; ignore it.
- `routes/api.routes.js` — exports a function `app => ...` that registers routes on an `express-promise-router` and mounts at root (no `/api` prefix). Endpoints are versioned in the path: `/auth/login/v1`, `/auth/userInfo/v1`, `/health/mock/v1`, `/health/activity/v1`, `/health/sleep/v1`, and `POST /health/metriport/v1` (webhook receiver).
- `controllers/health.controller.js` — handlers. Builds responses from static fixtures in `healthdata/*.js` (user, body, activity, nutrition, sleep, biometrics) combined with random values from `utils/generate.js` (`generate(min, max)` inclusive integer) bounded by realistic ranges in `utils/constants.js`. Also instantiates a Metriport sandbox client.
- `engine/` — pure seeded generation (`rng.js` mulberry32, `reference.js` age/sex norms, `conditions.js` shift profiles, `patient.js`); exposed at `GET /v1/patients`; `engine/signals/` (`beats.js` shared beat times for `ecg`/`ecg12`/`ppg`/`hrv`; `breathing.js` shared apnea events for `resp`/`spo2`; `bp.js` also uses `beats.js`; `activity.js` shared segments/step times for `accel`/`steps`; `eeg.js`; `cgm.js`) at `GET /v1/signals/{ecg,ecg12,ppg,hrv,bp,cgm,resp,spo2,accel,steps,eeg}`; conditions carry `traits` (rhythm, apneaIndex) consumed by the signal handler. New realistic generators go here; `healthdata/` and `utils/` are legacy.
- `formatters/fhir/` — FHIR R4 mapping (`codes.js` code systems/UCUM, `resources.js` resource builders, `bundle.js` Bundles/searchset/NDJSON, `capability.js`); `controllers/fhir.controller.js` serves `/fhir/metadata`, `/fhir/$generate` (route path escaped as `\\$generate` because Express treats `$` as a regex anchor), `/fhir/Patient`. `engine/signals/registry.js` is the single entry point (`runSignal`) used by both `/v1/signals/*` and FHIR. FHIR ids may not contain underscores.
- `formatters/hl7v2/` — HL7 v2.5.1: `er7.js` (escape/parse/MLLP framing), `messages.js` (`buildAdt`, `buildOru`, `buildAck`; shares patient/signals/birth date with FHIR), `mllp.js` (listener + sender); `controllers/hl7.controller.js` serves `/hl7/adt` and `/hl7/oru`; `scripts/hl7-send.js` pushes a message to an MLLP endpoint; `MLLP_PORT` env starts the listener in `server.js`. Field numbers in tests follow the spec (`field(seg, n)` is 1-based; MSH-1 is the separator).
- `engine/cohort.js` (`cohortPatients`, deterministic N-patient cohorts, patient i seed `<seed>-<i>`) and `formatters/export/` (`tables.js` patient/signal tables with label columns, `writers.js` CSV/NDJSON/JSONL/Parquet via `hyparquet-writer`, `llm.js` JSONL `style=text|chat` for patients) served by `controllers/export.controller.js` at `/v1/export/patients` and `/v1/export/signals/:name`; CSV/NDJSON stream, Parquet materializes; the first chunk is generated before headers so bad parameters give a clean 400. `hyparquet` is a devDependency used only in tests.
- `controllers/cohort.controller.js` (`POST|GET /v1/cohorts`; `buildCohort` returns json / FHIR Bundle / FHIR NDJSON / HL7 batch; inline caps per output; `fhir/bundle.js` `patientResources` and HL7 `buildBatch`/`params.patient` allow reusing an existing patient). `openapi/spec.js` generates the OpenAPI 3.1 doc (enums imported from the engine) served at `/openapi.json` and `/docs` (Swagger UI from `swagger-ui-dist`, no CDN); `test/openapi.test.js` fails when routes and spec disagree, so add new endpoints to `openapi/spec.js` and run `npm run openapi` to refresh the committed `openapi.json`. `/healthz` and the docs routes live in `routes/api.routes.js`.
- `mcp/` — MCP server (official SDK, zod 4 input schemas): `server.js` `createMcpServer({allowFileExport, outputDir})` registers 7 tools/3 resources/1 prompt and calls the engine directly (not HTTP); `shape.js` `previewShape` truncates long arrays + adds stats so output fits a context window (`jsonText` caps total size); `stdio.js` (`npm run mcp`, log to stderr only: stdout is the protocol); `http.js` stateless Streamable HTTP at `POST /mcp` (opt-in `MCP_HTTP=true`, optional `MCP_TOKEN` bearer, file export disabled). Tool args are snake_case and mapped to the engine's camelCase in `toParams`. `formatters/export/files.js` writes tables to files inside a directory only. Tests use the SDK client with `InMemoryTransport`.
- `functions/index.js` — standalone Firebase Cloud Function (`metriport`, region us-west2) acting as a Metriport webhook endpoint (answers `ping` with `pong`). Independent of the Express app.

To add a data endpoint: add fixture/ranges in `healthdata/` / `utils/constants.js`, a handler in the controller, and a route in `api.routes.js`.

## Notes

- The README's "Project Tree" is stale and doesn't match the actual layout.
- The legacy Metriport proxy routes (`/health/activity|sleep`, `/auth/*`) return 503 unless `METRIPORT_API_KEY` is set **and** a Metriport SDK is installed. The SDK is intentionally not a dependency (`@metriport/api` was removed from npm, which broke clean installs; `controllers/metriport.client.js` loads `@metriport/api-sdk` lazily, unverified against the live sandbox).
- Dependencies are pinned and audited: keep `npm audit` at 0 (CI enforces `--audit-level=high` for production deps). `express` stays on 4.x because `express-promise-router` 4 needs it; `mongoose`/`save`/`body-parser` were unused and removed. If `npm` fails with `EEXIST` in `~/.npm/_cacache`, pass a throwaway `--cache <dir>` instead of `--force`.
