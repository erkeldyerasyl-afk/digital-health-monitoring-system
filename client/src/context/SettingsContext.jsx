import { createContext, useContext, useEffect, useMemo, useState } from "react";

const SettingsContext = createContext(null);

const defaultSettings = {
  notifications: {
    criticalAlerts: true,
    reminders: true,
    emailUpdates: false
  },
  theme: "light",
  dashboard: {
    compactMode: false,
    viewMode: "cards"
  }
};

function readSettings() {
  try {
    return { ...defaultSettings, ...(JSON.parse(localStorage.getItem("dhms_settings")) || {}) };
  } catch (_e) {
    return defaultSettings;
  }
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(readSettings);

  useEffect(() => {
    localStorage.setItem("dhms_settings", JSON.stringify(settings));
    document.body.dataset.theme = settings.theme;
  }, [settings]);

  const setTheme = (theme) => setSettings((prev) => ({ ...prev, theme }));
  const setNotification = (key, value) =>
    setSettings((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [key]: value }
    }));
  const setDashboardPref = (key, value) =>
    setSettings((prev) => ({
      ...prev,
      dashboard: { ...prev.dashboard, [key]: value }
    }));

  const value = useMemo(
    () => ({ settings, setTheme, setNotification, setDashboardPref }),
    [settings]
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
