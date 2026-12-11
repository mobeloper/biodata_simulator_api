// Approximate age/sex-specific reference values (mean, sd) for resting vitals.
// Sources: AHA/PALS pediatric vital-sign tables, ACC/AHA 2017 BP guideline,
// ADA glycemic targets, NHLBI pediatric lipid tables / ACC-AHA cholesterol
// guideline for lipids. Approximations for simulation; clinician review welcome.
const bands = (table, age) => table.find(([max]) => age < max).slice(1);

const HR = [[1, 125, 15], [3, 110, 12], [6, 100, 10], [12, 88, 9], [18, 76, 9], [Infinity, 72, 9]];
const RR = [[1, 40, 6], [3, 28, 4], [6, 22, 3], [12, 18, 2], [Infinity, 15, 2]];

export function reference({ age, sex }) {
  const female = sex === "female";
  const [hr, hrSd] = bands(HR, age);
  const [rr, rrSd] = bands(RR, age);
  const sys = age < 18 ? 88 + 1.5 * age : (female ? 108 : 112) + Math.max(0, age - 30) * (female ? 0.6 : 0.4);
  const dia = age < 18 ? 52 + 0.9 * age : 68 + Math.max(0, age - 30) * 0.25;
  // Lipid panel: children run lower LDL/triglycerides than adults; HDL is
  // higher in females from adolescence onward and rises slowly with age for LDL/TG.
  const ldl = age < 18 ? 85 : 100 + Math.max(0, age - 30) * 0.3 - (female ? 5 : 0);
  const hdl = age < 18 ? 52 : female ? 55 : 45;
  const tg = age < 18 ? 75 : 95 + Math.max(0, age - 30) * 0.3;
  return {
    heartRate: { mean: hr + (female && age >= 18 ? 3 : 0), sd: hrSd, unit: "bpm", loinc: "8867-4" },
    respiratoryRate: { mean: rr, sd: rrSd, unit: "/min", loinc: "9279-1" },
    systolic: { mean: sys, sd: 9, unit: "mmHg", loinc: "8480-6" },
    diastolic: { mean: dia, sd: 6, unit: "mmHg", loinc: "8462-4" },
    spo2: { mean: 97.5, sd: 0.9, unit: "%", loinc: "59408-5" },
    temperature: { mean: 36.8, sd: 0.25, unit: "Cel", loinc: "8310-5" },
    glucoseFasting: { mean: 90 + Math.max(0, age - 30) * 0.2, sd: 8, unit: "mg/dL", loinc: "1558-6" },
    hba1c: { mean: 5.2 + Math.max(0, age - 30) * 0.005, sd: 0.25, unit: "%", loinc: "4548-4" },
    ldlCholesterol: { mean: ldl, sd: 25, unit: "mg/dL", loinc: "13457-7" },
    hdlCholesterol: { mean: hdl, sd: 10, unit: "mg/dL", loinc: "2085-9" },
    triglycerides: { mean: tg, sd: 35, unit: "mg/dL", loinc: "2571-8" },
  };
}
