export const SYS = {
  loinc: "http://loinc.org",
  snomed: "http://snomed.info/sct",
  icd10cm: "http://hl7.org/fhir/sid/icd-10-cm",
  ucum: "http://unitsofmeasure.org",
  obsCategory: "http://terminology.hl7.org/CodeSystem/observation-category",
  condClinical: "http://terminology.hl7.org/CodeSystem/condition-clinical",
  condVerification: "http://terminology.hl7.org/CodeSystem/condition-ver-status",
  actReason: "http://terminology.hl7.org/CodeSystem/v3-ActReason",
  // Project-local code system for waveform/summary observations that have no verified standard code
  signals: "https://github.com/mobeloper/biodata_simulator_api/CodeSystem/signals",
  tags: "https://github.com/mobeloper/biodata_simulator_api/CodeSystem/tags",
  patientId: "https://github.com/mobeloper/biodata_simulator_api/synthetic-patient-id",
};

// Standard FHIR vital-sign profiles
export const PROFILE = {
  heartRate: "http://hl7.org/fhir/StructureDefinition/heartrate",
  respiratoryRate: "http://hl7.org/fhir/StructureDefinition/resprate",
  spo2: "http://hl7.org/fhir/StructureDefinition/oxygensat",
  temperature: "http://hl7.org/fhir/StructureDefinition/bodytemp",
  bp: "http://hl7.org/fhir/StructureDefinition/bp",
};

// UCUM units for the engine's units
export const UCUM = {
  bpm: { unit: "beats/minute", code: "/min" },
  "/min": { unit: "breaths/minute", code: "/min" },
  mmHg: { unit: "mmHg", code: "mm[Hg]" },
  "%": { unit: "%", code: "%" },
  Cel: { unit: "degree Celsius", code: "Cel" },
  "mg/dL": { unit: "mg/dL", code: "mg/dL" },
  mV: { unit: "mV", code: "mV" },
  uV: { unit: "uV", code: "uV" },
  g: { unit: "g", code: "[g]" }, // standard gravity
  "a.u.": { unit: "arbitrary unit", code: "[arb'U]" },
  ms: { unit: "ms", code: "ms" },
};

export const SEVERITY_SNOMED = {
  mild: { code: "255604002", display: "Mild" },
  moderate: { code: "6736007", display: "Moderate" },
  severe: { code: "24484000", display: "Severe" },
};

export const SIGNAL_DISPLAY = {
  ecg: "ECG waveform (synthetic)", ecg12: "12-lead ECG waveform (synthetic)", ppg: "Photoplethysmogram waveform (synthetic)",
  bp: "Arterial blood pressure waveform (synthetic)", resp: "Respiration waveform (synthetic)", spo2: "SpO2 time series (synthetic)",
  cgm: "Continuous glucose monitor readings (synthetic)", accel: "Accelerometer waveform (synthetic)", eeg: "EEG waveform (synthetic)",
  spirometry: "Forced expiration (synthetic)",
  hrv: "Heart rate variability (synthetic)",
};
