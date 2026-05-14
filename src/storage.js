// localStorage wrapper. Per-collection key with id->qty map.

const PREFIX = "figurinhas:collection:";
const FLAG_FIRST_RUN = "figurinhas:first-run-dismissed";
const KEY_THEME = "figurinhas:theme"; // 'auto' | 'light' | 'dark'

export function loadCollection(collectionId) {
  try {
    const raw = localStorage.getItem(PREFIX + collectionId);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCollection(collectionId, map) {
  // Drop zero entries to keep storage compact.
  const compact = {};
  for (const k of Object.keys(map)) {
    if (map[k] > 0) compact[k] = map[k];
  }
  localStorage.setItem(PREFIX + collectionId, JSON.stringify(compact));
}

export function isFirstRunDismissed() {
  return localStorage.getItem(FLAG_FIRST_RUN) === "1";
}
export function dismissFirstRun() {
  localStorage.setItem(FLAG_FIRST_RUN, "1");
}

export function getTheme() {
  return localStorage.getItem(KEY_THEME) || "auto";
}
export function setTheme(t) {
  localStorage.setItem(KEY_THEME, t);
}
