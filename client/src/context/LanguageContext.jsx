import { createContext, useContext, useMemo, useState } from "react";
import { translations } from "../i18n/translations";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(localStorage.getItem("dhms_lang") || "en");

  const switchLanguage = (lang) => {
    setLanguage(lang);
    localStorage.setItem("dhms_lang", lang);
  };

  const t = (key, params = {}) => {
    const value = key.split(".").reduce((acc, part) => acc?.[part], translations[language]);
    const fallback = key.split(".").reduce((acc, part) => acc?.[part], translations.en);
    const raw = value ?? fallback ?? key;
    if (typeof raw !== "string") return key;
    return raw.replace(/\{\{(\w+)\}\}/g, (_, token) => String(params[token] ?? ""));
  };

  const value = useMemo(() => ({ language, switchLanguage, t }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
