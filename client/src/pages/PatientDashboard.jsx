import { useEffect, useState } from "react";
import api from "../api/axios";
import VitalForm from "../components/VitalForm";
import AlertBadge from "../components/AlertBadge";
import { useLanguage } from "../context/LanguageContext";
import { useOffline } from "../context/OfflineContext";

function PatientDashboard() {
  const { t } = useLanguage();
  const { isOnline, queueRequest } = useOffline();
  const [patient, setPatient] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [patientRes, alertRes] = await Promise.all([api.get("/patients"), api.get("/alerts")]);
    setPatient(patientRes.data[0] || null);
    setAlerts(alertRes.data || []);
  };

  useEffect(() => { load(); }, []);

  const updateVitals = async ({ vitals, medical }) => {
    if (!patient) return;
    const payload = {
      ...patient,
      vitals,
      medical: {
        ...(patient.medical || {}),
        ...(medical || {})
      }
    };
    setSaving(true);
    if (!isOnline) {
      queueRequest({
        type: "patient-self-report",
        endpoint: `/patients/${patient.id}`,
        method: "PUT",
        dedupeKey: `patient-self-report-${patient.id}`,
        data: payload
      });
      setNotice({ type: "success", text: t("sync.savedOffline") });
      setPatient(payload);
      setSaving(false);
      return;
    }
    try {
      await api.put(`/patients/${patient.id}`, payload);
    } catch (error) {
      if (!error.response) {
        queueRequest({
          type: "patient-self-report",
          endpoint: `/patients/${patient.id}`,
          method: "PUT",
          dedupeKey: `patient-self-report-${patient.id}`,
          data: payload
        });
        setNotice({ type: "success", text: t("sync.savedOffline") });
        setPatient(payload);
        setSaving(false);
        return;
      }
      setNotice({ type: "error", text: error.response?.data?.message || t("common.noData") });
      setSaving(false);
      return;
    }
    setNotice({ type: "success", text: t("sync.syncedCount", { count: 1 }) });
    await load();
    setSaving(false);
  };

  if (!patient) return <div className="page">{t("dashboard.noPatientProfile")}</div>;

  return (
    <div className="page">
      <h2>{t("dashboard.patientTitle")}</h2>
      {notice.text && <div className={`notice ${notice.type}`}>{notice.text}</div>}
      <div className="stats-grid">
        <div className="card"><h3>{patient.vitals?.oxygenLevel || "-"}</h3><p>{t("patient.oxygen")} %</p></div>
        <div className="card"><h3>{patient.vitals?.pulseRate || "-"}</h3><p>{t("patient.pulse")}</p></div>
        <div className="card"><h3>{patient.healthHistory?.length || 0}</h3><p>{t("patient.healthHistory")}</p></div>
        <div className="card"><h3>{alerts.length}</h3><p>{t("nav.myAlerts")}</p></div>
      </div>
      <div className="card">
        <div className="row between">
          <h4>{patient.fullName}</h4>
          <AlertBadge status={patient.status} />
        </div>
        <p><strong>{t("patient.diseases")}:</strong> {(patient.medical?.chronicDiseases || []).join(", ") || t("common.none")}</p>
        <p><strong>{t("patient.allergies")}:</strong> {patient.medical?.allergies || t("common.none")}</p>
        <p><strong>{t("patient.notes")}:</strong> {patient.medical?.notes || t("common.none")}</p>
      </div>
      <div className="card">
        <h3>{t("patient.myHealthSection")}</h3>
        <VitalForm initialValue={patient.vitals} initialMedical={patient.medical} onSubmit={updateVitals} saving={saving} />
      </div>
      <div className="card">
        <h4>{t("patient.activeAlerts")}</h4>
        {alerts.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("alerts.title")}</th>
                  <th>{t("patient.notes")}</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((alert) => (
                  <tr key={`${alert.patientId}-${alert.updatedAt}`}>
                    <td>{t("alerts.urgent")}</td>
                    <td>{(alert.reasons || []).map((reason) => t(`alerts.reasons.${reason}`)).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>{t("alerts.none")}</p>
        )}
      </div>
      <div className="card">
        <h4>{t("patient.healthHistory")}</h4>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("alerts.updated")}</th>
                <th>{t("patient.temperature")}</th>
                <th>{t("patient.bloodPressure")}</th>
                <th>{t("patient.pulseRate")}</th>
                <th>{t("patient.oxygenLevel")}</th>
                <th>{t("common.status")}</th>
              </tr>
            </thead>
            <tbody>
              {(patient.healthHistory || []).slice().reverse().map((entry) => (
                <tr key={entry.updatedAt}>
                  <td>{new Date(entry.updatedAt).toLocaleString()}</td>
                  <td>{entry.vitals?.temperature}</td>
                  <td>{entry.vitals?.bloodPressure}</td>
                  <td>{entry.vitals?.pulseRate}</td>
                  <td>{entry.vitals?.oxygenLevel}</td>
                  <td>{entry.status === "critical" ? t("alerts.urgent") : t("alerts.stable")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card">
        <h4>{t("patient.reminderTitle")}</h4>
        <ul>
          <li>{t("patient.reminderMorning")}</li>
          <li>{t("patient.reminderHydration")}</li>
          <li>{t("patient.reminderEvening")}</li>
        </ul>
      </div>
    </div>
  );
}

export default PatientDashboard;
