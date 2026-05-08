import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useLanguage } from "../context/LanguageContext";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const statusColors = {
  critical: "#d9534f",
  stable: "#0f7a45"
};

const filterDays = {
  today: 1,
  week: 7,
  month: 30
};

function AnalyticsPage() {
  const { t } = useLanguage();
  const [patients, setPatients] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [range, setRange] = useState("week");

  useEffect(() => {
    Promise.all([api.get("/patients"), api.get("/alerts")]).then(([patientRes, alertRes]) => {
      setPatients(patientRes.data || []);
      setAlerts(alertRes.data || []);
    });
  }, []);

  const filteredPatients = useMemo(() => {
    const days = filterDays[range];
    const threshold = new Date();
    threshold.setHours(0, 0, 0, 0);
    threshold.setDate(threshold.getDate() - (days - 1));
    return patients.filter((patient) => new Date(patient.updatedAt || patient.createdAt) >= threshold);
  }, [patients, range]);

  const totalPatients = filteredPatients.length;
  const criticalPatients = filteredPatients.filter((p) => p.status === "critical").length;
  const stablePatients = filteredPatients.filter((p) => p.status === "stable").length;

  const newPatientsThisWeek = useMemo(() => {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() - 7);
    return patients.filter((patient) => new Date(patient.createdAt) >= threshold).length;
  }, [patients]);

  const avgTemperature = totalPatients
    ? (filteredPatients.reduce((sum, p) => sum + Number(p.vitals?.temperature || 0), 0) / totalPatients).toFixed(1)
    : "0.0";
  const avgOxygen = totalPatients
    ? Math.round(filteredPatients.reduce((sum, p) => sum + Number(p.vitals?.oxygenLevel || 0), 0) / totalPatients)
    : 0;

  const diseaseEntries = useMemo(() => {
    const counts = filteredPatients.reduce((acc, patient) => {
      (patient.medical?.chronicDiseases || []).forEach((disease) => {
        acc[disease] = (acc[disease] || 0) + 1;
      });
      return acc;
    }, {});
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredPatients]);

  const mostCommonDisease = diseaseEntries[0]?.name || t("common.none");

  const statusPieData = [
    { name: t("dashboard.critical"), value: criticalPatients, fill: statusColors.critical },
    { name: t("dashboard.stable"), value: stablePatients, fill: statusColors.stable }
  ];

  const alertsTrend = useMemo(() => {
    const labels = [];
    const points = [];
    const days = filterDays[range];
    for (let index = days - 1; index >= 0; index -= 1) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - index);
      const key = day.toISOString().slice(0, 10);
      labels.push(key);
      points.push({ dateKey: key, dayLabel: day.toLocaleDateString(), alerts: 0 });
    }

    filteredPatients.forEach((patient) => {
      (patient.healthHistory || []).forEach((entry) => {
        if (entry.status !== "critical" || !entry.updatedAt) return;
        const key = new Date(entry.updatedAt).toISOString().slice(0, 10);
        const point = points.find((item) => item.dateKey === key);
        if (point) point.alerts += 1;
      });
    });

    return points;
  }, [filteredPatients, range]);

  const recentCriticalAlerts = [...alerts].slice(0, 5);

  return (
    <div className="page">
      <h2>{t("dashboard.analyticsTitle")}</h2>
      <div className="row analytics-filters">
        <button type="button" className={`btn small ${range === "today" ? "" : "secondary"}`} onClick={() => setRange("today")}>
          {t("dashboard.analytics.filters.today")}
        </button>
        <button type="button" className={`btn small ${range === "week" ? "" : "secondary"}`} onClick={() => setRange("week")}>
          {t("dashboard.analytics.filters.week")}
        </button>
        <button type="button" className={`btn small ${range === "month" ? "" : "secondary"}`} onClick={() => setRange("month")}>
          {t("dashboard.analytics.filters.month")}
        </button>
      </div>
      <div className="stats-grid">
        <div className="card"><h3>{totalPatients}</h3><p>{t("dashboard.analytics.totalPatients")}</p></div>
        <div className="card"><h3>{criticalPatients}</h3><p>{t("dashboard.analytics.criticalPatients")}</p></div>
        <div className="card"><h3>{stablePatients}</h3><p>{t("dashboard.analytics.stablePatients")}</p></div>
        <div className="card"><h3>{newPatientsThisWeek}</h3><p>{t("dashboard.analytics.newPatientsWeek")}</p></div>
      </div>

      <div className="grid-3 analytics-grid">
        <div className="card analytics-card">
          <h4>{t("dashboard.analytics.statusDistribution")}</h4>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={statusPieData} dataKey="value" nameKey="name" outerRadius={88} label>
                {statusPieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card analytics-card">
          <h4>{t("dashboard.analytics.alertsTrend")}</h4>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={alertsTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="dayLabel" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="alerts" stroke="#1c7be6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card analytics-card">
          <h4>{t("dashboard.analytics.diseaseDistribution")}</h4>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={diseaseEntries.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" interval={0} angle={-20} textAnchor="end" height={80} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#1c7be6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h4>{t("dashboard.analytics.healthTrends")}</h4>
          <p><strong>{t("dashboard.analytics.avgTemperature")}:</strong> {avgTemperature}°C</p>
          <p><strong>{t("dashboard.analytics.avgOxygen")}:</strong> {avgOxygen}%</p>
          <p><strong>{t("dashboard.analytics.mostCommonDisease")}:</strong> {mostCommonDisease}</p>
        </div>
        <div className="card">
          <h4>{t("dashboard.analytics.recentCriticalAlerts")}</h4>
          {recentCriticalAlerts.length ? (
            <ul className="profile-history">
              {recentCriticalAlerts.map((alert) => (
                <li key={`${alert.patientId}-${alert.updatedAt}`}>
                  <strong>{alert.fullName}</strong> - {(alert.reasons || []).map((reason) => t(`alerts.reasons.${reason}`)).join(", ")}
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("alerts.none")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default AnalyticsPage;
