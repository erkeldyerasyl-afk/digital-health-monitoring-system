import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

function NotFoundPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const targetPath = user ? "/dashboard" : "/login";

  return (
    <div className="page center">
      <div className="card notfound-card">
        <h2>404</h2>
        <h3>{t("notFound.title")}</h3>
        <p>{t("notFound.description")}</p>
        <Link to={targetPath} className="btn notfound-btn">
          {user ? t("notFound.backToDashboard") : t("notFound.backToLogin")}
        </Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
