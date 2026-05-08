import { useLanguage } from "../context/LanguageContext";
import { useOffline } from "../context/OfflineContext";
import { useAuth } from "../context/AuthContext";

function SyncIndicator() {
  const { user } = useAuth();
  const { syncing, pendingCount, lastSyncMessage, lastSyncedCount } = useOffline();
  const { t } = useLanguage();
  if (!pendingCount && !syncing && !lastSyncMessage) return null;
  const isPatient = user?.role === "patient";

  if (isPatient) {
    return (
      <div className="sync-indicator">
        {syncing ? t("sync.syncing") : pendingCount ? t("sync.pendingLight", { count: pendingCount }) : t("sync.ready")}
      </div>
    );
  }

  const message =
    syncing
      ? t("sync.syncing")
      : lastSyncMessage === "sync.syncedCount"
        ? t("sync.syncedCount", { count: lastSyncedCount })
        : pendingCount
          ? t("sync.pendingCount", { count: pendingCount })
          : t("sync.ready");

  return (
    <div className="sync-indicator">
      {message}
    </div>
  );
}

export default SyncIndicator;
