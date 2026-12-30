import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricTile } from "@/components/ui/metric-tile";
import { RangeBar } from "@/components/ui/range-bar";
import { CodeBlock } from "@/components/ui/code-block";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkline } from "@/components/signals/sparkline";
import { ControlsDemo } from "@/components/design/controls-demo";

export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false } };

const SWATCHES: [string, string][] = [
  ["bg", "Page background"], ["surface", "Cards, inputs"], ["surface-2", "Subtle fills"], ["border", "Dividers"], ["text", "Body text"], ["muted", "Secondary text"],
  ["primary", "Actions, links"], ["accent", "Accent"], ["success", "Positive"], ["warning", "Caution"], ["danger", "Error"], ["marker", "Labels on charts"],
];
const SIGNALS = ["signal-1", "signal-2", "signal-3", "signal-4", "signal-5", "signal-6"];
const demoTrace = Array.from({ length: 120 }, (_, i) => Math.sin(i / 6) * 0.4 + Math.exp(-(((i % 40) - 20) ** 2) / 8));

function Section({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="mb-14">
      <h2 className="text-xl font-semibold">{title}</h2>
      {note ? <p className="mt-1 max-w-2xl text-sm text-muted">{note}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function DesignPage() {
  return (
    <PageShell title="Design system" description="Tokens and components used across the app. Light clinical by default; use the theme toggle in the header to see the dark patient-monitor theme. Everything here reads CSS variables from app/globals.css.">
      <Section title="Colour tokens" note="Always use a token (a Tailwind class like bg-surface or var(--primary)), never a raw hex, so both themes work.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {SWATCHES.map(([name, use]) => (
            <div key={name} className="overflow-hidden rounded-md border border-border">
              <div className="h-14" style={{ background: `var(--${name})` }} />
              <div className="bg-surface p-2.5"><div className="font-mono text-xs">--{name}</div><div className="text-xs text-muted">{use}</div></div>
            </div>
          ))}
        </div>
        <h3 className="mb-2 mt-8 text-sm font-semibold">Chart palette (colour-blind-safe, Okabe-Ito derived)</h3>
        <div className="flex flex-wrap gap-3">
          {SIGNALS.map((s) => (<div key={s} className="flex items-center gap-2 text-xs"><span className="h-5 w-8 rounded" style={{ background: `var(--${s})` }} /><span className="font-mono">--{s}</span></div>))}
        </div>
        <p className="mt-3 max-w-2xl text-xs text-muted">Markers on charts are always a <strong>shape</strong> (triangle) as well as a colour; bands are labelled in the legend chips. Never rely on colour alone.</p>
      </Section>

      <Section title="Typography" note="Inter for text, JetBrains Mono for numbers and code. Numbers use tabular figures so readouts do not jitter.">
        <div className="flex flex-col gap-2">
          <p className="text-4xl font-semibold">Heading 1 · 36px</p>
          <p className="text-2xl font-semibold">Heading 2 · 24px</p>
          <p className="text-base">Body text at 16px with comfortable line height for reading documentation and descriptions.</p>
          <p className="text-sm text-muted">Secondary text at 14px, for hints and descriptions.</p>
          <p className="tabular font-mono text-3xl font-semibold">72 bpm · 98 % · 120/80</p>
        </div>
      </Section>

      <Section title="Buttons and badges">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button><Button variant="ghost">Ghost</Button><Button size="sm">Small</Button><Button disabled>Disabled</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge>Neutral</Badge><Badge variant="primary">Primary</Badge><Badge variant="success">Success</Badge><Badge variant="warning">Warning</Badge><Badge variant="danger">Danger</Badge><Badge variant="outline">Outline</Badge>
        </div>
      </Section>

      <Section title="Form controls and navigation"><ControlsDemo /></Section>

      <Section title="Cards, metrics and feedback">
        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader><CardTitle>Card title</CardTitle><CardDescription>A short description</CardDescription></CardHeader><CardContent>Card content goes here.</CardContent></Card>
          <MetricTile label="Heart rate" value="72" unit="bpm" hint="Normal 52–92">
            <RangeBar value={72} low={52} high={92} label="Heart rate" unit="bpm" />
          </MetricTile>
          <MetricTile label="SpO2" value="93" unit="%" tone="warning" badge={<Badge variant="warning"><span aria-hidden>↓</span> Low</Badge>} hint="Low (normal 95–100)">
            <RangeBar value={93} low={95} high={100} label="SpO2" unit="%" />
          </MetricTile>
        </div>
        <div className="mt-4 rounded-md border border-border bg-surface p-4">
          <div className="text-sm font-semibold">Range bars</div>
          <p className="mt-1 text-xs text-muted">Normal range as a bounded band; value encoded by shape as well as colour (circle = normal, left triangle = low, right triangle = high, clamped at the axis edge when far outside).</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div><div className="mb-1 text-xs text-muted">Low (SpO2 93%, normal 95–100)</div><RangeBar value={93} low={95} high={100} label="SpO2" unit="%" /></div>
            <div><div className="mb-1 text-xs text-muted">Normal (HR 72 bpm, normal 52–92)</div><RangeBar value={72} low={52} high={92} label="Heart rate" unit="bpm" /></div>
            <div><div className="mb-1 text-xs text-muted">High, clamped (Glucose 180, normal 70–99)</div><RangeBar value={180} low={70} high={99} label="Fasting glucose" unit="mg/dL" /></div>
          </div>
        </div>
        <div className="mt-4 grid gap-3">
          <Alert>Information: neutral guidance for the user.</Alert>
          <Alert variant="error"><strong>Error:</strong> the engine rejected these parameters.</Alert>
          <Skeleton className="h-10 w-1/2" />
        </div>
      </Section>

      <Section title="Charts and code" note="Waveforms use uPlot (SignalChart); tiny previews use the SVG Sparkline.">
        <div className="monitor-grid mb-4 rounded-md border border-border bg-bg p-3"><Sparkline values={demoTrace} /></div>
        <CodeBlock language="bash" code={'curl "http://localhost:8080/v1/signals/ecg?seed=1"'} />
      </Section>
    </PageShell>
  );
}
