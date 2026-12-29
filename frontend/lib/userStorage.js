"use client";

export function createLocalId(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function normalizeUserKey(userOrKey) {
  if (!userOrKey) return "guest";
  if (typeof userOrKey === "string") {
    return userOrKey.trim().toLowerCase() || "guest";
  }
  const raw = userOrKey.uid || userOrKey.email || userOrKey.phone || "";
  return String(raw).trim().toLowerCase() || "guest";
}

function safeReadJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota limits
  }
}

export function loadUserLangPref(userOrKey) {
  if (typeof window === "undefined") return "";
  const ukey = normalizeUserKey(userOrKey);
  try {
    return window.localStorage.getItem(`aushadhsetu_lang_${ukey}`) || "";
  } catch {
    return "";
  }
}

export function saveUserLangPref(userOrKey, language) {
  if (typeof window === "undefined" || !language) return;
  const ukey = normalizeUserKey(userOrKey);
  try {
    window.localStorage.setItem(`aushadhsetu_lang_${ukey}`, language);
  } catch {
    // Ignore storage quota limits
  }
}

export function loadUserWorkspace(userOrKey) {
  const ukey = normalizeUserKey(userOrKey);
  return safeReadJson(`aushadhsetu_workspace_v1_${ukey}`, null);
}

export function saveUserWorkspace(userOrKey, workspace) {
  const ukey = normalizeUserKey(userOrKey);
  if (!workspace) {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(`aushadhsetu_workspace_v1_${ukey}`);
      } catch {
        // Ignore
      }
    }
    return;
  }
  safeWriteJson(`aushadhsetu_workspace_v1_${ukey}`, {
    ...workspace,
    updatedAt: new Date().toISOString(),
  });
}

export function loadUserSearches(userOrKey) {
  const ukey = normalizeUserKey(userOrKey);
  const list = safeReadJson(`aushadhsetu_searches_v1_${ukey}`, []);
  return Array.isArray(list) ? list : [];
}

export function saveUserSearches(userOrKey, list) {
  const ukey = normalizeUserKey(userOrKey);
  safeWriteJson(`aushadhsetu_searches_v1_${ukey}`, (list || []).slice(0, 15));
}

export function appendUserSearch(userOrKey, queryText, matchedBrand = "", sourceMode = "catalog") {
  const term = (queryText || "").trim();
  if (!term) return loadUserSearches(userOrKey);
  const existing = loadUserSearches(userOrKey).filter(
    (entry) => String(entry.query_text || "").toLowerCase() !== term.toLowerCase()
  );
  const updated = [
    {
      id: `srch-${Date.now()}`,
      query_text: term,
      matched_brand: matchedBrand || "",
      source_mode: sourceMode || "catalog",
      created_at: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 15);
  saveUserSearches(userOrKey, updated);
  return updated;
}

export function clearUserSearchesLocal(userOrKey) {
  saveUserSearches(userOrKey, []);
  return [];
}

export function loadUserScansLocal(userOrKey) {
  const ukey = normalizeUserKey(userOrKey);
  const list = safeReadJson(`aushadhsetu_scans_v1_${ukey}`, []);
  return Array.isArray(list) ? list : [];
}

export function appendUserScanLocal(userOrKey, scanEntry) {
  if (!scanEntry) return loadUserScansLocal(userOrKey);
  const ukey = normalizeUserKey(userOrKey);
  const existing = loadUserScansLocal(ukey);
  const title = scanEntry.prescription?.patient || scanEntry.prescription?.title || "My Prescription";
  const deduped = existing.filter((s) => s.id !== scanEntry.id);
  const next = [
    {
      id: scanEntry.id || `scan-${Date.now()}`,
      user_key: ukey,
      patient_label: title,
      source_mode: scanEntry.source_mode || "personal_scan",
      prescription: scanEntry.prescription,
      items: scanEntry.items || [],
      alerts: scanEntry.alerts || [],
      timeline: scanEntry.timeline || { morning: [], afternoon: [], night: [], sos: [] },
      summary: scanEntry.summary || {},
      created_at: new Date().toISOString(),
    },
    ...deduped,
  ].slice(0, 12);
  safeWriteJson(`aushadhsetu_scans_v1_${ukey}`, next);
  return next;
}
