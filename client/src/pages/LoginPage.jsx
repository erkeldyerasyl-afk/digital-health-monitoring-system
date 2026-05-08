import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const demoAccounts = {
  admin: { email: "admin@clinic.com", password: "Admin@123" },
  clinician: { email: "clinician@clinic.com", password: "Clinician@123" },
  patient: { email: "patient@clinic.com", password: "Patient@123" }
};

function LoginPage() {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [touched, setTouched] = useState({});
  const [loggingRole, setLoggingRole] = useState("");
  const [lastRegistered, setLastRegistered] = useState(null);
  const [recentAccounts, setRecentAccounts] = useState([]);
  const [accountActionError, setAccountActionError] = useState("");
  const [showReset, setShowReset] = useState(false);
  const [resetForm, setResetForm] = useState({ email: "", newPassword: "" });
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetting, setResetting] = useState(false);
  const safeResetEmail = String(resetForm?.email || "").trim();
  const safeResetPassword = String(resetForm?.newPassword || "");
  const resetValid =
    emailRegex.test(safeResetEmail) &&
    safeResetPassword.length >= 8 &&
    /[A-Z]/.test(safeResetPassword) &&
    /\d/.test(safeResetPassword);
  const validateForm = (values) => {
    const nextErrors = {};
    if (!emailRegex.test(String(values.email || "").trim())) {
      nextErrors.email = t("auth.validation.invalidEmail");
    }
    const password = String(values.password || "");
    if (!password) {
      nextErrors.password = t("auth.validation.passwordRequired");
    } else if (password.length < 8) {
      nextErrors.password = t("auth.validation.passwordMin");
    } else if (!/[A-Z]/.test(password)) {
      nextErrors.password = t("auth.validation.passwordUpper");
    } else if (!/\d/.test(password)) {
      nextErrors.password = t("auth.validation.passwordNumber");
    }
    return nextErrors;
  };

  const isValid = Object.keys(validateForm(form)).length === 0;

  useEffect(() => {
    const rawLast = localStorage.getItem("dhms_last_registered");
    if (rawLast) {
      try {
        setLastRegistered(JSON.parse(rawLast));
      } catch (_e) {
        setLastRegistered(null);
      }
    }
    const localRecent = JSON.parse(localStorage.getItem("dhms_recent_registered") || "[]");
    if (Array.isArray(localRecent) && localRecent.length) {
      setRecentAccounts(localRecent.slice(0, 5));
    }
    api.get("/auth/recent-accounts")
      .then(({ data }) => {
        if (Array.isArray(data) && data.length) {
          setRecentAccounts((prev) => {
            const merged = [...prev];
            data.forEach((serverAccount) => {
              if (!merged.some((item) => item.email === serverAccount.email)) {
                merged.push(serverAccount);
              }
            });
            return merged
              .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
              .slice(0, 5);
          });
        }
      })
      .catch(() => null);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForm(form);
    setErrors(validationErrors);
    setTouched({ email: true, password: true });
    if (Object.keys(validationErrors).length) return;
    try {
      setApiError("");
      await login(form);
      navigate("/dashboard");
    } catch (err) {
      setApiError(err.response?.data?.message || t("auth.loginFailed"));
    }
  };

  const fillDemo = (role) => {
    const nextForm = demoAccounts[role];
    setApiError("");
    setForm(nextForm);
    setErrors(validateForm(nextForm));
  };

  const loginAsDemo = async (role) => {
    const creds = demoAccounts[role];
    try {
      setApiError("");
      setLoggingRole(role);
      await login(creds);
      navigate("/dashboard");
    } catch (err) {
      setApiError(err.response?.data?.message || t("auth.loginFailed"));
    } finally {
      setLoggingRole("");
    }
  };

  const fillRecentAccount = (account) => {
    setAccountActionError("");
    const next = { email: account.email, password: "" };
    setForm(next);
    setTouched({ email: true, password: false });
    setErrors(validateForm(next));
  };

  const loginAsRecent = async (account) => {
    try {
      setAccountActionError("");
      setApiError("");
      setLoggingRole(account.email);
      const localRecent = JSON.parse(localStorage.getItem("dhms_recent_registered") || "[]");
      const localMatch = localRecent.find((item) => item.email === account.email && item.loginSecret);
      if (!localMatch) {
        fillRecentAccount(account);
        setAccountActionError(t("auth.recentNeedPassword"));
        return;
      }
      const decodedPassword = atob(localMatch.loginSecret);
      await login({ email: account.email, password: decodedPassword });
      navigate("/dashboard");
    } catch (err) {
      setApiError(err.response?.data?.message || t("auth.loginFailed"));
    } finally {
      setLoggingRole("");
    }
  };

  const submitResetPassword = async (e) => {
    e.preventDefault();
    setResetError("");
    setResetMessage("");
    if (!emailRegex.test(String(resetForm.email || "").trim())) {
      setResetError(t("auth.validation.invalidEmail"));
      return;
    }
    const newPassword = String(resetForm.newPassword || "");
    if (!newPassword) {
      setResetError(t("auth.validation.passwordRequired"));
      return;
    }
    if (newPassword.length < 8) {
      setResetError(t("auth.validation.passwordMin"));
      return;
    }
    if (!/[A-Z]/.test(newPassword)) {
      setResetError(t("auth.validation.passwordUpper"));
      return;
    }
    if (!/\d/.test(newPassword)) {
      setResetError(t("auth.validation.passwordNumber"));
      return;
    }
    try {
      setResetting(true);
      const { data } = await api.post("/auth/reset-password", resetForm);
      const email = resetForm.email.toLowerCase().trim();
      const temp = data.temporaryPassword;
      if (temp) {
        const localRecent = JSON.parse(localStorage.getItem("dhms_recent_registered") || "[]");
        const updated = localRecent.map((item) =>
          item.email === email ? { ...item, loginSecret: btoa(temp) } : item
        );
        localStorage.setItem("dhms_recent_registered", JSON.stringify(updated));
      }
      setResetMessage(t("auth.passwordUpdated"));
      setForm((prev) => ({ ...prev, email: email, password: data.temporaryPassword || prev.password }));
    } catch (err) {
      const serverMessage = err.response?.data?.message || "";
      if (serverMessage === "Email not found") {
        setResetError(t("auth.emailNotFound"));
      } else if (serverMessage === "Invalid password") {
        setResetError(t("auth.invalidPassword"));
      } else if (serverMessage === "Invalid email format") {
        setResetError(t("auth.validation.invalidEmail"));
      } else {
        setResetError(t("auth.resetFailed"));
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="page center">
      <form className="card auth-card" onSubmit={submit}>
        <h2>{t("auth.loginTitle")}</h2>
        {apiError && <p className="error">{apiError}</p>}
        <div className="auth-field">
          <input
            className={`input ${touched.email && errors.email ? "input-invalid" : ""}`}
            placeholder={t("auth.email")}
            value={form.email}
            onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
            onChange={(e) => {
              const next = { ...form, email: e.target.value };
              setForm(next);
              setErrors(validateForm(next));
            }}
          />
          {touched.email && errors.email && <p className="error inline-error">{errors.email}</p>}
        </div>
        <div className="auth-field">
          <input
            className={`input ${touched.password && errors.password ? "input-invalid" : ""}`}
            placeholder={t("auth.password")}
            type="password"
            value={form.password}
            onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
            onChange={(e) => {
              const next = { ...form, password: e.target.value };
              setForm(next);
              setErrors(validateForm(next));
            }}
          />
          {touched.password && errors.password && <p className="error inline-error">{errors.password}</p>}
        </div>
        <button className="btn" disabled={!isValid}>{t("nav.login")}</button>
        <button type="button" className="btn secondary small" onClick={() => setShowReset((prev) => !prev)}>
          {t("auth.forgotPassword")}
        </button>

        {showReset && (
          <div className="demo-box">
            <h4>🔐 {t("auth.resetPassword")}</h4>
            <form className="auth-field" onSubmit={submitResetPassword}>
              <input
                className="input"
                placeholder={t("auth.email")}
                value={resetForm.email}
                onChange={(e) => setResetForm((prev) => ({ ...prev, email: e.target.value }))}
              />
              <input
                className="input"
                placeholder={t("auth.newPasswordOptional")}
                type="password"
                value={resetForm.newPassword}
                onChange={(e) => setResetForm((prev) => ({ ...prev, newPassword: e.target.value }))}
              />
              <button className="btn small" disabled={resetting || !resetValid}>
                {resetting ? t("common.loading") : t("auth.resetPassword")}
              </button>
            </form>
            {resetMessage && <p className="success inline-error">{resetMessage}</p>}
            {resetError && <p className="error inline-error">{resetError}</p>}
          </div>
        )}

        <div className="demo-box">
          <h4>🧪 {t("auth.demoAccounts")}</h4>
          <div className="demo-grid">
            <button type="button" className="btn secondary small" onClick={() => fillDemo("admin")}>{t("auth.fillAdminDemo")}</button>
            <button type="button" className="btn secondary small" onClick={() => fillDemo("clinician")}>{t("auth.fillClinicianDemo")}</button>
            <button type="button" className="btn secondary small" onClick={() => fillDemo("patient")}>{t("auth.fillPatientDemo")}</button>
          </div>
          <div className="demo-grid">
            <button type="button" className="btn small" disabled={loggingRole === "admin"} onClick={() => loginAsDemo("admin")}>
              {loggingRole === "admin" ? t("common.loading") : t("auth.loginAsAdmin")}
            </button>
            <button type="button" className="btn small" disabled={loggingRole === "clinician"} onClick={() => loginAsDemo("clinician")}>
              {loggingRole === "clinician" ? t("common.loading") : t("auth.loginAsClinician")}
            </button>
            <button type="button" className="btn small" disabled={loggingRole === "patient"} onClick={() => loginAsDemo("patient")}>
              {loggingRole === "patient" ? t("common.loading") : t("auth.loginAsPatient")}
            </button>
          </div>
        </div>

        {(lastRegistered || recentAccounts.length > 0) && (
          <div className="demo-box">
            <h4>🆕 {t("auth.lastRegisteredTitle")}</h4>
            {lastRegistered && (
              <p className="subtle">
                {t("auth.lastRegisteredLabel")}: <strong>{lastRegistered.email}</strong> ({lastRegistered.role})
              </p>
            )}
            {accountActionError && <p className="error inline-error">{accountActionError}</p>}
            {!!recentAccounts.length && (
              <div className="recent-accounts">
                {recentAccounts.slice(0, 5).map((account) => (
                  <div key={account.email} className="recent-account-card" onClick={() => fillRecentAccount(account)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && fillRecentAccount(account)}>
                    <div className="row between">
                      <strong>{account.fullName || account.email}</strong>
                      <span className={`role-pill role-${account.role}`}>{t(`profile.roles.${account.role}`)}</span>
                    </div>
                    <p className="subtle">{account.email}</p>
                    <button
                      type="button"
                      className="btn small"
                      onClick={(e) => {
                        e.stopPropagation();
                        loginAsRecent(account);
                      }}
                      disabled={loggingRole === account.email}
                    >
                      {loggingRole === account.email ? t("common.loading") : t("auth.loginAsUser")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </form>
    </div>
  );
}

export default LoginPage;
