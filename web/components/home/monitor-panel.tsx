"use client";
import * as React from "react";
import { Sparkline } from "@/components/signals/sparkline";
import { generate, type Patient } from "@/lib/engine";
import { cn, fmt } from "@/lib/utils";

const SCENARIOS = [
  { id: "healthy", label: "Healthy" },
  { id: "afib", label: "Atrial fibrillation" },
  { id: "sleep_apnea", label: "Sleep apnea" },
  { id: "type2_diabetes", label: "Type 2 diabetes" },
] as const;

function Readout({ label, value, unit, tone = "var(--trace)" }: { label: string; value: string; unit: string; tone?: string }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wider text-muted">{label}</div>
      <div className="tabular font-mono text-3xl font-semibold leading-tight sm:text-4xl" style={{ color: tone }}>{value}</div>
      <div className="text-xs text-muted">{unit}</div>
    </div>
  );
}

/** Live demo: one seeded patient, ECG + PPG from the shared beats, vitals from the patient. Switch the condition to see it change. */
export function MonitorPanel() {
  const [scenario, setScenario] = React.useState<(typeof SCENARIOS)[number]["id"]>("healthy");

  const data = React.useMemo(() => {
    const base = { seed: 7, age: 62, sex: "male", condition: scenario };
    const ecg = generate("ecg", { ...base, durationSec: 8, fs: 125 });
    const ppg = generate("ppg", { ...base, durationSec: 8, fs: 125 });
    return { ecg: ecg.result.samples ?? [], ppg: ppg.result.samples ?? [], patient: ecg.patient as Patient, rhythm: String(ecg.result.rhythm ?? "sinus") };
  }, [scenario]);

  const v = data.patient.vitals;
  const warn = "#fbbf24";
  return (
    <div className="monitor overflow-hidden rounded-lg border shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-muted">
          <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-[var(--trace)]" />
          <span>LIVE · synthetic patient, 62 y, seed 7</span>
        </div>
        <div role="group" aria-label="Choose a condition" className="flex flex-wrap gap-1.5">
          {SCENARIOS.map((s) => (
            <button key={s.id} type="button" aria-pressed={scenario === s.id} onClick={() => setScenario(s.id)}
              className={cn("cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors", scenario === s.id ? "border-[var(--trace)] bg-[var(--trace)] text-[#04141c]" : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]")}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-0 md:grid-cols-[1fr_220px]">
        <div className="monitor-grid relative flex flex-col justify-center gap-2 px-4 py-5">
          <div className="relative">
            <div className="mb-1 flex items-center gap-2 text-xs text-muted"><span style={{ color: "var(--trace)" }}>ECG</span><span>rhythm: {data.rhythm}</span></div>
            <Sparkline values={data.ecg} className="glow-trace h-24" strokeWidth={1.8} label={`ECG trace, ${data.rhythm} rhythm`} />
            <div aria-hidden className="beam pointer-events-none absolute bottom-0 top-5 w-px bg-gradient-to-b from-transparent via-[var(--trace)] to-transparent opacity-70" style={{ left: 0 }} />
          </div>
          <div>
            <div className="mb-1 text-xs text-muted"><span style={{ color: "#22d3ee" }}>PPG</span> (same beats)</div>
            <svg viewBox="0 0 240 56" className="h-16 w-full" preserveAspectRatio="none" role="img" aria-label="PPG pulse trace">
              <PpgPath values={data.ppg} />
            </svg>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-[var(--border)] p-5 md:grid-cols-1 md:border-l md:border-t-0">
          <div><dt className="sr-only">Heart rate</dt><dd><Readout label="HR" value={fmt(v.heartRate.value, 0)} unit="bpm" /></dd></div>
          <div><dt className="sr-only">SpO2</dt><dd><Readout label="SpO2" value={fmt(v.spo2.value, 0)} unit="%" tone={v.spo2.value < 95 ? warn : "#22d3ee"} /></dd></div>
          <div><dt className="sr-only">Blood pressure</dt><dd><Readout label="NIBP" value={`${fmt(v.systolic.value, 0)}/${fmt(v.diastolic.value, 0)}`} unit="mmHg" tone={v.systolic.value > 130 ? warn : "#e6eef3"} /></dd></div>
          <div><dt className="sr-only">Respiratory rate</dt><dd><Readout label="RR" value={fmt(v.respiratoryRate.value, 0)} unit="/min" tone="#fbbf24" /></dd></div>
        </dl>
      </div>
    </div>
  );
}

function PpgPath({ values }: { values: (number | null)[] }) {
  const nums = values.filter((x): x is number => typeof x === "number");
  const min = Math.min(...nums), max = Math.max(...nums), span = max - min || 1;
  const d = values.map((v, i) => `${i === 0 ? "M" : "L"}${((i / (values.length - 1)) * 240).toFixed(1)} ${(52 - (((v ?? min) - min) / span) * 46).toFixed(1)}`).join("");
  return <path d={d} fill="none" stroke="#22d3ee" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
}
