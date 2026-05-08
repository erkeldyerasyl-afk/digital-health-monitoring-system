import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

function LandingPage() {
  const { t } = useLanguage();
  return (
    <div className="page center">
      <h1>{t("appName")}</h1>
      <p>{t("landing.subtitle")}</p>
      <div className="row">
        <Link className="btn" to="/login">{t("nav.login")}</Link>
        <Link className="btn secondary" to="/register">{t("nav.register")}</Link>
      </div>
    </div>
  );
}

export default LandingPage;
