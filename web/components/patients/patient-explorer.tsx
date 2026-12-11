"use client";
import * as React from "react";
import { RotateCcw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Field, Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { VitalsGrid } from "./vitals-grid";
import { CohortSummary } from "./cohort-summary";
import { CONDITIONS, PATIENT_DEFAULTS, SEVERITIES, getCohort, getPatient, type Params } from "@/lib/engine";
import { useUrlParams } from "@/lib/use-url-params";

const conditionOptions = [{ value: "healthy", label: "Healthy" }, ...Object.entries(CONDITIONS).filter(([k]) => k !== "healthy").map(([value, c]) => ({ value, label: c.label }))];

const MIXES: Record<string, { label: string; mix: Record<string, number> }> = {
  healthy: { label: "General population", mix: {} },
  cardiometabolic: { label: "Cardiometabolic (T2D 20%, hypertension 30%)", mix: { type2_diabetes: 0.2, hypertension: 0.3 } },
  respiratory: { label: "Respiratory (COPD 15%, asthma 15%)", mix: { copd: 0.15, asthma: 0.15 } },
  arrhythmia: { label: "Arrhythmia (AFib 25%, heart failure 10%)", mix: { afib: 0.25, heart_failure: 0.1 } },
  acute: { label: "Acute care (sepsis 10%, fever 20%)", mix: { sepsis: 0.1, fever: 0.2 } },
};

const DEFAULTS: Params = { ...PATIENT_DEFAULTS, n: 500, mix: "cardiometabolic" };

export function PatientExplorer() {
  const { params, update, reset } = useUrlParams(DEFAULTS);
  const num = (k: string, d: number) => (typeof params[k] === "number" ? (params[k] as number) : d);

  const patient = React.useMemo(() => { try { return { value: getPatient(params), error: null as string | null }; } catch (e) { return { value: null, error: e instanceof Error ? e.message : String(e) }; } }, [params]);
  const n = num("n", 500);
  const mixKey = MIXES[String(params.mix)] ? String(params.mix) : "cardiometabolic";
  const deferredN = React.useDeferredValue(n);
  const cohort = React.useMemo(() => getCohort({ seed: num("seed", 1), n: deferredN, mix: MIXES[mixKey].mix }), [params.seed, deferredN, mixKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="patient-h" className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="lg:self-start">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle id="patient-h">One patient</CardTitle>
            <Button variant="ghost" size="icon" onClick={reset} aria-label="Reset all controls" title="Reset"><RotateCcw aria-hidden className="h-4 w-4" /></Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field id="seed" label="Seed" hint="Same seed, same patient. Always.">
              <div className="flex gap-2">
                <Input id="seed" type="number" value={String(num("seed", 1))} onChange={(e) => update({ seed: e.target.value === "" ? 1 : Number(e.target.value) })} />
                <Button variant="outline" size="icon" aria-label="Random seed" title="Random seed" onClick={() => update({ seed: Math.floor(Math.random() * 100000) })}><Shuffle aria-hidden className="h-4 w-4" /></Button>
              </div>
            </Field>
            <Field id="age" label={`Age: ${num("age", 40)}`}>
              <Slider id="age" min={0} max={100} step={1} value={[num("age", 40)]} onValueChange={([v]) => update({ age: v })} aria-label="Age" />
            </Field>
            <Field id="sex" label="Sex"><Select id="sex" value={String(params.sex)} onValueChange={(v) => update({ sex: v })} options={[{ value: "female", label: "Female" }, { value: "male", label: "Male" }]} /></Field>
            <Field id="condition" label="Condition"><Select id="condition" value={String(params.condition)} onValueChange={(v) => update({ condition: v })} options={conditionOptions} /></Field>
            <Field id="severity" label="Severity"><Select id="severity" value={String(params.severity)} onValueChange={(v) => update({ severity: v })} options={SEVERITIES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} /></Field>
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          {patient.error ? <Alert variant="error">{patient.error}</Alert> : null}
          {patient.value ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">{patient.value.demographics.age}-year-old {patient.value.demographics.sex}</h2>
                <Badge variant="outline" className="font-mono">{patient.value.id}</Badge>
                <Badge variant="success">synthetic</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {patient.value.conditions.length ? patient.value.conditions.map((c) => (
                  <Badge key={c.code} variant="primary" title={`ICD-10-CM ${c.icd10} · SNOMED CT ${c.snomed}`}>{c.label} · {c.severity} · ICD-10 {c.icd10}</Badge>
                )) : <Badge variant="success">No chronic condition</Badge>}
                {patient.value.traits.rhythm ? <Badge variant="warning">Rhythm: {patient.value.traits.rhythm}</Badge> : null}
                {patient.value.traits.apneaIndex ? <Badge variant="warning">Apnea index {patient.value.traits.apneaIndex}/h</Badge> : null}
              </div>
              <VitalsGrid patient={patient.value} />
              <p className="text-xs text-muted">Hover a tile for its LOINC code. Highlighted values fall outside the age- and sex-specific reference range used for HL7 abnormal flags.</p>
            </>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="cohort-h" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="cohort-h" className="text-2xl font-semibold">A cohort</h2>
            <p className="mt-1 max-w-xl text-sm text-muted">Patient i of a cohort has seed <code className="font-mono">seed-i</code>, so a bigger cohort extends a smaller one. Export it from the API as CSV, Parquet, FHIR or HL7.</p>
          </div>
          <div className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row sm:items-end">
            <Field id="n" label={`Patients: ${n}`} className="sm:w-48">
              <Slider id="n" min={10} max={2000} step={10} value={[n]} onValueChange={([v]) => update({ n: v })} aria-label="Number of patients" />
            </Field>
            <Field id="mix" label="Condition mix" className="sm:w-72">
              <Select id="mix" value={mixKey} onValueChange={(v) => update({ mix: v })} options={Object.entries(MIXES).map(([value, m]) => ({ value, label: m.label }))} />
            </Field>
          </div>
        </div>
        <CohortSummary summary={cohort.summary} />
      </section>
    </div>
  );
}
