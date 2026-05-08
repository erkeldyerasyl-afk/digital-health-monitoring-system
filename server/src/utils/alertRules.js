const dangerousCombos = [
  ["Diabetes", "Kidney Disease"],
  ["Heart Disease", "Stroke History"],
  ["COPD", "Asthma"]
];

export const evaluatePatientStatus = (patient) => {
  const vitals = patient.vitals || {};
  const diseases = patient.medical?.chronicDiseases || [];

  const hasDangerousCombo = dangerousCombos.some((pair) =>
    pair.every((disease) => diseases.includes(disease))
  );

  const isCritical =
    Number(vitals.temperature) > 38.5 ||
    Number(vitals.bloodPressure) > 140 ||
    Number(vitals.pulseRate) > 130 ||
    Number(vitals.oxygenLevel) < 90 ||
    hasDangerousCombo;

  return isCritical ? "critical" : "stable";
};

export const buildAlertReasons = (patient) => {
  const reasons = [];
  const vitals = patient.vitals || {};
  const diseases = patient.medical?.chronicDiseases || [];

  if (Number(vitals.temperature) > 38.5) reasons.push("highTemperature");
  if (Number(vitals.bloodPressure) > 140) reasons.push("highBloodPressure");
  if (Number(vitals.pulseRate) > 130) reasons.push("highPulseRate");
  if (Number(vitals.oxygenLevel) < 90) reasons.push("lowOxygenLevel");

  if (diseases.includes("Diabetes") && diseases.includes("Kidney Disease")) {
    reasons.push("highRiskDiseaseCombination");
  }
  if (diseases.includes("Heart Disease") && diseases.includes("Stroke History")) {
    reasons.push("cardioStrokeRiskCombination");
  }
  if (diseases.includes("COPD") && diseases.includes("Asthma")) {
    reasons.push("respiratoryRiskCombination");
  }

  return reasons;
};
