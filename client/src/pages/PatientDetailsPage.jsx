import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import AlertBadge from "../components/AlertBadge";
import Modal from "../components/Modal";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

function PatientDetailsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const load = async () => {
    const { data } = await api.get(`/patients/${id}`);
    setPatient(data);
  };

  useEffect(() => { load(); }, [id]);

  const canManage = ["admin", "clinician"].includes(user?.role);

  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate("/dashboard");
  };

  const openEdit = () => {
    setEditForm({
      ...patient,
      medical: {
        chronicDiseases: patient.medical?.chronicDiseases || [],
        allergies: patient.medical?.allergies || "",
        notes: patient.medical?.notes || ""
      },
      vitals: {
        temperature: patient.vitals?.temperature || 36.8,
        bloodPressure: patient.vitals?.bloodPressure || 120,
        pulseRate: patient.vitals?.pulseRate || 70,
        oxygenLevel: patient.vitals?.oxygenLevel || 98
      }
    });
    setShowEditModal(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editForm) return;
    setSavingEdit(true);
    setNotice({ type: "", text: "" });
    try {
      const { data } = await api.put(`/patients/${id}`, editForm);
      setPatient(data);
      setShowEditModal(false);
      setNotice({ type: "success", text: t("patient.updatedSuccess") });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || t("common.noData") });
    } finally {
      setSavingEdit(false);
    }
  };

  const deletePatient = async () => {
    setDeleting(true);
    setNotice({ type: "", text: "" });
    try {
      await api.delete(`/patients/${id}`);
      navigate("/dashboard");
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || t("common.noData") });
    } finally {
      setDeleting(false);
    }
  };

  if (!patient) return <div className="page">{t("common.loading")}</div>;

  return (
    <div className="page">
      <div className="details-action-bar">
        <div className="row wrap">
          <button className="btn secondary" onClick={goBack}>← {t("patient.backToDashboard")}</button>
          {canManage && <button className="btn" onClick={openEdit}>{t("patient.edit")}</button>}
          {canManage && <button className="btn danger" onClick={deletePatient} disabled={deleting}>{deleting ? t("common.loading") : t("patient.delete")}</button>}
        </div>
      </div>
      {notice.text && <div className={`notice ${notice.type}`}>{notice.text}</div>}
      <div className="row between details-header">
        <h2>{patient.fullName}</h2>
        <AlertBadge status={patient.status} />
      </div>
      <div className="grid-2">
        <div className="card">
          <h4>{t("patient.info")}</h4>
          <p>{t("patient.age")}: {patient.age}</p>
          <p>{t("patient.gender")}: {patient.gender}</p>
          <p>{t("patient.phone")}: {patient.phoneNumber}</p>
          <p>{t("auth.address")}: {patient.address}</p>
          <p>{t("patient.emergency")}: {patient.emergencyContact}</p>
        </div>
        <div className="card">
          <h4>{t("patient.vitals")}</h4>
          <p>{t("patient.temperature")}: {patient.vitals?.temperature}</p>
          <p>{t("patient.bloodPressure")}: {patient.vitals?.bloodPressure}</p>
          <p>{t("patient.pulse")}: {patient.vitals?.pulseRate}</p>
          <p>{t("patient.oxygen")}: {patient.vitals?.oxygenLevel}</p>
        </div>
      </div>
      <div className="card">
        <h4>{t("patient.medical")}</h4>
        <p>{t("patient.chronic")}: {(patient.medical?.chronicDiseases || []).join(", ")}</p>
        <p>{t("patient.allergies")}: {patient.medical?.allergies}</p>
        <p>{t("patient.notes")}: {patient.medical?.notes}</p>
      </div>
      {canManage && patient.demoCredentials && (
        <div className="card">
          <h4>{t("auth.demoCredentials")}</h4>
          <p><strong>{t("auth.email")}:</strong> {patient.demoCredentials.email}</p>
          <p><strong>{t("auth.temporaryPassword")}:</strong> {patient.demoCredentials.temporaryPassword || t("common.none")}</p>
        </div>
      )}

      <Modal open={showEditModal} title={t("patient.updateTitle")} onClose={() => setShowEditModal(false)}>
        {editForm && (
          <form className="patient-intake-form" onSubmit={saveEdit}>
            <section className="form-section">
              <h4>{t("patient.info")}</h4>
              <div className="grid-2">
                <label className="field"><span>{t("patient.fullName")}</span><input className="input" value={editForm.fullName || ""} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} /></label>
                <label className="field"><span>{t("patient.age")}</span><input className="input" type="number" value={editForm.age || 0} onChange={(e) => setEditForm({ ...editForm, age: Number(e.target.value) })} /></label>
                <label className="field"><span>{t("patient.phone")}</span><input className="input" value={editForm.phoneNumber || ""} onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })} /></label>
                <label className="field"><span>{t("auth.address")}</span><input className="input" value={editForm.address || ""} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} /></label>
              </div>
            </section>
            <section className="form-section">
              <h4>{t("patient.vitals")}</h4>
              <div className="grid-2">
                <label className="field"><span>{t("patient.temperature")}</span><input className="input" type="number" step="0.1" value={editForm.vitals.temperature} onChange={(e) => setEditForm({ ...editForm, vitals: { ...editForm.vitals, temperature: Number(e.target.value) } })} /></label>
                <label className="field"><span>{t("patient.bloodPressure")}</span><input className="input" type="number" value={editForm.vitals.bloodPressure} onChange={(e) => setEditForm({ ...editForm, vitals: { ...editForm.vitals, bloodPressure: Number(e.target.value) } })} /></label>
                <label className="field"><span>{t("patient.pulse")}</span><input className="input" type="number" value={editForm.vitals.pulseRate} onChange={(e) => setEditForm({ ...editForm, vitals: { ...editForm.vitals, pulseRate: Number(e.target.value) } })} /></label>
                <label className="field"><span>{t("patient.oxygen")}</span><input className="input" type="number" value={editForm.vitals.oxygenLevel} onChange={(e) => setEditForm({ ...editForm, vitals: { ...editForm.vitals, oxygenLevel: Number(e.target.value) } })} /></label>
              </div>
            </section>
            <section className="form-section">
              <h4>{t("patient.medical")}</h4>
              <label className="field"><span>{t("patient.notes")}</span><textarea className="input textarea" value={editForm.medical.notes} onChange={(e) => setEditForm({ ...editForm, medical: { ...editForm.medical, notes: e.target.value } })} /></label>
              <label className="field"><span>{t("patient.allergies")}</span><textarea className="input textarea" value={editForm.medical.allergies} onChange={(e) => setEditForm({ ...editForm, medical: { ...editForm.medical, allergies: e.target.value } })} /></label>
            </section>
            <div className="row">
              <button className="btn" disabled={savingEdit}>{savingEdit ? t("common.loading") : t("common.saveChanges")}</button>
              <button type="button" className="btn secondary" onClick={() => setShowEditModal(false)}>{t("common.cancel")}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default PatientDetailsPage;
