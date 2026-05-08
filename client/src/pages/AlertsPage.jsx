import { useEffect, useState } from "react";
import api from "../api/axios";
import { useLanguage } from "../context/LanguageContext";

function AlertsPage() {
  const { t } = useLanguage();
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    api.get("/alerts").then(({ data }) => setAlerts(data));
  }, []);

  return (
    <div className="page">
      <h2>{t("alerts.title")}</h2>
      <div className="grid-2">
        {alerts.map((a) => (
          <div key={a.patientId} className="card critical-bg">
            <h4>{a.fullName}</h4>
            <p>{(a.reasons || []).map((reason) => t(`alerts.reasons.${reason}`)).join(", ")}</p>
            <small>{t("alerts.updated")}: {new Date(a.updatedAt).toLocaleString()}</small>
          </div>
        ))}
        {!alerts.length && <p>{t("alerts.none")}</p>}
      </div>
    </div>
  );
}

export default AlertsPage;
