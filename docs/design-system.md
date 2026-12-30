# Design system

The web app (`web/`) uses one small design system with a medical theme: **light clinical** by default and a dark **patient monitor** theme. It is shown live at `/design` in the running app. Tokens are CSS variables in `web/app/globals.css`; Tailwind CSS v4 maps them to utilities (`bg-surface`, `text-muted`, `border-border`, ...).

## Principles
1. **Calm and trustworthy.** Clinical blue-teal, generous whitespace, restrained shadows. Data is the hero: big monospace numerals, quiet chrome.
2. **Tokens, never raw colours.** Use `bg-surface`, `text-muted`, `var(--primary)`. Both themes then work for free.
3. **Never colour alone.** Chart markers are shapes (triangles) as well as colours; bands are named in the legend chips; every chart has an `aria-label` summary and a text alternative (the Data tab).
4. **Readable by default.** Body text meets 4.5:1 contrast on every surface in both themes; focus rings are always visible; controls are keyboard operable (Radix).
5. **Deterministic and shareable.** Every view's state is in the URL, with defaults for everything.
6. **Quiet motion.** CSS only, and everything respects `prefers-reduced-motion`.

## Colour tokens
| Token | Light | Dark (monitor) | Use |
|---|---|---|---|
| `--bg` | `#f6f9fb` | `#0a1117` | page background |
| `--surface` / `--surface-2` | `#ffffff` / `#eef3f7` | `#111b24` / `#16232e` | cards, inputs / subtle fills |
| `--border` | `#d9e3ea` | `#1e2d39` | dividers |
| `--text` / `--muted` | `#0e2433` / `#566b7d` | `#e6eef3` / `#8aa0b0` | body / secondary text |
| `--primary` (+ `-hover`, `-fg`) | `#0a6e94` | `#3db8e6` | actions, links |
| `--accent` | `#10a39a` | `#2dd4bf` | accent |
| `--success` `--warning` `--danger` | `#12805c` `#9a5b00` `#c4333a` | `#34d399` `#fbbf24` `#f87171` | status |
| `--marker` | `#e5484d` | `#ff6b6b` | labelled events on charts (always a shape) |
| `--trace` | `#0a6e94` | `#34d399` | the main waveform colour |
| `--signal-1..6` | Okabe-Ito derived, colour-blind safe | lighter variants | multi-series charts |

`.monitor` is a surface that is **always dark** (the hero patient monitor), whatever the page theme.

## Typography
Inter Variable for text, JetBrains Mono Variable for numbers and code (self-hosted via `@fontsource-variable`, no CDN). Numbers use tabular figures (`.tabular`) so readouts do not jitter. Headings use tight tracking.

## Shape and elevation
Radii 8 / 12 / 16 px (`rounded-md` / `rounded-lg`), soft card shadow, a subtle ECG-paper grid (`.monitor-grid`) behind charts.

## Components (`web/components/ui`)
Button, Badge, Card, Tabs, Select, Slider, Switch, Tooltip, Skeleton, Alert, CodeBlock (copy button), MetricTile, RangeBar, Field/Input. Domain components: `SignalChart` (uPlot, with marker and band overlays and synced multichannel layouts), `Sparkline` (SVG), `SignalExplorer`, `SignalCard`, `VitalsGrid`, `CohortSummary`, `BarChart`, `MonitorPanel`.

## How to add things
- **A component:** put it in `components/ui` (generic) or a domain folder; style with tokens; add it to `app/design/page.tsx` so it is documented and visible in both themes.
- **A signal view:** register the signal in the engine; it appears automatically. Add a `MANIFEST` entry in `web/lib/signals.ts` to polish it (see `web/README.md`).
- **A page:** add `app/<route>/page.tsx` (server component, with `metadata`), wrap interactive parts in a client component, and wrap anything using `useSearchParams` or `useUrlParams` in `<Suspense>` (required by static export). Add the route to `app/sitemap.ts`.
- **A chart overlay:** return an `Overlay` (`marker` with times, or `band` with `[start, end]` pairs) from the signal's `overlays` function; `SignalChart` draws it.

## Do not
- Import the engine anywhere except `web/lib/engine.ts`.
- Hard-code colours, ranges or enums (control specs are read from `openapi.json`).
- Add runtime network requests (fonts, analytics, CDNs).
