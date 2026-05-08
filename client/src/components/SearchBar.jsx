import { useLanguage } from "../context/LanguageContext";

function SearchBar({ value, onChange }) {
  const { t } = useLanguage();
  return (
    <input
      className="input"
      placeholder={t("common.searchPatients")}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export default SearchBar;
