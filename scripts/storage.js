// Small helpers for the settings saved in this browser (localStorage).

export function read(key) {
  try { return localStorage.getItem(key) || ""; } catch (e) { return ""; }
}

// An empty value removes the key.
export function write(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch (e) {}
}

export function validUrl(v) {
  return /^https:\/\/[^\s"'<>]+$/.test(v);
}

// Keep only letters, digits, "_" and "-" (used for character IDs).
export function clean(v) {
  return (v || "").trim().replace(/[^A-Za-z0-9_-]/g, "");
}
