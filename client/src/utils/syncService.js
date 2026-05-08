import api from "../api/axios";
import { addQueueItem, getQueue, setQueue } from "./offlineQueue";

const nowIso = () => new Date().toISOString();

export const isOnline = (networkOnline, serverAvailable) =>
  Boolean(networkOnline && serverAvailable);

export const enqueueOfflineAction = (action) => {
  const queue = getQueue();
  const item = {
    id: action.id || `${action.type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: action.type,
    endpoint: action.endpoint,
    method: action.method || "POST",
    data: action.data || {},
    dedupeKey: action.dedupeKey || null,
    queuedAt: nowIso()
  };

  const nextQueue = item.dedupeKey
    ? queue.filter((q) => q.dedupeKey !== item.dedupeKey).concat(item)
    : queue.concat(item);

  setQueue(nextQueue);
  return nextQueue.length;
};

const requestFromItem = (item) => {
  if (item.endpoint) {
    return api.request({
      url: item.endpoint,
      method: item.method,
      data: item.data
    });
  }

  if (item.type === "create-patient") {
    return api.post("/patients", item.data);
  }
  if (item.type === "update-patient" && item.data?.id) {
    return api.put(`/patients/${item.data.id}`, item.data);
  }
  if (item.type === "profile-update") {
    return api.put("/profile", item.data);
  }
  return Promise.resolve();
};

export const processPendingSync = async ({ networkOnline, serverAvailable }) => {
  if (!isOnline(networkOnline, serverAvailable)) {
    return { ok: false, syncedCount: 0, messageKey: "sync.offlineConnection" };
  }

  let queue = getQueue();
  if (!queue.length) {
    return { ok: true, syncedCount: 0, messageKey: "sync.noPendingRecords" };
  }

  let syncedCount = 0;
  while (queue.length) {
    const item = queue[0];
    try {
      await requestFromItem(item);
      queue.shift();
      syncedCount += 1;
      setQueue(queue);
    } catch (error) {
      if (!error.response) {
        return { ok: false, syncedCount, messageKey: "sync.serverUnavailable" };
      }
      queue.shift();
      setQueue(queue);
    }
  }

  return { ok: true, syncedCount, messageKey: "sync.syncedCount" };
};
