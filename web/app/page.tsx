import Link from "next/link";
import { Activity, ArrowRight, Bot, Database, FileJson, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "@/components/ui/code-block";
import { MonitorPanel } from "@/components/home/monitor-panel";
import { FormatCompare } from "@/components/home/format-compare";
import { GithubIcon } from "@/components/ui/icons";
import { GITHUB_URL, cn } from "@/lib/utils";

const FEATURES = [
  { icon: Activity, title: "12 biosignals", body: "ECG (single and 12-lead), PPG, HRV, blood pressure, respiration, spirometry, SpO2, CGM glucose, EEG, accelerometer and steps, with ground-truth labels." },
  { icon: FileJson, title: "FHIR R4 and HL7 v2", body: "The same patient as a FHIR Bundle or an HL7 ADT/ORU message. Checked in CI by the official FHIR validator and HAPI." },
  { icon: Database, title: "Cohorts and export", body: "Thousands of patients with a chosen condition mix, as CSV, NDJSON, JSONL or Parquet, with labels ready for training." },
  { icon: Bot, title: "Built for AI agents", body: "An MCP server and an OpenAPI spec let agents generate and export data on demand." },
];

const TRUST = ["100% synthetic", "Deterministic: same seed, same data", "Validated in CI", "Open source (AGPL-3.0)"];

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-14 sm:px-6 sm:pt-20">
        <Badge variant="primary" className="mb-5">Open source · self-hosted · no real patients</Badge>
        <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] sm:text-6xl">
          Realistic synthetic <span className="text-primary">biosignals</span> and patients.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          Train and test healthcare AI, apps and devices without a single real patient. Every waveform below was generated in your browser by the same engine that powers the API.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/signals" className={cn(buttonVariants({ size: "lg" }))}>Explore the signals <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          <a href={GITHUB_URL} rel="noreferrer" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}><GithubIcon className="h-4 w-4" />View on GitHub</a>
        </div>
      </section>

      <section aria-label="Live demo" className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <MonitorPanel />
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          {TRUST.map((t) => (<li key={t} className="inline-flex items-center gap-1.5"><ShieldCheck aria-hidden className="h-4 w-4 text-success" />{t}</li>))}
        </ul>
      </section>

      <section aria-labelledby="features-h" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="features-h" className="text-2xl font-semibold sm:text-3xl">What you get</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <Card key={title}>
              <CardHeader>
                <span className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><Icon aria-hidden className="h-5 w-5" /></span>
                <CardTitle>{title}</CardTitle>
              </CardHeader>
              <CardContent><p className="text-sm text-muted">{body}</p></CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="formats-h" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 id="formats-h" className="text-2xl font-semibold sm:text-3xl">One seed, every format</h2>
            <p className="mt-3 text-muted">The same 62-year-old patient with atrial fibrillation, as plain JSON, a FHIR R4 Bundle and an HL7 v2 ORU message. Identical data every time, on every machine.</p>
            <Link href="/signals/ecg" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary">Open this in the explorer <ArrowRight aria-hidden className="h-4 w-4" /></Link>
          </div>
          <FormatCompare />
        </div>
      </section>

      <section aria-labelledby="selfhost-h" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-border bg-surface p-6 shadow-card sm:p-8">
          <h2 id="selfhost-h" className="text-2xl font-semibold sm:text-3xl">Self-host in a minute</h2>
          <p className="mt-2 max-w-2xl text-muted">Run the API on your own machine: no accounts, no cloud, nothing leaves your network.</p>
          <CodeBlock className="mt-5" language="bash" code={`git clone ${GITHUB_URL}\ncd biodata_simulator_api && npm ci && npm start\n\ncurl "http://localhost:8080/v1/signals/ecg?seed=1&condition=afib&age=70"`} />
          <div className="mt-5 flex flex-wrap gap-3">
            <a className={cn(buttonVariants({ variant: "outline" }))} href={`${GITHUB_URL}#readme`} rel="noreferrer">Read the docs</a>
            <Link className={cn(buttonVariants({ variant: "ghost" }))} href="/patients">Try patients and cohorts</Link>
            <a className={cn(buttonVariants({ variant: "ghost" }))} href={`${GITHUB_URL}/blob/main/CITATION.cff`} rel="noreferrer">Cite this project (CITATION.cff)</a>
          </div>
        </div>
      </section>
    </>
  );
}
