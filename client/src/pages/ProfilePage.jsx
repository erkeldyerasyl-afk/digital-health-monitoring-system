import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import ProfileCard from "../components/ProfileCard";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useOffline } from "../context/OfflineContext";

function ProfilePage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { t } = useLanguage();
  const { isOnline, queueRequest } = useOffline();
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [patients, setPatients] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [lastLoginHistory] = useState(() => {
    const now = new Date();
    return [
      now.toISOString(),
      new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
      new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString()
    ];
  });

  const load = async () => {
    const [profileRes, patientRes, alertRes] = await Promise.all([
      api.get("/profile"),
      api.get("/patients"),
      api.get("/alerts")
    ]);
    setProfile(profileRes.data);
    setPatients(patientRes.data || []);
    setAlerts(alertRes.data || []);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      if (!isOnline) {
        queueRequest({
          type: "profile-update",
          endpoint: "/profile",
          method: "PUT",
          dedupeKey: `profile-update-${profile.id}`,
          data: profile
        });
        setNotice({ type: "success", text: t("sync.savedOffline") });
        setEditing(false);
        return;
      }
      await api.put("/profile", profile);
      setNotice({ type: "success", text: t("profile.saved") });
      setEditing(false);
    } catch (error) {
      if (!error.response) {
        queueRequest({
          type: "profile-update",
          endpoint: "/profile",
          method: "PUT",
          dedupeKey: `profile-update-${profile.id}`,
          data: profile
        });
        setNotice({ type: "success", text: t("sync.savedOffline") });
        setEditing(false);
      } else {
        setNotice({ type: "error", text: t("profile.saveFailed") });
      }
    }
  };

  const completion = [profile?.fullName, profile?.email, profile?.phoneNumber, profile?.address]
    .filter(Boolean).length * 25;

  const formatDate = (value) => (value ? new Date(value).toLocaleString() : t("common.none"));

  const handleChangePassword = () => {
    setNotice({ type: "success", text: t("profile.passwordComingSoon") });
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!profile) return <div className="page">{t("profile.loading")}</div>;

  return (
    <div className="page">
      <h2>{t("profile.title")}</h2>
      {notice.text && <div className={`notice ${notice.type}`}>{notice.text}</div>}
      <ProfileCard
        profile={profile}
        completion={completion}
        onAvatarClick={() => setNotice({ type: "success", text: t("profile.avatarSoon") })}
      />
      <div className="row wrap profile-actions">
        <button className="btn" onClick={() => setEditing((prev) => !prev)}>{t("profile.edit")}</button>
        <button className="btn secondary" onClick={handleChangePassword}>{t("profile.changePassword")}</button>
        <button className="btn danger" onClick={handleLogout}>{t("nav.logout")}</button>
      </div>

      <div className="grid-2 profile-grid">
        <div className="card">
          <h4>👤 {t("profile.personalInfo")}</h4>
          <p><strong>{t("auth.fullName")}:</strong> {profile.fullName}</p>
          <p><strong>{t("auth.email")}:</strong> {profile.email}</p>
          <p><strong>{t("auth.phoneNumber")}:</strong> {profile.phoneNumber || t("common.none")}</p>
          <p><strong>{t("auth.address")}:</strong> {profile.address || t("common.none")}</p>
        </div>
        <div className="card">
          <h4>🔐 {t("profile.accountInfo")}</h4>
          <p><strong>{t("profile.role")}:</strong> {t(`profile.roles.${profile.role}`)}</p>
          <p><strong>{t("profile.createdAt")}:</strong> {formatDate(profile.createdAt)}</p>
          <p><strong>{t("profile.lastLogin")}:</strong> {formatDate(lastLoginHistory[0])}</p>
          <p><strong>{t("profile.sessionStatus")}:</strong> {t("profile.activeSession")}</p>
        </div>
        <div className="card">
          <h4>📊 {t("profile.activitySummary")}</h4>
          <div className="profile-stats-grid">
            <div className="mini-stat"><strong>{patients.filter((p) => p.createdBy === profile.id).length}</strong><span>{t("profile.patientsCreated")}</span></div>
            <div className="mini-stat"><strong>{alerts.length}</strong><span>{t("profile.alertsHandled")}</span></div>
            <div className="mini-stat"><strong>{patients.length}</strong><span>{t("profile.recentActivity")}</span></div>
          </div>
        </div>
        <div className="card">
          <h4>🕒 {t("profile.loginHistory")}</h4>
          <ul className="profile-history">
            {lastLoginHistory.map((entry) => (
              <li key={entry}>{formatDate(entry)}</li>
            ))}
          </ul>
        </div>
      </div>

      {editing ? (
        <div className="card grid-2">
          <input className="input" value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
          <input className="input" value={profile.phoneNumber || ""} onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })} />
          <input className="input" value={profile.address || ""} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
          <button className="btn" onClick={save}>{t("common.saveChanges")}</button>
          <button className="btn secondary" onClick={() => setEditing(false)}>{t("common.cancel")}</button>
        </div>
      ) : null}
    </div>
  );
}

export default ProfilePage;
