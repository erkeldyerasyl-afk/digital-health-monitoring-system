import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useOffline } from "../context/OfflineContext";
import { useSettings } from "../context/SettingsContext";

function SettingsPage() {
  const navigate = useNavigate();
  const { language, switchLanguage, t } = useLanguage();
  const { user, updateUserLocal, logout } = useAuth();
  const { settings, setTheme, setNotification, setDashboardPref } = useSettings();
  const { isOnline, pendingCount, syncing, syncQueue, lastSyncMessage, lastSyncError, lastSyncedCount } = useOffline();
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || ""
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [syncInfo, setSyncInfo] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const isAdmin = user?.role === "admin";
  const isPatient = user?.role === "patient";

  const saveProfileLocal = async () => {
    try {
      setSavingProfile(true);
      setProfileMessage("");
      await new Promise((resolve) => setTimeout(resolve, 300));
      updateUserLocal({
        fullName: profileForm.fullName.trim(),
        email: profileForm.email.trim()
      });
      setProfileMessage(t("settings.profileSaved"));
    } catch (_e) {
      setProfileMessage(t("settings.profileSaveFailed"));
    } finally {
      setSavingProfile(false);
    }
  };

  const manualSync = async () => {
    const result = await syncQueue();
    if (result?.messageKey) setSyncInfo(result.messageKey);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="page">
      <h2>{t("settings.title")}</h2>
      <div className="card">
        <div className="row between">
          <h3>{t("settings.language")}</h3>
          <select
            className="input settings-input"
            value={language}
            onChange={(e) => switchLanguage(e.target.value)}
          >
            <option value="en">{t("settings.english")}</option>
            <option value="ru">{t("settings.russian")}</option>
            <option value="kz">{t("settings.kazakh")}</option>
          </select>
        </div>
        <p>{t("settings.currentLanguage")}: {language.toUpperCase()}</p>
      </div>

      <div className="card">
        <h3>{t("settings.accountSettings")}</h3>
        <p>{t("settings.profileSettings")}</p>
        <div className="grid-2">
          <input
            className="input"
            placeholder={t("settings.displayName")}
            value={profileForm.fullName}
            onChange={(e) => setProfileForm((prev) => ({ ...prev, fullName: e.target.value }))}
          />
          <input
            className="input"
            placeholder={t("auth.email")}
            value={profileForm.email}
            onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))}
          />
        </div>
        <button className="btn" onClick={saveProfileLocal} disabled={savingProfile}>
          {savingProfile ? t("settings.saving") : t("settings.saveProfile")}
        </button>
        {profileMessage && <p>{profileMessage}</p>}
      </div>

      <div className="card">
        <h3>{t("settings.notifications")}</h3>
        <p>{t("settings.privacy")}</p>
        <div className="settings-list">
          <label className="toggle-row">
            <span>{t("settings.criticalAlerts")}</span>
            <input
              type="checkbox"
              checked={settings.notifications.criticalAlerts}
              onChange={(e) => setNotification("criticalAlerts", e.target.checked)}
            />
          </label>
          <label className="toggle-row">
            <span>{t("settings.reminders")}</span>
            <input
              type="checkbox"
              checked={settings.notifications.reminders}
              onChange={(e) => setNotification("reminders", e.target.checked)}
            />
          </label>
          <label className="toggle-row">
            <span>{t("settings.emailUpdates")}</span>
            <input
              type="checkbox"
              checked={settings.notifications.emailUpdates}
              onChange={(e) => setNotification("emailUpdates", e.target.checked)}
            />
          </label>
        </div>
      </div>

      <div className="card">
        <h3>{t("settings.theme")}</h3>
        <label className="toggle-row">
          <span>{settings.theme === "dark" ? t("settings.darkMode") : t("settings.lightMode")}</span>
          <input
            type="checkbox"
            checked={settings.theme === "dark"}
            onChange={(e) => setTheme(e.target.checked ? "dark" : "light")}
          />
        </label>
      </div>

      {!isPatient && (
        <div className="card">
          <h3>{t("settings.offlineSync")}</h3>
          <p>{t("common.status")}: {isOnline ? t("common.online") : t("common.offline")}</p>
          <p>{t("common.pendingRecords")}: {pendingCount}</p>
          <button className="btn" disabled={syncing || !isOnline} onClick={manualSync}>
            {syncing ? t("common.loading") : t("common.syncNow")}
          </button>
          {(syncInfo || lastSyncMessage) && (
            <p className="success">
              {(syncInfo || lastSyncMessage) === "sync.syncedCount"
                ? t("sync.syncedCount", { count: lastSyncedCount })
                : t(syncInfo || lastSyncMessage)}
            </p>
          )}
          {lastSyncError && <p className="error">{t(lastSyncError)}</p>}
        </div>
      )}

      {isAdmin && (
        <div className="card">
          <h3>{t("settings.dashboardPreferences")}</h3>
          <label className="toggle-row">
            <span>{t("settings.compactMode")}</span>
            <input
              type="checkbox"
              checked={settings.dashboard.compactMode}
              onChange={(e) => setDashboardPref("compactMode", e.target.checked)}
            />
          </label>
          <div className="row">
            <button
              className={`btn ${settings.dashboard.viewMode === "cards" ? "" : "secondary"}`}
              onClick={() => setDashboardPref("viewMode", "cards")}
            >
              {t("settings.cardView")}
            </button>
            <button
              className={`btn ${settings.dashboard.viewMode === "table" ? "" : "secondary"}`}
              onClick={() => setDashboardPref("viewMode", "table")}
            >
              {t("settings.tableView")}
            </button>
          </div>
        </div>
      )}

      {isPatient && (
        <div className="card">
          <h3>{t("sync.lightStatusTitle")}</h3>
          <p>{t("sync.lightStatusText", { count: pendingCount })}</p>
        </div>
      )}

      <div className="card">
        <h3>{t("settings.session")}</h3>
        <button className="btn danger" onClick={handleLogout}>{t("nav.logout")}</button>
      </div>
    </div>
  );
}

export default SettingsPage;
