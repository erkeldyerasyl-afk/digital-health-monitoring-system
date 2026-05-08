import { useState } from "react";
import { useLanguage } from "../context/LanguageContext";

const diseases = [
  "Diabetes", "Asthma", "Hypertension", "COPD",
  "Heart Disease", "Kidney Disease", "Cancer", "Stroke History"
];

function VitalForm({ initialValue, initialMedical, onSubmit, saving = false }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    temperature: initialValue?.temperature ?? 36.8,
    bloodPressure: `${initialValue?.bloodPressure ?? 120}/80`,
    pulseRate: initialValue?.pulseRate ?? 70,
    oxygenLevel: initialValue?.oxygenLevel ?? 98,
    chronicDiseases: initialMedical?.chronicDiseases || [],
    customDiseases: "",
    allergies: initialMedical?.allergies || "",
    notes: initialMedical?.notes || ""
  });
  const [error, setError] = useState("");

  const handleNumericChange = (key, val) =>
    setForm((prev) => ({ ...prev, [key]: Number(val) }));

  const parseSystolic = (value) => {
    const match = String(value || "").trim().match(/^(\d{2,3})\/(\d{2,3})$/);
    return match ? Number(match[1]) : NaN;
  };

  const toggleDisease = (disease) => {
    setForm((prev) => ({
      ...prev,
      chronicDiseases: prev.chronicDiseases.includes(disease)
        ? prev.chronicDiseases.filter((item) => item !== disease)
        : [...prev.chronicDiseases, disease]
    }));
  };

  const validate = () => {
    if (form.temperature < 30 || form.temperature > 45) return t("patient.validation.temperature");
    if (!/^\d{2,3}\/\d{2,3}$/.test(form.bloodPressure.trim())) return t("patient.validation.bloodPressure");
    if (form.pulseRate < 30 || form.pulseRate > 220) return t("patient.validation.pulseRate");
    if (form.oxygenLevel < 50 || form.oxygenLevel > 100) return t("patient.validation.oxygenLevel");
    return "";
  };

  return (
    <form
      className="patient-intake-form"
      onSubmit={(e) => {
        e.preventDefault();
        const validationError = validate();
        if (validationError) {
          setError(validationError);
          return;
        }
        setError("");
        const customDiseases = form.customDiseases
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean);
        onSubmit({
          vitals: {
            temperature: Number(form.temperature),
            bloodPressure: parseSystolic(form.bloodPressure),
            pulseRate: Number(form.pulseRate),
            oxygenLevel: Number(form.oxygenLevel)
          },
          medical: {
            chronicDiseases: [...new Set([...form.chronicDiseases, ...customDiseases])],
            allergies: form.allergies.trim(),
            notes: form.notes.trim()
          }
        });
      }}
    >
      <section className="form-section">
        <h4>{t("patient.vitalSigns")}</h4>
        <div className="grid-2">
          <label className="field">
            <span>{t("patient.temperature")} (°C)</span>
            <input className="input" type="number" step="0.1" placeholder={t("patient.temperatureExample")} value={form.temperature} onChange={(e) => handleNumericChange("temperature", e.target.value)} required />
          </label>
          <label className="field">
            <span>{t("patient.bloodPressure")}</span>
            <input className="input" placeholder={t("patient.bloodPressureExample")} value={form.bloodPressure} onChange={(e) => setForm((prev) => ({ ...prev, bloodPressure: e.target.value }))} required />
          </label>
          <label className="field">
            <span>{t("patient.pulseRate")}</span>
            <input className="input" type="number" placeholder={t("patient.pulseExample")} value={form.pulseRate} onChange={(e) => handleNumericChange("pulseRate", e.target.value)} required />
          </label>
          <label className="field">
            <span>{t("patient.oxygenLevel")} (%)</span>
            <input className="input" type="number" placeholder={t("patient.oxygenExample")} value={form.oxygenLevel} onChange={(e) => handleNumericChange("oxygenLevel", e.target.value)} required />
          </label>
        </div>
      </section>
      <section className="form-section">
        <h4>{t("patient.medicalInformation")}</h4>
        <p className="subtle">{t("patient.selectDiseasesHint")}</p>
        <div className="disease-tags">
          {diseases.map((disease) => (
            <button key={disease} type="button" className={`tag-btn ${form.chronicDiseases.includes(disease) ? "active" : ""}`} onClick={() => toggleDisease(disease)}>
              {disease}
            </button>
          ))}
        </div>
        <div className="grid-2">
          <label className="field">
            <span>{t("patient.customDiseases")}</span>
            <input className="input" placeholder={t("patient.customDiseasesPlaceholder")} value={form.customDiseases} onChange={(e) => setForm((prev) => ({ ...prev, customDiseases: e.target.value }))} />
          </label>
          <label className="field">
            <span>{t("patient.allergies")}</span>
            <textarea className="input textarea" placeholder={t("patient.allergiesPlaceholder")} value={form.allergies} onChange={(e) => setForm((prev) => ({ ...prev, allergies: e.target.value }))} />
          </label>
        </div>
        <label className="field">
          <span>{t("patient.symptomsNotes")}</span>
          <textarea className="input textarea" placeholder={t("patient.notesPlaceholder")} value={form.notes} onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))} />
        </label>
      </section>
      {error && <div className="notice error">{error}</div>}
      <button className="btn" type="submit" disabled={saving}>
        {saving ? t("common.loading") : t("patient.submitHealthReport")}
      </button>
    </form>
  );
}

export default VitalForm;
