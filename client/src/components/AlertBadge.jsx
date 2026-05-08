import { useLanguage } from "../context/LanguageContext";

function AlertBadge({ status }) {
  const { t } = useLanguage();
  return (
    <span className={`badge ${status === "critical" ? "critical" : "stable"}`}>
      {status === "critical" ? t("alerts.urgent") : t("alerts.stable")}
    </span>
  );
}

export default AlertBadge;
