import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { SignalGallery } from "@/components/signals/signal-gallery";
import { getSignalDefs } from "@/lib/signals";

export const metadata: Metadata = {
  title: "Biosignals",
  description: "Every biosignal the Biodata Simulator can generate: ECG, 12-lead ECG, PPG, HRV, blood pressure, respiration, spirometry, SpO2, CGM glucose, EEG, accelerometer and steps.",
  alternates: { canonical: "/signals/" },
};

export default function SignalsPage() {
  // Only plain data crosses into the client gallery (the manifest's overlay functions stay on the client side of lib/signals).
  const defs = getSignalDefs().map(({ id, title, category, blurb, defaults }) => ({ id, title, category, blurb, defaults }));
  return (
    <PageShell title="Biosignals" description="Every signal is generated live in your browser from a seed, with ground-truth labels. Pick one to explore its parameters, see it as FHIR and HL7, and copy the API call.">
      <SignalGallery defs={defs} />
    </PageShell>
  );
}
