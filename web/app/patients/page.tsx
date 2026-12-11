import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { PatientExplorer } from "@/components/patients/patient-explorer";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Synthetic patients and cohorts",
  description: "Generate synthetic patients with age- and sex-specific vitals, labs and conditions (ICD-10, SNOMED, LOINC), or whole cohorts with a chosen condition mix.",
  alternates: { canonical: "/patients/" },
};

export default function PatientsPage() {
  return (
    <PageShell title="Patients and cohorts" description="Vitals, labs and conditions depend on age, sex and diagnosis. Everything is deterministic and carries real clinical codes, with no real person behind it.">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <PatientExplorer />
      </Suspense>
    </PageShell>
  );
}
