export const isValidEmail = (email = "") =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());

export const requireFields = (body, fields) => {
  const missing = fields.filter((field) => !String(body[field] ?? "").trim());
  return { valid: missing.length === 0, missing };
};

export const normalizePatientInput = (input = {}) => ({
  fullName: String(input.fullName || "").trim(),
  age: Number(input.age || 0),
  gender: String(input.gender || "").trim(),
  phoneNumber: String(input.phoneNumber || "").trim(),
  address: String(input.address || "").trim(),
  emergencyContact: String(input.emergencyContact || "").trim(),
  vitals: {
    temperature: Number(input.vitals?.temperature || 0),
    bloodPressure: Number(input.vitals?.bloodPressure || 0),
    pulseRate: Number(input.vitals?.pulseRate || 0),
    oxygenLevel: Number(input.vitals?.oxygenLevel || 0)
  },
  medical: {
    chronicDiseases: Array.isArray(input.medical?.chronicDiseases)
      ? input.medical.chronicDiseases
      : [],
    allergies: String(input.medical?.allergies || "").trim(),
    notes: String(input.medical?.notes || "").trim()
  }
});

export const validateVitals = (vitals = {}) => {
  const temperature = Number(vitals.temperature);
  const bloodPressure = Number(vitals.bloodPressure);
  const pulseRate = Number(vitals.pulseRate);
  const oxygenLevel = Number(vitals.oxygenLevel);

  if (temperature < 30 || temperature > 45) return "Invalid temperature range";
  if (bloodPressure < 60 || bloodPressure > 260) return "Invalid blood pressure range";
  if (pulseRate < 30 || pulseRate > 220) return "Invalid pulse rate range";
  if (oxygenLevel < 50 || oxygenLevel > 100) return "Invalid oxygen level range";
  return "";
};
