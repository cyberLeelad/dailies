// The settings page: the instructions toggle, export/import, and the theme picker.

import { read, write, validUrl } from "./storage.js";
import { lists } from "./characters.js";
import { HIDDEN_KEY, hiddenIds } from "./edit.js";

// Settings stored as plain text values, saved in export/import.
var BACKUP_KEYS = ["cupidcats-pet-url", "img-baobears-tile", "img-cupidcats-featured"];

// Show instructions toggle (off by default)
function initNotesToggle() {
  var settingsView = document.getElementById("settings-view");
  var notesToggle = document.getElementById("show-notes");
  notesToggle.checked = false;
  notesToggle.addEventListener("change", function () {
    settingsView.classList.toggle("show-notes", notesToggle.checked);
  });
}

// Export / import settings
function initBackup() {
  var backupText = document.getElementById("backup-text");
  var backupStatus = document.getElementById("backup-status");

  function buildBackup() {
    var settings = {};
    lists.forEach(function (l) { settings[l.key] = l.load(); });
    BACKUP_KEYS.forEach(function (k) { settings[k] = read(k).trim(); });
    settings[HIDDEN_KEY] = hiddenIds();
    return JSON.stringify({ version: 2, settings: settings }, null, 2);
  }

  document.getElementById("export-btn").addEventListener("click", function () {
    backupText.value = buildBackup();
    backupText.select();
    var manual = "Text is ready below. Select it and copy.";
    if (navigator.clipboard) {
      navigator.clipboard.writeText(backupText.value).then(
        function () { backupStatus.textContent = "Copied. Keep this private."; },
        function () { backupStatus.textContent = manual; }
      );
    } else {
      backupStatus.textContent = manual;
    }
  });

  document.getElementById("import-btn").addEventListener("click", function () {
    var data = null;
    try { data = JSON.parse(backupText.value); } catch (e) {}
    if (!data || (data.version !== 1 && data.version !== 2) || !data.settings || typeof data.settings !== "object") {
      backupStatus.textContent = "That doesn’t look like a settings backup.";
      return;
    }
    if (!confirm("Replace your current settings with this backup?")) return;
    var s = data.settings;
    var total = 0;
    lists.forEach(function (l) { total += l.replace(s[l.key]); });
    BACKUP_KEYS.forEach(function (k) {
      var v = typeof s[k] === "string" ? s[k].trim() : "";
      write(k, v && validUrl(v) ? v : "");
    });
    if (Array.isArray(s[HIDDEN_KEY])) {
      var ids = s[HIDDEN_KEY].filter(function (x) {
        return typeof x === "string" && x.length <= 80;
      }).slice(0, 500);
      write(HIDDEN_KEY, ids.length ? JSON.stringify(ids) : "");
    }
    backupStatus.textContent = "Imported " + total + " character(s). Reloading…";
    setTimeout(function () { location.reload(); }, 800);
  });
}

// Theme: saved value is "" (system), "light" or "dark"
function initTheme() {
  var themeRadios = document.querySelectorAll('input[name="theme"]');

  function applyTheme() {
    var saved = read("theme");
    if (saved !== "light" && saved !== "dark") saved = "";
    themeRadios.forEach(function (r) { r.checked = (r.value === saved); });
    var root = document.documentElement;
    if (saved) root.setAttribute("data-theme", saved);
    else root.removeAttribute("data-theme");
  }

  themeRadios.forEach(function (r) {
    r.addEventListener("change", function () {
      if (!r.checked) return;
      var root = document.documentElement;
      root.classList.add("theme-fade");
      write("theme", r.value);
      applyTheme();
      setTimeout(function () { root.classList.remove("theme-fade"); }, 350);
    });
  });

  applyTheme();
}

export function initSettings() {
  initNotesToggle();
  initBackup();
  initTheme();
}
