import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { getQueue } from "../utils/offlineQueue";
import { enqueueOfflineAction, isOnline as isOnlineState, processPendingSync } from "../utils/syncService";

const OfflineContext = createContext(null);

export function OfflineProvider({ children }) {
  const [networkOnline, setNetworkOnline] = useState(navigator.onLine);
  const [serverAvailable, setServerAvailable] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(getQueue().length);
  const [lastSyncMessage, setLastSyncMessage] = useState("");
  const [lastSyncError, setLastSyncError] = useState("");
  const [lastSyncedCount, setLastSyncedCount] = useState(0);

  const online = isOnlineState(networkOnline, serverAvailable);

  useEffect(() => {
    const onOnline = () => setNetworkOnline(true);
    const onOffline = () => setNetworkOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const refreshQueueCount = () => setPendingCount(getQueue().length);

  const queueRequest = (payload) => {
    const count = enqueueOfflineAction(payload);
    setPendingCount(count);
    setLastSyncMessage("sync.savedOffline");
    return count;
  };

  const checkServer = async () => {
    if (!networkOnline) {
      setServerAvailable(false);
      return false;
    }
    try {
      await api.get("/health");
      setServerAvailable(true);
      return true;
    } catch (_e) {
      setServerAvailable(false);
      return false;
    }
  };

  const syncQueue = async () => {
    const serverOk = await checkServer();
    setSyncing(true);
    setLastSyncError("");
    setLastSyncMessage("");
    const result = await processPendingSync({
      networkOnline,
      serverAvailable: serverOk
    });
    setSyncing(false);
    refreshQueueCount();

    if (!result.ok) {
      setLastSyncError(result.messageKey);
      return result;
    }

    setLastSyncedCount(result.syncedCount);
    setLastSyncMessage(result.messageKey);
    return result;
  };

  useEffect(() => {
    checkServer();
    const interval = setInterval(checkServer, 15000);
    return () => clearInterval(interval);
  }, [networkOnline]);

  useEffect(() => {
    if (online) syncQueue();
  }, [online]);

  const value = useMemo(
    () => ({
      isOnline: online,
      networkOnline,
      serverAvailable,
      syncing,
      pendingCount,
      queueRequest,
      refreshQueueCount,
      syncQueue,
      lastSyncMessage,
      lastSyncError,
      lastSyncedCount
    }),
    [online, networkOnline, serverAvailable, syncing, pendingCount, lastSyncMessage, lastSyncError, lastSyncedCount]
  );
  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>;
}

export const useOffline = () => useContext(OfflineContext);
