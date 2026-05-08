import { useLanguage } from "../context/LanguageContext";

function StatsCards({ patients = [], activeFilter = "all", onFilterChange }) {
  const { t } = useLanguage();
  const total = patients.length;
  const critical = patients.filter((p) => p.status === "critical").length;
  const stable = total - critical;

  return (
    <div className="stats-grid">
      <button
        type="button"
        className={`card stats-card ${activeFilter === "all" ? "active" : ""}`}
        onClick={() => onFilterChange?.("all")}
      >
        <h3>{total}</h3>
        <p>{t("dashboard.totalPatients")}</p>
      </button>
      <button
        type="button"
        className={`card stats-card ${activeFilter === "critical" ? "active critical" : ""}`}
        onClick={() => onFilterChange?.("critical")}
      >
        <h3>{critical}</h3>
        <p>{t("dashboard.critical")}</p>
      </button>
      <button
        type="button"
        className={`card stats-card ${activeFilter === "stable" ? "active stable" : ""}`}
        onClick={() => onFilterChange?.("stable")}
      >
        <h3>{stable}</h3>
        <p>{t("dashboard.stable")}</p>
      </button>
    </div>
  );
}

export default StatsCards;
