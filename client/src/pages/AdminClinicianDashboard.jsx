import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Modal from "../components/Modal";
import PatientCard from "../components/PatientCard";
import PatientTable from "../components/PatientTable";
import SearchBar from "../components/SearchBar";
import StatsCards from "../components/StatsCards";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useOffline } from "../context/OfflineContext";
import { useSettings } from "../context/SettingsContext";

const diseases = [
  "Diabetes", "Asthma", "Hypertension", "COPD",
  "Heart Disease", "Kidney Disease", "Cancer", "Stroke History"
];

function AdminClinicianDashboard({ dashboardType = "admin", pageMode = "dashboard" }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOnline, queueRequest } = useOffline();
  const { settings } = useSettings();
  const { t } = useLanguage();
  const [patients, setPatients] = useState([]);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editBloodPressure, setEditBloodPressure] = useState("120");
  const [editCustomDiseaseInput, setEditCustomDiseaseInput] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [form, setForm] = useState({
    fullName: "", age: 0, gender: "male", phoneNumber: "", address: "", emergencyContact: "",
    vitals: { temperature: 36.8, bloodPressure: 120, pulseRate: 70, oxygenLevel: 98 },
    medical: { chronicDiseases: [], allergies: "", notes: "" }
  });
  const [bloodPressureInput, setBloodPressureInput] = useState("120/80");
  const [customDiseaseInput, setCustomDiseaseInput] = useState("");

  const parseSystolicPressure = (value) => {
    const text = String(value || "").trim();
    if (!text) return 0;
    const first = text.split("/")[0];
    return Number(first.replace(/[^\d.]/g, "")) || 0;
  };

  const canManagePatients = ["admin", "clinician"].includes(user?.role);

  const computedStatus =
    Number(form.vitals.temperature) > 38 ||
    parseSystolicPressure(bloodPressureInput) > 140 ||
    Number(form.vitals.oxygenLevel) < 90
      ? "critical"
      : "stable";

  const toggleDisease = (disease) => {
    const current = form.medical.chronicDiseases;
    const next = current.includes(disease)
      ? current.filter((item) => item !== disease)
      : [...current, disease];
    setForm({ ...form, medical: { ...form.medical, chronicDiseases: next } });
  };

  const fetchPatients = async () => {
    const { data } = await api.get("/patients");
    setPatients(data || []);
  };

  useEffect(() => { fetchPatients(); }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return patients.filter((patient) => {
      const matchesFilter =
        activeFilter === "all" ? true : patient.status === activeFilter;
      const matchesQuery = q ? patient.fullName.toLowerCase().includes(q) : true;
      return matchesFilter && matchesQuery;
    });
  }, [query, patients, activeFilter]);

  const emptyMessage =
    activeFilter === "critical"
      ? t("dashboard.noCriticalFound")
      : activeFilter === "stable"
        ? t("dashboard.noStableFound")
        : t("dashboard.noPatientsFound");

  const title =
    dashboardType === "admin"
      ? t("dashboard.adminTitle")
      : t("dashboard.clinicianTitle");

  const createPatient = async (e) => {
    e.preventDefault();
    const customDiseases = customDiseaseInput
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
    const payload = {
      ...form,
      vitals: {
        ...form.vitals,
        bloodPressure: parseSystolicPressure(bloodPressureInput)
      },
      medical: {
        ...form.medical,
        chronicDiseases: [...new Set([...form.medical.chronicDiseases, ...customDiseases])]
      },
      status: computedStatus
    };

    if (!isOnline) {
      queueRequest({
        type: "create-patient",
        endpoint: "/patients",
        method: "POST",
        data: payload
      });
      setNotice({ type: "success", text: t("sync.savedOffline") });
      setShowModal(false);
      return;
    }
    try {
      await api.post("/patients", payload);
    } catch (error) {
      if (!error.response) {
        queueRequest({
          type: "create-patient",
          endpoint: "/patients",
          method: "POST",
          data: payload
        });
        setNotice({ type: "success", text: t("sync.savedOffline") });
        setShowModal(false);
        return;
      }
      setNotice({ type: "error", text: error.response?.data?.message || t("common.noData") });
      return;
    }
    setShowModal(false);
    setCustomDiseaseInput("");
    setBloodPressureInput("120/80");
    setNotice({ type: "success", text: t("patient.savePatient") });
    fetchPatients();
  };

  const openEditModal = (patient) => {
    setSelectedPatient(patient);
    setEditForm({
      fullName: patient.fullName || "",
      age: patient.age || 0,
      gender: patient.gender || "male",
      phoneNumber: patient.phoneNumber || "",
      address: patient.address || "",
      emergencyContact: patient.emergencyContact || "",
      vitals: {
        temperature: patient.vitals?.temperature || 36.8,
        bloodPressure: patient.vitals?.bloodPressure || 120,
        pulseRate: patient.vitals?.pulseRate || 70,
        oxygenLevel: patient.vitals?.oxygenLevel || 98
      },
      medical: {
        chronicDiseases: patient.medical?.chronicDiseases || [],
        allergies: patient.medical?.allergies || "",
        notes: patient.medical?.notes || ""
      },
      status: patient.status || "stable"
    });
    setEditBloodPressure(String(patient.vitals?.bloodPressure || 120));
    setEditCustomDiseaseInput("");
    setShowEditModal(true);
  };

  const openDeleteModal = (patient) => {
    setSelectedPatient(patient);
    setShowDeleteModal(true);
  };

  const toggleEditDisease = (disease) => {
    if (!editForm) return;
    const current = editForm.medical.chronicDiseases;
    const next = current.includes(disease)
      ? current.filter((item) => item !== disease)
      : [...current, disease];
    setEditForm({ ...editForm, medical: { ...editForm.medical, chronicDiseases: next } });
  };

  const saveEditedPatient = async (e) => {
    e.preventDefault();
    if (!selectedPatient || !editForm) return;
    setSavingEdit(true);
    setNotice({ type: "", text: "" });
    const customDiseases = editCustomDiseaseInput
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
    const payload = {
      ...editForm,
      vitals: {
        ...editForm.vitals,
        bloodPressure: parseSystolicPressure(editBloodPressure)
      },
      medical: {
        ...editForm.medical,
        chronicDiseases: [...new Set([...editForm.medical.chronicDiseases, ...customDiseases])]
      }
    };
    try {
      await api.put(`/patients/${selectedPatient.id}`, payload);
      setNotice({ type: "success", text: t("patient.updatedSuccess") });
      setShowEditModal(false);
      setSelectedPatient(null);
      fetchPatients();
    } catch (error) {
      if (!error.response) {
        queueRequest({
          type: "update-patient",
          endpoint: `/patients/${selectedPatient.id}`,
          method: "PUT",
          dedupeKey: `update-patient-${selectedPatient.id}`,
          data: payload
        });
        setNotice({ type: "success", text: t("sync.savedOffline") });
        setShowEditModal(false);
        setSelectedPatient(null);
      } else {
        setNotice({ type: "error", text: error.response?.data?.message || t("common.noData") });
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDeletePatient = async () => {
    if (!selectedPatient) return;
    setDeleting(true);
    setNotice({ type: "", text: "" });
    try {
      await api.delete(`/patients/${selectedPatient.id}`);
      setNotice({ type: "success", text: t("patient.deletedSuccess") });
      setShowDeleteModal(false);
      setSelectedPatient(null);
      fetchPatients();
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || t("common.noData") });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <div className="row between">
        <h2>{title}</h2>
        <button className="btn" onClick={() => setShowModal(true)}>+ {t("dashboard.createPatient")}</button>
      </div>
      {notice.text && <div className={`notice ${notice.type}`}>{notice.text}</div>}
      <StatsCards patients={patients} activeFilter={activeFilter} onFilterChange={setActiveFilter} />
      {dashboardType === "clinician" && pageMode === "dashboard" && (
        <div className="stats-grid">
          <div className="card">
            <h3>{patients.filter((p) => p.status === "critical").length}</h3>
            <p>{t("dashboard.clinicianCriticalWatch")}</p>
          </div>
          <div className="card">
            <h3>{patients.length ? Math.round(patients.reduce((sum, p) => sum + Number(p.vitals?.pulseRate || 0), 0) / patients.length) : 0}</h3>
            <p>{t("dashboard.clinicianAvgPulse")}</p>
          </div>
          <div className="card">
            <h3>{patients.length ? Math.round(patients.reduce((sum, p) => sum + Number(p.vitals?.oxygenLevel || 0), 0) / patients.length) : 0}%</h3>
            <p>{t("dashboard.clinicianAvgOxygen")}</p>
          </div>
        </div>
      )}
      {dashboardType === "admin" && pageMode === "dashboard" && (
        <div className="stats-grid">
          <div className="card"><h3>{patients.length}</h3><p>{t("dashboard.systemPatients")}</p></div>
          <div className="card"><h3>{patients.filter((p) => p.status === "critical").length}</h3><p>{t("dashboard.systemCritical")}</p></div>
          <div className="card"><h3>{patients.filter((p) => p.status === "stable").length}</h3><p>{t("dashboard.systemStable")}</p></div>
        </div>
      )}
      <SearchBar value={query} onChange={setQuery} />
      {settings.dashboard.viewMode === "cards" ? (
        <div className={`grid-3 ${settings.dashboard.compactMode ? "compact" : ""}`}>
          {filtered.map((patient) => (
            <PatientCard
              key={patient.id}
              patient={patient}
              onSelect={(id) => navigate(`/patients/${id}`)}
              onEdit={canManagePatients ? openEditModal : undefined}
              onDelete={canManagePatients ? openDeleteModal : undefined}
            />
          ))}
          {!filtered.length && <div className="card empty-state">{emptyMessage}</div>}
        </div>
      ) : (
        <>
          <h3>{t("dashboard.recentVitals")}</h3>
          <PatientTable
            patients={filtered}
            onOpen={(id) => navigate(`/patients/${id}`)}
            onEdit={canManagePatients ? openEditModal : undefined}
            onDelete={canManagePatients ? openDeleteModal : undefined}
          />
          {!filtered.length && <div className="card empty-state">{emptyMessage}</div>}
        </>
      )}

      <Modal open={showModal} title={t("dashboard.createPatient")} onClose={() => setShowModal(false)}>
        <form className="patient-intake-form" onSubmit={createPatient}>
          <section className="form-section">
            <h4>🧾 {t("patient.basicInformation")}</h4>
            <div className="grid-2">
              <label className="field">
                <span>{t("patient.fullName")}</span>
                <input className="input" placeholder={t("patient.fullNamePlaceholder")} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
              </label>
              <label className="field">
                <span>{t("patient.age")}</span>
                <input className="input" placeholder={t("patient.agePlaceholder")} type="number" value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} required />
              </label>
              <label className="field">
                <span>{t("patient.gender")}</span>
                <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="male">{t("patient.male")}</option>
                  <option value="female">{t("patient.female")}</option>
                </select>
              </label>
              <label className="field">
                <span>{t("patient.phone")}</span>
                <input className="input" placeholder={t("patient.phonePlaceholder")} value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} required />
              </label>
              <label className="field">
                <span>{t("auth.address")}</span>
                <input className="input" placeholder={t("patient.addressPlaceholder")} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
              </label>
              <label className="field">
                <span>{t("patient.emergencyContact")}</span>
                <input className="input" placeholder={t("patient.emergencyPlaceholder")} value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} required />
              </label>
            </div>
          </section>

          <section className="form-section">
            <h4>🫀 {t("patient.vitalSigns")}</h4>
            <div className="grid-2">
              <label className="field">
                <span>{t("patient.temperature")} (°C)</span>
                <input className="input" type="number" step="0.1" placeholder={t("patient.temperaturePlaceholder")} value={form.vitals.temperature} onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, temperature: Number(e.target.value) } })} required />
              </label>
              <label className="field">
                <span>{t("patient.bloodPressure")}</span>
                <input className="input" placeholder={t("patient.bloodPressurePlaceholder")} value={bloodPressureInput} onChange={(e) => setBloodPressureInput(e.target.value)} required />
              </label>
              <label className="field">
                <span>{t("patient.pulse")}</span>
                <input className="input" type="number" placeholder={t("patient.pulsePlaceholder")} value={form.vitals.pulseRate} onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, pulseRate: Number(e.target.value) } })} required />
              </label>
              <label className="field">
                <span>{t("patient.oxygen")} (%)</span>
                <input className="input" type="number" placeholder={t("patient.oxygenPlaceholder")} value={form.vitals.oxygenLevel} onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, oxygenLevel: Number(e.target.value) } })} required />
              </label>
            </div>
          </section>

          <section className="form-section">
            <h4>🩺 {t("patient.medicalInformation")}</h4>
            <p className="subtle">{t("patient.selectDiseasesHint")}</p>
            <div className="disease-tags">
              {diseases.map((disease) => (
                <button
                  key={disease}
                  type="button"
                  className={`tag-btn ${form.medical.chronicDiseases.includes(disease) ? "active" : ""}`}
                  onClick={() => toggleDisease(disease)}
                >
                  {disease}
                </button>
              ))}
            </div>
            <div className="grid-2">
              <label className="field">
                <span>{t("patient.customDiseases")}</span>
                <input className="input" placeholder={t("patient.customDiseasesPlaceholder")} value={customDiseaseInput} onChange={(e) => setCustomDiseaseInput(e.target.value)} />
              </label>
              <label className="field">
                <span>{t("patient.allergies")}</span>
                <textarea className="input textarea" placeholder={t("patient.allergiesPlaceholder")} value={form.medical.allergies} onChange={(e) => setForm({ ...form, medical: { ...form.medical, allergies: e.target.value } })} />
              </label>
            </div>
            <label className="field">
              <span>{t("patient.notes")}</span>
              <textarea className="input textarea" placeholder={t("patient.notesPlaceholder")} value={form.medical.notes} onChange={(e) => setForm({ ...form, medical: { ...form.medical, notes: e.target.value } })} />
            </label>
          </section>

          <div className={`status-chip ${computedStatus === "critical" ? "critical" : "stable"}`}>
            {t("common.status")}: {computedStatus === "critical" ? t("alerts.urgent") : t("alerts.stable")}
          </div>
          <button className="btn">{t("patient.savePatient")}</button>
        </form>
      </Modal>

      <Modal open={showEditModal} title={t("patient.updateTitle")} onClose={() => setShowEditModal(false)}>
        {editForm && (
          <form className="patient-intake-form" onSubmit={saveEditedPatient}>
            <section className="form-section">
              <h4>🧾 {t("patient.basicInformation")}</h4>
              <div className="grid-2">
                <label className="field"><span>{t("patient.fullName")}</span><input className="input" value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} required /></label>
                <label className="field"><span>{t("patient.age")}</span><input className="input" type="number" value={editForm.age} onChange={(e) => setEditForm({ ...editForm, age: Number(e.target.value) })} required /></label>
                <label className="field"><span>{t("patient.gender")}</span><select className="input" value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}><option value="male">{t("patient.male")}</option><option value="female">{t("patient.female")}</option></select></label>
                <label className="field"><span>{t("patient.phone")}</span><input className="input" value={editForm.phoneNumber} onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })} /></label>
                <label className="field"><span>{t("auth.address")}</span><input className="input" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} /></label>
                <label className="field"><span>{t("patient.emergencyContact")}</span><input className="input" value={editForm.emergencyContact} onChange={(e) => setEditForm({ ...editForm, emergencyContact: e.target.value })} /></label>
              </div>
            </section>
            <section className="form-section">
              <h4>🫀 {t("patient.vitalSigns")}</h4>
              <div className="grid-2">
                <label className="field"><span>{t("patient.temperature")}</span><input className="input" type="number" step="0.1" value={editForm.vitals.temperature} onChange={(e) => setEditForm({ ...editForm, vitals: { ...editForm.vitals, temperature: Number(e.target.value) } })} /></label>
                <label className="field"><span>{t("patient.bloodPressure")}</span><input className="input" value={editBloodPressure} onChange={(e) => setEditBloodPressure(e.target.value)} /></label>
                <label className="field"><span>{t("patient.pulse")}</span><input className="input" type="number" value={editForm.vitals.pulseRate} onChange={(e) => setEditForm({ ...editForm, vitals: { ...editForm.vitals, pulseRate: Number(e.target.value) } })} /></label>
                <label className="field"><span>{t("patient.oxygen")}</span><input className="input" type="number" value={editForm.vitals.oxygenLevel} onChange={(e) => setEditForm({ ...editForm, vitals: { ...editForm.vitals, oxygenLevel: Number(e.target.value) } })} /></label>
              </div>
            </section>
            <section className="form-section">
              <h4>🩺 {t("patient.medicalInformation")}</h4>
              <div className="disease-tags">
                {diseases.map((disease) => (
                  <button key={disease} type="button" className={`tag-btn ${editForm.medical.chronicDiseases.includes(disease) ? "active" : ""}`} onClick={() => toggleEditDisease(disease)}>{disease}</button>
                ))}
              </div>
              <div className="grid-2">
                <label className="field"><span>{t("patient.customDiseases")}</span><input className="input" placeholder={t("patient.customDiseasesPlaceholder")} value={editCustomDiseaseInput} onChange={(e) => setEditCustomDiseaseInput(e.target.value)} /></label>
                <label className="field"><span>{t("patient.allergies")}</span><textarea className="input textarea" value={editForm.medical.allergies} onChange={(e) => setEditForm({ ...editForm, medical: { ...editForm.medical, allergies: e.target.value } })} /></label>
              </div>
              <label className="field"><span>{t("patient.notes")}</span><textarea className="input textarea" value={editForm.medical.notes} onChange={(e) => setEditForm({ ...editForm, medical: { ...editForm.medical, notes: e.target.value } })} /></label>
              <label className="field"><span>{t("common.status")}</span><select className="input" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}><option value="stable">{t("alerts.stable")}</option><option value="critical">{t("alerts.urgent")}</option></select></label>
            </section>
            <div className="row">
              <button className="btn" disabled={savingEdit}>{savingEdit ? t("common.loading") : t("common.saveChanges")}</button>
              <button type="button" className="btn secondary" onClick={() => setShowEditModal(false)}>{t("common.cancel")}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={showDeleteModal} title={t("patient.delete")} onClose={() => setShowDeleteModal(false)}>
        <div className="card">
          <p>{t("patient.confirmDelete")}</p>
          <div className="row">
            <button className="btn danger" onClick={confirmDeletePatient} disabled={deleting}>
              {deleting ? t("common.loading") : t("patient.delete")}
            </button>
            <button className="btn secondary" onClick={() => setShowDeleteModal(false)}>{t("common.cancel")}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default AdminClinicianDashboard;
