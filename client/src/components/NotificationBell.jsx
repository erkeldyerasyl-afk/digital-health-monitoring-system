import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useSettings } from "../context/SettingsContext";

function NotificationBell() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (!user) return;
    api.get("/alerts").then(({ data }) => setAlerts(data || [])).catch(() => setAlerts([]));
  }, [user]);

  const reminders = useMemo(() => {
    if (!settings.notifications.reminders || user?.role !== "patient") return [];
    return [t("patient.reminderMorning"), t("patient.reminderHydration"), t("patient.reminderEvening")];
  }, [settings.notifications.reminders, user?.role, t]);

  const notificationCount = alerts.length + reminders.length;
  if (!user) return null;

  return (
    <div className="notif-wrap">
      <button type="button" className="notif-btn" onClick={() => setOpen((prev) => !prev)}>
        <span className="notif-icon" aria-hidden="true">🔔</span>
        {notificationCount > 0 && <span className="notif-count">{notificationCount}</span>}
      </button>
      {open && (
        <div className="notif-panel">
          <h4>{t("nav.notifications")}</h4>
          {alerts.map((alert) => (
            <div key={alert.patientId} className="notif-item critical">
              <strong>{t("alerts.urgent")}:</strong> {alert.fullName}
            </div>
          ))}
          {reminders.map((reminder) => (
            <div key={reminder} className="notif-item">{reminder}</div>
          ))}
          {!alerts.length && !reminders.length && (
            <div className="notif-item">{t("common.noData")}</div>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
