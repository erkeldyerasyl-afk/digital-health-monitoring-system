import { useLanguage } from "../context/LanguageContext";

function LanguageSwitcher() {
  const { language, switchLanguage } = useLanguage();
  return (
    <select value={language} onChange={(e) => switchLanguage(e.target.value)} className="input nav-language-select">
      <option value="en">EN</option>
      <option value="ru">RU</option>
      <option value="kz">KZ</option>
    </select>
  );
}

export default LanguageSwitcher;
