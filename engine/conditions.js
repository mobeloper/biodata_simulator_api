// Declarative condition profiles: additive shifts applied to reference vitals.
// severity multiplier: mild=0.5, moderate=1, severe=1.6
export const SEVERITY = { mild: 0.5, moderate: 1, severe: 1.6 };

export const conditions = {
  healthy: { label: "Healthy", icd10: null, shifts: {} },
  hypertension: { label: "Essential hypertension", icd10: "I10", snomed: "59621000",
    shifts: { systolic: 25, diastolic: 14, heartRate: 4 } },
  type2_diabetes: { label: "Type 2 diabetes mellitus", icd10: "E11.9", snomed: "44054006",
    shifts: { glucoseFasting: 70, hba1c: 2.2, systolic: 8 } },
  type1_diabetes: { label: "Type 1 diabetes mellitus", icd10: "E10.9", snomed: "46635009",
    shifts: { glucoseFasting: 60, hba1c: 2.0 } },
  copd: { label: "COPD", icd10: "J44.9", snomed: "13645005",
    shifts: { spo2: -5, respiratoryRate: 5, heartRate: 8 } },
  asthma: { label: "Asthma", icd10: "J45.909", snomed: "195967001",
    shifts: { spo2: -2, respiratoryRate: 3 } },
  heart_failure: { label: "Heart failure", icd10: "I50.9", snomed: "84114007",
    shifts: { heartRate: 12, spo2: -3, respiratoryRate: 4, systolic: -10 } },
  fever: { label: "Fever", icd10: "R50.9", snomed: "386661006",
    shifts: { temperature: 1.8, heartRate: 18, respiratoryRate: 4 } },
  sepsis: { label: "Sepsis", icd10: "A41.9", snomed: "91302008",
    shifts: { temperature: 1.6, heartRate: 30, respiratoryRate: 8, systolic: -28, spo2: -5 } },
};
