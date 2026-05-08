import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

function Sidebar() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const role = user?.role;

  const roleLinks = {
    admin: [
      { to: "/dashboard", label: t("nav.dashboard") },
      { to: "/patients", label: t("nav.patients") },
      { to: "/alerts", label: t("nav.alerts") },
      { to: "/analytics", label: t("nav.analytics") },
      { to: "/settings", label: t("nav.settings") }
    ],
    clinician: [
      { to: "/dashboard", label: t("nav.dashboard") },
      { to: "/patients", label: t("nav.patients") },
      { to: "/alerts", label: t("nav.alerts") },
      { to: "/profile", label: t("nav.profile") },
      { to: "/settings", label: t("nav.settings") }
    ],
    patient: [
      { to: "/dashboard", label: t("nav.myHealth") },
      { to: "/alerts", label: t("nav.myAlerts") },
      { to: "/profile", label: t("nav.profile") },
      { to: "/settings", label: t("nav.settings") }
    ]
  };

  return (
    <aside className="sidebar">
      {(roleLinks[role] || []).map((item) => (
        <Link key={item.to} to={item.to}>{item.label}</Link>
      ))}
    </aside>
  );
}

export default Sidebar;
