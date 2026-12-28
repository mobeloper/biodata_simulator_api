# Biodata Simulator web app

A minimal, fast showcase of the engine: every biosignal, synthetic patients and cohorts, and the same data as FHIR R4 and HL7 v2. **It runs the repository's engine in your browser**, so there is no backend to host, it deploys as a static site, and what you see is byte-identical to what the API returns for the same seed.

- Next.js (App Router) + TypeScript, static export, Tailwind CSS v4, Radix primitives, uPlot for waveforms
- No authentication, no cookies, no tracking and no third-party requests (fonts are self-hosted). The only measurement is anonymous page-speed metrics through [Vercel Speed Insights](https://vercel.com/docs/speed-insights) on the production deployment, served from the site's own origin (see Monitoring)
- Light clinical theme by default, with a dark "patient monitor" theme

## Run it
```bash
cd web
npm ci
npm run dev          # http://localhost:3000
npm run lint && npm run typecheck && npm test
npm run build        # static site in web/out
```
Node 20.9 or newer. The root backend does not need to be installed: the UI imports `../engine`, `../formatters` and `../openapi.json` directly (they have no dependencies).

## Where things are
```
app/                 routes: / , /signals , /signals/[name] , /patients , /design
components/ui/       design-system primitives (Button, Card, Tabs, Select, ...)
components/layout/   header, footer, theme toggle, page shell
components/signals/  SignalChart (uPlot), Sparkline, SignalExplorer, SignalCard, gallery
components/patients/ vitals grid, cohort summary, bar chart
components/home/     live monitor panel and the format comparison
lib/engine.ts        THE ONLY file that imports ../engine and ../formatters (typed facade)
lib/signals.ts       signal manifest (title, category, params, label overlays)
lib/chart-model.ts   infers a chart from the SHAPE of a signal result
lib/controls.ts      control specs read from openapi.json (server components only)
lib/url-state.ts, use-url-params.ts   shareable views: state lives in the query string
```
See [docs/design-system.md](../docs/design-system.md) for tokens, components and conventions, and `/design` in the running app for the live style guide.

## Add a signal to the UI
1. Add the generator to the engine and register it in `engine/signals/registry.js` (see the main README). **That is enough**: the gallery and the explorer pick it up automatically, with generic controls and a chart inferred from the result (`samples` → waveform, `leads`/`axes` → multichannel, `values` + `timestamps` → time series, `dailyTotals` → bars).
2. To polish it, add one entry to `MANIFEST` in `lib/signals.ts`: `title`, `category`, `blurb`, which `params` apply (their enums and ranges come from `openapi.json`, so run `npm run openapi` in the repo root), `defaults`, and optionally `overlays` for ground-truth labels (markers or bands).
3. `npm test` includes a smoke test that generates every registered signal and builds its chart model, so a new signal cannot silently break the gallery.

## Deploy on Vercel (free Hobby plan)
1. Import the GitHub repository in Vercel.
2. **Root Directory: `web`**. Framework preset: Next.js. No environment variables are required.
3. Keep **"Include source files outside of the Root Directory in the Build Step"** enabled (the UI imports `../engine`).
4. Optional: set `NEXT_PUBLIC_SITE_URL` to your public URL for canonical links and the sitemap.

Every pull request gets a preview deployment. If you cannot include files outside the root directory, build from the repository root instead: Root Directory empty, build command `cd web && npm ci && npm run build`, output directory `web/out`.

## Monitoring (Vercel Speed Insights)
The production site reports anonymous Core Web Vitals (LCP, INP, CLS, ...) to Vercel Speed Insights, so we can see real-world performance. Vercel documents it as cookie-free; the script and its beacon are served from this site's own origin (`/_vercel/speed-insights/*`).
- **Enable it once** in Vercel: Project, then **Speed Insights**, then **Enable**, and redeploy. Data appears in the same tab after visits. Check the limits of your Vercel plan.
- **Only on production.** `lib/analytics.ts` turns it on when `VERCEL_ENV=production`: local development, preview deployments, forks and any other host make no measurement requests, and the library is not even downloaded there (it is lazy-loaded by `components/layout/analytics.tsx`). The footer discloses it.
- **Opt out:** set `NEXT_PUBLIC_SPEED_INSIGHTS=off` in the Vercel project (or remove the `<Analytics>` line in `app/layout.tsx`).
- It is the only measurement the site does; do not add other analytics (see Conventions).

## Conventions
- Make no runtime network requests beyond the site's own origin (no CDNs, fonts or analytics); the single exception is Vercel Speed Insights (production only, see Monitoring).
- Import the engine **only** through `lib/engine.ts`. Add types there.
- Use design tokens (`bg-surface`, `text-muted`, `var(--primary)`), never raw colours, so both themes work.
- Keep pages as server components and put interactivity in small client components. `lib/controls.ts` pulls the whole OpenAPI document, so import it only from server components and pass specs down as props.
- Charts must be accessible: an `aria-label` summary, shapes (not only colour) for markers, and a text alternative (the Data tab).
- Every view must stay deterministic and shareable (state in the URL, defaults for everything).


## Third-party request check

`npm run test:build` (`scripts/check-no-third-party.mjs`) verifies that the static build (`web/out`) makes no third-party requests (`<script src>`, `<link href>`, `<img src>`, CSS `url(...)`/`@import`, or `fetch("http(s)://...")`).

A `<link>` whose only relation is `canonical` identifies the page without fetching a resource. The check still reports external stylesheets, icons and preloads, even when they use the same host as the canonical URL.

Documented allowlist (non-network namespace/schema URLs):
- `http://www.w3.org/2000/svg` / `https://www.w3.org/2000/svg`
- `http://www.w3.org/1999/xhtml`
- `https://schema.org` / `http://schema.org`
