import AlertBadge from "./AlertBadge";
import { useLanguage } from "../context/LanguageContext";

function PatientCard({ patient, onSelect, onEdit, onDelete }) {
  const { t } = useLanguage();
  return (
    <div className={`card patient-card ${patient.status === "critical" ? "critical-bg" : ""}`}>
      <div className="row between">
        <h4>{patient.fullName}</h4>
        <AlertBadge status={patient.status} />
      </div>
      <p>{t("patient.age")}: {patient.age}</p>
      <p>{t("patient.phone")}: {patient.phoneNumber}</p>
      <div className="row">
        <button className="btn small" onClick={() => onSelect(patient.id)}>{t("patient.details")}</button>
        {typeof onEdit === "function" && (
          <button className="btn small secondary" onClick={() => onEdit(patient)}>{t("patient.edit")}</button>
        )}
        {typeof onDelete === "function" && (
          <button className="btn small danger" onClick={() => onDelete(patient)}>{t("patient.delete")}</button>
        )}
      </div>
    </div>
  );
}

export default PatientCard;
