import { generateEcg, LEADS } from "./ecg.js";

// 12-lead ECG: same beats/timing in every lead, lead-specific morphology and independent noise.
export function generateEcg12({ durationSec = 10, ...opts } = {}) {
  if (!(durationSec > 0 && durationSec <= 30)) throw new RangeError("durationSec must be >0 and <=30 for 12-lead");
  const leads = {};
  let meta;
  for (const lead of LEADS) {
    const e = generateEcg({ ...opts, durationSec, lead });
    meta ??= e;
    leads[lead] = e.samples;
  }
  const { samples, lead, ...rest } = meta;
  return { ...rest, leadOrder: LEADS, leads };
}
