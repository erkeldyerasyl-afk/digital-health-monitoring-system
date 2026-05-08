import { useLanguage } from "../context/LanguageContext";
import { useOffline } from "../context/OfflineContext";

function OfflineBanner() {
  const { isOnline } = useOffline();
  const { t } = useLanguage();
  if (isOnline) return null;
  return <div className="offline-banner">{t("sync.offlineMode")}</div>;
}

export default OfflineBanner;
