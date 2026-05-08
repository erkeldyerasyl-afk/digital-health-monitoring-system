import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phoneNumber: "",
    address: "",
    age: 0,
    gender: "male"
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [touched, setTouched] = useState({});

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validateForm = (values) => {
    const nextErrors = {};
    if (!String(values.fullName || "").trim()) {
      nextErrors.fullName = t("auth.validation.fullNameRequired");
    }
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

  const submit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForm(form);
    setErrors(validationErrors);
    setTouched({ fullName: true, email: true, password: true });
    if (Object.keys(validationErrors).length) return;
    try {
      setApiError("");
      const user = await register(form);
      const lastAccount = {
        fullName: user?.fullName || form.fullName.trim(),
        email: user?.email || form.email.trim().toLowerCase(),
        role: user?.role || "patient",
        createdAt: new Date().toISOString(),
        loginSecret: btoa(String(form.password || ""))
      };
      localStorage.setItem("dhms_last_registered", JSON.stringify(lastAccount));
      const recent = JSON.parse(localStorage.getItem("dhms_recent_registered") || "[]");
      const nextRecent = [lastAccount, ...recent.filter((item) => item.email !== lastAccount.email)].slice(0, 5);
      localStorage.setItem("dhms_recent_registered", JSON.stringify(nextRecent));
      navigate("/dashboard");
    } catch (err) {
      setApiError(err.response?.data?.message || t("auth.registerFailed"));
    }
  };

  return (
    <div className="page center">
      <form className="card auth-card" onSubmit={submit}>
        <h2>{t("auth.registerTitle")}</h2>
        {apiError && <p className="error">{apiError}</p>}
        <div className="auth-field">
          <input
            className={`input ${touched.fullName && errors.fullName ? "input-invalid" : ""}`}
            placeholder={t("auth.fullName")}
            value={form.fullName}
            onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
            onChange={(e) => {
              const next = { ...form, fullName: e.target.value };
              setForm(next);
              setErrors(validateForm(next));
            }}
          />
          {touched.fullName && errors.fullName && <p className="error inline-error">{errors.fullName}</p>}
        </div>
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
        <input className="input" placeholder={t("auth.phoneNumber")} value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
        <input className="input" placeholder={t("auth.address")} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <button className="btn" disabled={!isValid}>{t("nav.register")}</button>
      </form>
    </div>
  );
}

export default RegisterPage;
