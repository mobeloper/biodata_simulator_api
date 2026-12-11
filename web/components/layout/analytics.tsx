"use client";
import dynamic from "next/dynamic";

// Loaded lazily and only when `enabled`, so outside the Vercel production deployment the measurement
// library is not downloaded at all. See lib/analytics.ts for what is measured and when.
const SpeedInsights = dynamic(() => import("@vercel/speed-insights/next").then((m) => m.SpeedInsights), { ssr: false });

export function Analytics({ enabled }: { enabled: boolean }) {
  return enabled ? <SpeedInsights /> : null;
}
