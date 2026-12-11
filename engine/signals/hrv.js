import { generateBeats } from "./beats.js";

// RR-interval series and time-domain HRV metrics from the same beats as ECG/PPG.
// Metrics use normal-to-normal (NN) intervals only: intervals touching an ectopic beat are excluded.
export function generateHrv({ seed = 1, hr, durationSec = 300, rhythm = "sinus", ectopicRate } = {}) {
  const { hr: nominalHr, beats } = generateBeats({ seed, hr, durationSec, rhythm, ectopicRate });
  const inWindow = beats.filter((b) => b.t < durationSec);
  const rr = [], nn = [];
  for (let i = 0; i < inWindow.length - 1; i++) {
    const ms = Math.round((inWindow[i + 1].t - inWindow[i].t) * 1e4) / 10;
    rr.push(ms);
    if (inWindow[i].type === "normal" && inWindow[i + 1].type === "normal" || rhythm === "vtach") nn.push(ms);
  }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  const m = mean(nn);
  const sdnn = Math.sqrt(mean(nn.map((v) => (v - m) ** 2)));
  const diffs = nn.slice(1).map((v, i) => v - nn[i]);
  const r1 = (v) => Math.round(v * 10) / 10;
  return {
    synthetic: true, seed, rhythm, nominalHr, durationSec,
    beatTimesSec: inWindow.map((b) => Math.round(b.t * 1e3) / 1e3),
    beatTypes: inWindow.map((b) => b.type),
    rrMs: rr,
    metrics: {
      nnCount: nn.length, meanNnMs: r1(m), meanHrBpm: r1(60000 / m), sdnnMs: r1(sdnn),
      rmssdMs: r1(Math.sqrt(mean(diffs.map((d) => d * d)))),
      pnn50: r1(100 * diffs.filter((d) => Math.abs(d) > 50).length / (diffs.length || 1)),
    },
  };
}
