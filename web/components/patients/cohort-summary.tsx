import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricTile } from "@/components/ui/metric-tile";
import { BarChart } from "./bar-chart";
import { CONDITIONS, type CohortSummary as Summary } from "@/lib/engine";
import { fmt } from "@/lib/utils";

const KEY_VITALS: [string, string][] = [["heartRate", "Mean heart rate"], ["systolic", "Mean systolic BP"], ["glucoseFasting", "Mean fasting glucose"], ["spo2", "Mean SpO2"]];

export function CohortSummary({ summary }: { summary: Summary }) {
  const cond = Object.entries(summary.conditions).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: CONDITIONS[k]?.label ?? k, value: v }));
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader><CardTitle>Who is in the cohort</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <MetricTile label="Patients" value={String(summary.n)} />
            <MetricTile label="Mean age" value={fmt(summary.age.mean, 1)} unit="y" hint={`${summary.age.min}–${summary.age.max}`} />
          </div>
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Sex</h4>
            <BarChart items={Object.entries(summary.sex).map(([label, value]) => ({ label, value }))} total={summary.n} />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Conditions</CardTitle></CardHeader>
        <CardContent><BarChart items={cond} total={summary.n} /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Average vitals</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-3">
          {KEY_VITALS.map(([k, label]) => (summary.vitalsMean[k] ? <MetricTile key={k} label={label} value={fmt(summary.vitalsMean[k].mean, 1)} unit={summary.vitalsMean[k].unit === "bpm" ? "bpm" : summary.vitalsMean[k].unit} /> : null))}
        </CardContent>
      </Card>
    </div>
  );
}
