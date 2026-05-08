import { useMemo, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "./LanguageSwitcher";
import NotificationBell from "./NotificationBell";

function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const role = user?.role;
  const [menuOpen, setMenuOpen] = useState(false);

  const roleLinks = useMemo(() => ({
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
  }), [t]);

  return (
    <header className="navbar">
      <div className="nav-left">
        <h2 className="nav-title">{t("appName")}</h2>
      </div>

      <button
        type="button"
        className="nav-toggle"
        aria-label="Toggle navigation menu"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        ☰
      </button>

      <div className={`nav-center ${menuOpen ? "open" : ""}`}>
        <nav className="nav-menu">
          {user ? (
            (roleLinks[role] || []).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-pill ${isActive ? "active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))
          ) : (
            <>
              <NavLink to="/login" className={({ isActive }) => `nav-pill ${isActive ? "active" : ""}`} onClick={() => setMenuOpen(false)}>{t("nav.login")}</NavLink>
              <NavLink to="/register" className={({ isActive }) => `nav-pill ${isActive ? "active" : ""}`} onClick={() => setMenuOpen(false)}>{t("nav.register")}</NavLink>
            </>
          )}
        </nav>
      </div>

      <div className="nav-right">
        <NotificationBell />
        <LanguageSwitcher />
        {user && <button onClick={logout} className="btn danger nav-logout">{t("nav.logout")}</button>}
      </div>
    </header>
  );
}

export default Navbar;
