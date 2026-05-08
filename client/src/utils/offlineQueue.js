const KEY = "dhms_offline_queue";

export const getQueue = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (_e) {
    return [];
  }
};

export const addQueueItem = (item) => {
  const queue = getQueue();
  queue.push(item);
  localStorage.setItem(KEY, JSON.stringify(queue));
};

export const clearQueue = () => localStorage.removeItem(KEY);

export const setQueue = (queue = []) => {
  localStorage.setItem(KEY, JSON.stringify(queue));
};
