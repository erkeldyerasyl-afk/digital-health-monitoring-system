import { useLanguage } from "../context/LanguageContext";

function ProfileCard({ profile, completion, onAvatarClick }) {
  const { t } = useLanguage();
  const roleLabel = t(`profile.roles.${profile.role}`) || profile.role;

  return (
    <div className="card profile-hero">
      <div className="row">
        <button className="avatar profile-avatar-btn" onClick={onAvatarClick}>
          {(profile.fullName || "?").slice(0, 1).toUpperCase()}
        </button>
        <div className="profile-hero-main">
          <h3>{profile.fullName}</h3>
          <div className="row wrap">
            <span className="role-pill">{roleLabel}</span>
            <span className="online-pill">● {t("profile.onlineNow")}</span>
          </div>
          <p>{profile.email}</p>
        </div>
      </div>
      <div className="profile-completion">
        <div className="row between">
          <span>{t("profile.completion")}</span>
          <strong>{completion}%</strong>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${completion}%` }} />
        </div>
      </div>
    </div>
  );
}

export default ProfileCard;
