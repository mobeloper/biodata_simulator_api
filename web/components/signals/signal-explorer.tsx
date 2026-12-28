"use client";
import * as React from "react";
import { Download, Link2, RotateCcw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Field, Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeBlock } from "@/components/ui/code-block";
import { MetricTile } from "@/components/ui/metric-tile";
import { SignalChart } from "./signal-chart";
import type { ControlSpec } from "@/lib/controls";
import { CONDITIONS, PATIENT_DEFAULTS, SEVERITIES, generate, toFhir, toHl7, type Params } from "@/lib/engine";
import { chartFor, getSignalDef } from "@/lib/signals";
import { useUrlParams } from "@/lib/use-url-params";
import { curlFor, fhirCurl, mcpCallFor } from "@/lib/curl";
import { downloadJson, metricItems, prettyJson, truncateDeep, truncateLines } from "@/lib/format";
import { fmt } from "@/lib/utils";
import { hintFor } from "@/lib/hints";

const conditionOptions = Object.entries(CONDITIONS).map(([value, c]) => ({ value, label: c.label }));

export function SignalExplorer({ signalId, controls }: { signalId: string; controls: ControlSpec[] }) {
  const def = getSignalDef(signalId)!;
  const defaults = React.useMemo<Params>(() => ({ ...PATIENT_DEFAULTS, ...def.defaults }), [def]);
  const { params, update, reset } = useUrlParams(defaults);
  const [copied, setCopied] = React.useState(false);
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard unavailable */ }
  };

  const deferred = React.useDeferredValue(params);
  const run = React.useMemo(() => {
    try { return { data: generate(signalId, deferred), error: null as string | null }; }
    catch (e) { return { data: null, error: e instanceof Error ? e.message : String(e) }; }
  }, [signalId, deferred]);

  const model = React.useMemo(() => (run.data ? chartFor(def, run.data.result) : null), [def, run.data]);
  const [hidden, setHidden] = React.useState<string[]>([]);
  const visible = model ? model.overlays.map((o) => o.id).filter((id) => !hidden.includes(id)) : [];
  const [tab, setTab] = React.useState("chart");

  const metrics = metricItems(run.data?.result.metrics);
  const result = run.data?.result;
  const patient = run.data?.patient;
  const summary = result
    ? `${def.title}, seed ${params.seed}${result.durationSec ? `, ${result.durationSec} seconds` : ""}${result.fs ? ` at ${result.fs} hertz` : ""}${model?.overlays.length ? `, with ${model.overlays.map((o) => `${o.at?.length ?? o.bands?.length ?? 0} ${o.label.toLowerCase()}`).join(" and ")}` : ""}`
    : def.title;

  const fhir = React.useMemo(() => (run.data && tab === "fhir" ? truncateDeep(toFhir(signalId, deferred), 12, 160) : null), [tab, signalId, deferred, run.data]);
  const hl7 = React.useMemo(() => (run.data && tab === "hl7" ? truncateLines(toHl7(signalId, deferred)) : null), [tab, signalId, deferred, run.data]);
  const fhirError = tab === "fhir" || tab === "hl7" ? run.error : null;

  const num = (name: string, fallback: number) => (typeof params[name] === "number" ? (params[name] as number) : fallback);

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      {/* ---------------------------------------------------------------- controls */}
      <aside aria-label="Controls" className="lg:sticky lg:top-24 lg:self-start">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Controls</CardTitle>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={copyLink} aria-label="Copy link to this view" title="Copy link"><Link2 aria-hidden className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" onClick={reset} aria-label="Reset all controls" title="Reset"><RotateCcw aria-hidden className="h-4 w-4" /></Button>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {copied ? <p role="status" className="text-xs text-success">Link copied</p> : null}
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Patient</p>
            <Field id="seed" label="Seed" hint="Same seed, same data. Always.">
              <div className="flex gap-2">
                <Input id="seed" type="number" value={String(num("seed", 1))} onChange={(e) => update({ seed: e.target.value === "" ? 1 : Number(e.target.value) })} aria-describedby="seed-hint" />
                <Button variant="outline" size="icon" aria-label="Random seed" title="Random seed" onClick={() => update({ seed: Math.floor(Math.random() * 100000) })}><Shuffle aria-hidden className="h-4 w-4" /></Button>
              </div>
            </Field>
            <Field id="age" label={`Age: ${num("age", 40)}`}>
              <Slider id="age" min={signalId === "spirometry" ? 18 : 0} max={signalId === "spirometry" ? 85 : 100} step={1} value={[num("age", 40)]} onValueChange={([v]) => update({ age: v })} aria-label="Age" />
            </Field>
            <Field id="sex" label="Sex">
              <Select id="sex" value={String(params.sex)} onValueChange={(v) => update({ sex: v })} options={[{ value: "female", label: "Female" }, { value: "male", label: "Male" }]} />
            </Field>
            <Field id="condition" label="Condition" hint={signalId === "spirometry" ? "COPD and asthma simulate an obstructive pattern." : "Changes vitals, rhythm, apnea and glucose profile."}>
              <Select id="condition" value={String(params.condition)} onValueChange={(v) => update({ condition: v })} options={[{ value: "healthy", label: "Healthy" }, ...conditionOptions.filter((o) => o.value !== "healthy")]} />
            </Field>
            <Field id="severity" label="Severity">
              <Select id="severity" value={String(params.severity)} onValueChange={(v) => update({ severity: v })} options={SEVERITIES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} />
            </Field>

            {controls.length ? <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted">{def.title}</p> : null}
            {controls.map((c) => (
              <Field key={c.name} id={`p-${c.name}`} label={c.label} hint={hintFor(c.label, c.description)}>
                {c.kind === "enum" ? (
                  <Select
                    id={`p-${c.name}`}
                    value={params[c.name] === undefined ? "__default" : String(params[c.name])}
                    onValueChange={(v) => update({ [c.name]: v === "__default" ? undefined : v })}
                    options={[{ value: "__default", label: "Default" }, ...(c.options ?? []).map((o) => ({ value: o }))]}
                  />
                ) : (
                  <Input
                    id={`p-${c.name}`}
                    type="number"
                    inputMode="decimal"
                    min={c.min}
                    max={c.max}
                    step={c.step}
                    placeholder="Default"
                    value={params[c.name] === undefined ? "" : String(params[c.name])}
                    onChange={(e) => update({ [c.name]: e.target.value === "" ? undefined : Number(e.target.value) })}
                    aria-describedby={`p-${c.name}-hint`}
                  />
                )}
              </Field>
            ))}
          </CardContent>
        </Card>
      </aside>

      {/* ---------------------------------------------------------------- results */}
      <div className="flex min-w-0 flex-col gap-6">
        {run.error ? <Alert variant="error"><strong>The engine rejected these parameters.</strong> {run.error}</Alert> : null}

        {patient ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Patient</span>
            <Badge variant="outline">{patient.demographics.age} y, {patient.demographics.sex}</Badge>
            {patient.conditions.length ? patient.conditions.map((c) => <Badge key={c.code} variant="primary">{c.label}</Badge>) : <Badge variant="success">Healthy</Badge>}
            {patient.traits.rhythm ? <Badge variant="warning">Rhythm: {patient.traits.rhythm}</Badge> : null}
          </div>
        ) : null}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList aria-label="Output format" className="flex-wrap h-auto">
            <TabsTrigger value="chart">Chart</TabsTrigger>
            <TabsTrigger value="data">Data</TabsTrigger>
            <TabsTrigger value="fhir">FHIR</TabsTrigger>
            <TabsTrigger value="hl7">HL7</TabsTrigger>
            <TabsTrigger value="api">API</TabsTrigger>
          </TabsList>

          <TabsContent value="chart">
            {model ? (
              <div className="flex flex-col gap-3">
                {model.overlays.length ? (
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Ground-truth labels">
                    <span className="text-xs text-muted">Ground-truth labels</span>
                    {model.overlays.map((o) => {
                      const on = !hidden.includes(o.id);
                      return (
                        <button key={o.id} type="button" aria-pressed={on} onClick={() => setHidden((h) => (on ? [...h, o.id] : h.filter((x) => x !== o.id)))}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${on ? "border-primary bg-primary/10 text-text" : "border-border text-muted"}`}>
                          <span aria-hidden className="inline-block h-2 w-2" style={{ background: `var(--${o.color})`, clipPath: o.kind === "marker" ? "polygon(0 0, 100% 0, 50% 100%)" : undefined, borderRadius: o.kind === "band" ? 2 : 0 }} />
                          {o.label} ({o.at?.length ?? o.bands?.length ?? 0})
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                <SignalChart model={model} visibleOverlays={visible} ariaLabel={summary} />
                {model.flowVolume && <SignalChart model={model.flowVolume} ariaLabel="Expiratory flow against expired volume" />}
                <p className="text-xs text-muted">Drag on the chart to zoom, double-click to reset.</p>
              </div>
            ) : run.error ? null : <Alert>This signal has no chart view yet; see the Data tab.</Alert>}

            {metrics.length ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {metrics.map((m) => <MetricTile key={m.key} label={m.label} value={typeof m.value === "number" ? fmt(m.value, signalId === "spirometry" ? 2 : 1) : m.value} unit={m.unit} />)}
              </div>
            ) : null}
          </TabsContent>

          <TabsContent value="data">
            {result ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-muted">Long arrays are shortened here; the download has everything.</p>
                  <Button variant="outline" size="sm" onClick={() => downloadJson(`${signalId}-seed${params.seed}.json`, result)}><Download aria-hidden className="h-4 w-4" />Download JSON</Button>
                </div>
                <CodeBlock language="json" code={prettyJson(truncateDeep(result))} maxHeight={520} />
              </div>
            ) : null}
          </TabsContent>

          <TabsContent value="fhir">
            {fhirError ? <Alert variant="error">{fhirError}</Alert> : fhir ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted">A FHIR R4 Bundle for this patient with this signal as an Observation (waveforms as <code className="font-mono">SampledData</code>). Every resource is tagged as synthetic test data. Long values are shortened.</p>
                <CodeBlock language="fhir+json" code={prettyJson(fhir)} maxHeight={520} />
              </div>
            ) : null}
          </TabsContent>

          <TabsContent value="hl7">
            {fhirError ? <Alert variant="error">{fhirError}</Alert> : hl7 ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted">An HL7 v2.5.1 ORU^R01 message: vitals, labs and this signal as an OBX waveform. Processing id <code className="font-mono">T</code> (test). Long rows are shortened.</p>
                <CodeBlock language="hl7v2" code={hl7} maxHeight={520} />
              </div>
            ) : null}
          </TabsContent>

          <TabsContent value="api">
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted">This page runs the engine in your browser. Self-host the API and the same seed returns the same data:</p>
              <CodeBlock language="bash" code={"git clone https://github.com/mobeloper/biodata_simulator_api && cd biodata_simulator_api\nnpm ci && npm start"} />
              <CodeBlock language="REST" code={curlFor(signalId, deferred)} />
              <CodeBlock language="FHIR R4" code={fhirCurl(signalId, deferred)} />
              <CodeBlock language="MCP (AI agents)" code={mcpCallFor(signalId, deferred)} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
