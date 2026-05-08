import AlertBadge from "./AlertBadge";
import { useLanguage } from "../context/LanguageContext";

function PatientTable({ patients, onOpen, onEdit, onDelete }) {
  const { t } = useLanguage();
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>{t("patient.fullName")}</th>
            <th>{t("patient.age")}</th>
            <th>{t("patient.phone")}</th>
            <th>{t("common.status")}</th>
            <th>{t("patient.details")}</th>
          </tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <tr key={p.id}>
              <td>{p.fullName}</td>
              <td>{p.age}</td>
              <td>{p.phoneNumber}</td>
              <td><AlertBadge status={p.status} /></td>
              <td>
                <div className="row">
                  <button className="btn small" onClick={() => onOpen(p.id)}>{t("patient.open")}</button>
                  {typeof onEdit === "function" && (
                    <button className="btn small secondary" onClick={() => onEdit(p)}>{t("patient.edit")}</button>
                  )}
                  {typeof onDelete === "function" && (
                    <button className="btn small danger" onClick={() => onDelete(p)}>{t("patient.delete")}</button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default PatientTable;
