import { Tooltip } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { MetricTile } from "@/components/ui/metric-tile";
import { RangeBar } from "@/components/ui/range-bar";
import { normalRange, type Patient } from "@/lib/engine";
import { fmt } from "@/lib/utils";

const LABELS: Record<string, string> = {
  heartRate: "Heart rate", respiratoryRate: "Respiratory rate", systolic: "Systolic BP", diastolic: "Diastolic BP", spo2: "SpO2",
  temperature: "Temperature", glucoseFasting: "Fasting glucose", hba1c: "HbA1c",
};
const labelize = (k: string) => LABELS[k] ?? k.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
const UNITS: Record<string, string> = { "/min": "/min", Cel: "°C", "mm[Hg]": "mmHg" };

/** Vitals and labs as monitor-style tiles, flagged high/low against the age- and sex-specific reference range. */
export function VitalsGrid({ patient }: { patient: Patient }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {Object.entries(patient.vitals).map(([name, v]) => {
        const r = normalRange(name, patient.demographics);
        const flag = r ? (v.value > r.high ? "High" : v.value < r.low ? "Low" : null) : null;
        const unit = UNITS[v.unit] ?? v.unit;
        const label = labelize(name);
        const tile = (
          <MetricTile
            label={label}
            value={fmt(v.value, 1)}
            unit={unit}
            tone={flag ? "warning" : "default"}
            badge={flag ? <Badge variant="warning"><span aria-hidden>{flag === "High" ? "↑" : "↓"}</span> {flag}</Badge> : undefined}
            hint={flag ? `${flag} (normal ${fmt(r!.low, 0)}–${fmt(r!.high, 0)})` : r ? `Normal ${fmt(r.low, 0)}–${fmt(r.high, 0)}` : undefined}
          >
            {r ? <RangeBar value={v.value} low={r.low} high={r.high} label={label} unit={unit} /> : null}
          </MetricTile>
        );
        return <Tooltip key={name} content={`LOINC ${v.loinc}`}><div tabIndex={0} className="rounded-md">{tile}</div></Tooltip>;
      })}
    </div>
  );
}
