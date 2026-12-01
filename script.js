(function () {
  var SUCC_KEY = "succubuns-chars";
  var PETS_IMG = "https://succubuns.com/images/data/items/i4MGnqrQEs419-image.png";
  var TODO_MAX = 10; // merge leftovers into a "To do" group at this many tiles or fewer
  var ZONES = {
    succubuns: "America/New_York",
    baobears:  "UTC",
    cupidcats: "America/Chicago",
    mothcats:  "America/Chicago"
  };
  var HOST_ZONES = {
    "succubuns.com": ZONES.succubuns,
    "baobears.com": ZONES.baobears,
    "cupidcats.online": ZONES.cupidcats,
    "mothcats.com": ZONES.mothcats
  };

  var dailiesView = document.getElementById("dailies-view");
  var settingsView = document.getElementById("settings-view");

  function read(key) {
    try { return localStorage.getItem(key) || ""; } catch (e) { return ""; }
  }
  function write(key, value) {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch (e) {}
  }
  function validUrl(v) {
    return /^https:\/\/[^\s"'<>]+$/.test(v);
  }
  function clean(v) {
    return (v || "").trim().replace(/[^A-Za-z0-9_-]/g, "");
  }
  function loadChars() {
    try {
      var list = JSON.parse(localStorage.getItem(SUCC_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveChars(list) {
    try { localStorage.setItem(SUCC_KEY, JSON.stringify(list)); } catch (e) {}
  }

  // Succubuns: a saved list of { name, id, image } entries
  var chars = loadChars();
  var rowsEl = document.getElementById("succ-rows");
  var slot = document.querySelector("[data-succ-slot]");

  function renderTiles() {
    document.querySelectorAll("li.succ-generated").forEach(function (li) { li.remove(); });
    chars.forEach(function (c) {
      var id = clean(c.id);
      if (!id) return;
      var name = (c.name || "").trim();
      var label = name ? name + "’s Pets" : "Pets";
      var li = document.createElement("li");
      li.className = "succ-generated";
      var a = document.createElement("a");
      a.href = "https://succubuns.com/character/" + encodeURIComponent(id) + "/menagerie";
      a.title = label;
      var img = document.createElement("img");
      img.loading = "lazy";
      img.src = c.image && validUrl(c.image) ? c.image : PETS_IMG;
      img.alt = "";
      a.appendChild(img);
      a.appendChild(document.createTextNode(label));
      li.appendChild(a);
      slot.parentNode.insertBefore(li, slot);
    });
    updateDone();
  }

  function makeInput(placeholder, label, value) {
    var input = document.createElement("input");
    input.placeholder = placeholder;
    input.setAttribute("aria-label", label);
    input.value = value;
    input.autocomplete = "off";
    input.spellcheck = false;
    return input;
  }

  function renderRows() {
    rowsEl.innerHTML = "";
    chars.forEach(function (c) {
      var row = document.createElement("div");
      row.className = "settings-row";
      var nameInput = makeInput("Name", "Character name", c.name || "");
      var idInput = makeInput("Character ID", "Character ID", c.id || "");
      var imageInput = makeInput("Image URL (optional)", "Character image URL", c.image || "");
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "Remove character");

      nameInput.addEventListener("input", function () {
        c.name = nameInput.value.trim().slice(0, 40);
        saveChars(chars);
        renderTiles();
      });
      idInput.addEventListener("input", function () {
        c.id = clean(idInput.value);
        idInput.value = c.id;
        saveChars(chars);
        renderTiles();
      });
      imageInput.addEventListener("input", function () {
        var v = imageInput.value.trim();
        if (v === "" || validUrl(v)) {
          imageInput.removeAttribute("aria-invalid");
          c.image = v;
          saveChars(chars);
          renderTiles();
        } else {
          imageInput.setAttribute("aria-invalid", "true");
        }
      });
      remove.addEventListener("click", function () {
        var i = chars.indexOf(c);
        if (i > -1) chars.splice(i, 1);
        saveChars(chars);
        renderRows();
        renderTiles();
      });

      row.appendChild(nameInput);
      row.appendChild(idInput);
      row.appendChild(imageInput);
      row.appendChild(remove);
      rowsEl.appendChild(row);
    });
  }

  document.getElementById("succ-add").addEventListener("click", function () {
    chars.push({ name: "", id: "" });
    saveChars(chars);
    renderRows();
    var inputs = rowsEl.lastElementChild ? rowsEl.lastElementChild.querySelectorAll("input") : [];
    if (inputs.length) inputs[0].focus();
  });

  renderRows();
  renderTiles();

  // Tiles whose links depend on saved settings. Featured Pet (CupidCats) uses a saved
  // URL; Eggs (Mothcats) builds its link from a saved username. Both hide until set.
  function updateTiles() {
    document.querySelectorAll("a[data-url-key]").forEach(function (a) {
      var url = read(a.dataset.urlKey).trim();
      var complete = !!url && validUrl(url);
      if (complete) a.href = url;
      if (a.hasAttribute("data-hide-if-incomplete")) {
        a.closest("li").hidden = !complete;
      }
    });
    document.querySelectorAll("a[data-user-key]").forEach(function (a) {
      var user = read(a.dataset.userKey).trim();
      if (user) a.href = a.dataset.userUrl.replace("{user}", encodeURIComponent(user));
      if (a.hasAttribute("data-hide-if-incomplete")) {
        a.closest("li").hidden = !user;
      }
    });
  }

  // Settings inputs: username boxes
  document.querySelectorAll("input[data-user-key]").forEach(function (input) {
    input.value = read(input.dataset.userKey);
    input.addEventListener("input", function () {
      write(input.dataset.userKey, input.value.trim().slice(0, 40));
      updateTiles();
    });
  });
  updateTiles();

  // Tile images: a saved https URL replaces the default; clearing it restores the default
  document.querySelectorAll("img[data-image-key]").forEach(function (img) {
    img.dataset.defaultSrc = img.getAttribute("src");
  });
  function updateImages() {
    document.querySelectorAll("img[data-image-key]").forEach(function (img) {
      var url = read(img.dataset.imageKey).trim();
      img.src = url && validUrl(url) ? url : img.dataset.defaultSrc;
    });
  }
  document.querySelectorAll("input[data-image-key]").forEach(function (input) {
    input.value = read(input.dataset.imageKey);
    input.addEventListener("input", function () {
      var v = input.value.trim();
      if (v === "" || validUrl(v)) {
        input.removeAttribute("aria-invalid");
        write(input.dataset.imageKey, v);
        updateImages();
      } else {
        input.setAttribute("aria-invalid", "true");
      }
    });
  });
  updateImages();

  // Weekday (0 = Sunday ... 6 = Saturday) in Central time.
  // Only correct for CupidCats tiles, since that is the zone it uses.
  function centralDay() {
    var name = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "America/Chicago" }).format(new Date());
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
  }

  // Day-of-week notes: appends "(note)" to a tile's label on matching days
  document.querySelectorAll("a[data-day-notes]").forEach(function (a) {
    var notes;
    try { notes = JSON.parse(a.dataset.dayNotes); } catch (e) { return; }
    var note = notes[centralDay()];
    var label = a.querySelector(".label");
    if (!note || !label) return;
    var text = label.textContent + " (" + note + ")";
    label.textContent = text;
    a.title = text;
  });

  // Show instructions toggle (off by default)
  var notesToggle = document.getElementById("show-notes");
  notesToggle.checked = false;
  notesToggle.addEventListener("change", function () {
    settingsView.classList.toggle("show-notes", notesToggle.checked);
  });

  // Export / import settings
  var BACKUP_KEYS = ["cupidcats-pet-url", "img-baobears-tile", "img-cupidcats-featured", "mothcats-username"];
  var backupText = document.getElementById("backup-text");
  var backupStatus = document.getElementById("backup-status");

  function buildBackup() {
    var settings = { "succubuns-chars": loadChars() };
    BACKUP_KEYS.forEach(function (k) { settings[k] = read(k).trim(); });
    return JSON.stringify({ version: 1, settings: settings }, null, 2);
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
    if (!data || data.version !== 1 || !data.settings || typeof data.settings !== "object") {
      backupStatus.textContent = "That doesn’t look like a settings backup.";
      return;
    }
    if (!confirm("Replace your current settings with this backup?")) return;
    var s = data.settings;
    var raw = Array.isArray(s["succubuns-chars"]) ? s["succubuns-chars"] : [];
    var list = raw.map(function (c) {
      c = c || {};
      var image = typeof c.image === "string" ? c.image.trim() : "";
      return {
        name: typeof c.name === "string" ? c.name.trim().slice(0, 40) : "",
        id: typeof c.id === "string" ? clean(c.id) : "",
        image: image && validUrl(image) ? image : ""
      };
    }).filter(function (c) { return c.name || c.id || c.image; });
    saveChars(list);
    BACKUP_KEYS.forEach(function (k) {
      var v = typeof s[k] === "string" ? s[k].trim() : "";
      if (k === "mothcats-username") { write(k, v.slice(0, 40)); return; }
      write(k, v && validUrl(v) ? v : "");
    });
    backupStatus.textContent = "Imported " + list.length + " character(s). Reloading…";
    setTimeout(function () { location.reload(); }, 800);
  });

  // Theme: saved value is "" (system), "light" or "dark"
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

  // Reset times: each site's reset, shown in the visitor's time zone
  var TZ_KEY = "tz-override";

  function validTz(tz) {
    try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; }
    catch (e) { return false; }
  }
  function deviceTz() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; }
    catch (e) { return "UTC"; }
  }
  function userTz() {
    var saved = read(TZ_KEY).trim();
    return saved && validTz(saved) ? saved : deviceTz();
  }
  function zoneParts(tz, date) {
    var p = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric"
    }).formatToParts(date).forEach(function (x) { p[x.type] = +x.value; });
    return p;
  }
  function offsetMs(tz, date) {
    var p = zoneParts(tz, date);
    var asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return asUtc - Math.floor(date.getTime() / 1000) * 1000;
  }
  function wallToInstant(tz, y, m, d, h, mi) {
    var guess = Date.UTC(y, m - 1, d, h, mi);
    var off = offsetMs(tz, new Date(guess - offsetMs(tz, new Date(guess))));
    return guess - off;
  }
  function nextReset(tz) {
    var now = Date.now();
    var p = zoneParts(tz, new Date(now));
    var t = wallToInstant(tz, p.year, p.month, p.day, 0, 0);
    if (t <= now) {
      var tm = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
      t = wallToInstant(tz, tm.getUTCFullYear(), tm.getUTCMonth() + 1, tm.getUTCDate(), 0, 0);
    }
    return new Date(t);
  }
  function formatTime(date, tz) {
    var out = { minute: "00" };
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hour: "numeric", minute: "2-digit"
    }).formatToParts(date).forEach(function (x) { out[x.type] = x.value; });
    var time = out.hour + (out.minute !== "00" ? ":" + out.minute : "");
    return time + (out.dayPeriod || "").toLowerCase();
  }
  function updateResets() {
    var tz = userTz();
    document.querySelectorAll("[data-reset]").forEach(function (el) {
      var zone = ZONES[el.dataset.reset];
      if (!zone) { el.hidden = true; return; }
      el.hidden = false;
      el.textContent = "Resets at " + formatTime(nextReset(zone), tz);
    });
  }

  var tzSelect = document.getElementById("tz-select");
  var zones = [];
  try { zones = Intl.supportedValuesOf("timeZone"); } catch (e) {}
  if (!zones.length) {
    zones = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
             "Europe/London", "Europe/Paris", "Asia/Tokyo", "Australia/Sydney", "UTC"];
  }
  var defOpt = document.createElement("option");
  defOpt.value = "";
  defOpt.textContent = "Device default (" + deviceTz() + ")";
  tzSelect.appendChild(defOpt);
  zones.forEach(function (z) {
    var o = document.createElement("option");
    o.value = z;
    o.textContent = z.replace(/_/g, " ");
    tzSelect.appendChild(o);
  });
  tzSelect.value = read(TZ_KEY);
  tzSelect.addEventListener("change", function () {
    write(TZ_KEY, tzSelect.value);
    updateResets();
  });
  updateResets();

  // ---- Tile states -------------------------------------------------------
  // Each tile has a "kind", set by attributes in index.html:
  //   (none)          fades when clicked
  //   data-manual     fades only when its ✓ button is pressed
  //   data-counter=N  shows a number badge; each tap adds one; fades at N
  //   data-cooldown=M (minutes) with data-max=N: fades when clicked, comes back
  //                   after M minutes, and after N clicks stays faded until reset
  // data-period="day" (default) | "week" (resets Sunday) | "month" (resets on the 1st)
  // All resets happen at midnight in the tile's site time zone.

  function todayIn(tz) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
  }
  // A label for the current reset period. It changes when the period rolls over.
  function stampFor(tz, period) {
    var t = todayIn(tz);
    if (period === "month") return t.slice(0, 7);
    if (period === "week") {
      var p = t.split("-").map(Number);
      var dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
      return new Date(Date.UTC(p[0], p[1] - 1, p[2] - dow)).toISOString().slice(0, 10);
    }
    return t;
  }
  function periodOf(a) {
    return a.dataset.period || "day";
  }
  function zoneFor(section) {
    var h = section.querySelector("h2");
    var name = h && h.firstChild ? h.firstChild.textContent : "";
    return ZONES[name.trim().toLowerCase()] || null;
  }
  function tileZone(a) {
    var host = a.hostname.replace(/^www\./, "");
    return HOST_ZONES[host] || zoneFor(a.closest("section"));
  }
  function isManual(a) {
    return a.hasAttribute("data-manual");
  }
  function kindOf(a) {
    if (a.hasAttribute("data-counter")) return "counter";
    if (a.hasAttribute("data-cooldown")) return "cooldown";
    if (isManual(a)) return "manual";
    return "simple";
  }

  // Counter and cooldown tiles keep { p: period label, n: count, t: last click time }
  function stateKey(a) {
    return (kindOf(a) === "counter" ? "cnt:" : "cd:") + a.href;
  }
  function stateOf(a, tz) {
    var cur = stampFor(tz, periodOf(a));
    var s = null;
    try { s = JSON.parse(read(stateKey(a))); } catch (e) {}
    if (!s || s.p !== cur) s = { p: cur, n: 0, t: 0 };
    return s;
  }
  function saveState(a, s) {
    write(stateKey(a), JSON.stringify(s));
  }

  function isDone(a, tz) {
    var kind = kindOf(a);
    if (kind === "counter") {
      return stateOf(a, tz).n >= (+a.dataset.counter || 1);
    }
    if (kind === "cooldown") {
      var s = stateOf(a, tz);
      if (s.n >= (+a.dataset.max || 1)) return true;
      var wait = (+a.dataset.cooldown || 60) * 60000;
      return s.n > 0 && Date.now() - s.t < wait;
    }
    return read("done:" + a.href) === stampFor(tz, periodOf(a));
  }

  // Remove old "done:" markers. Labels are compared as strings: YYYY-MM-DD for
  // daily and weekly tiles (a weekly label is the Sunday, up to 6 days back, so the
  // margin is 9 days), YYYY-MM for monthly tiles (35 days margin).
  function sweepDone() {
    try {
      var dayCutoff = new Date(Date.now() - 9 * 86400000).toISOString().slice(0, 10);
      var monthCutoff = new Date(Date.now() - 35 * 86400000).toISOString().slice(0, 7);
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf("done:") !== 0) return;
        var v = localStorage.getItem(k) || "";
        var cutoff = v.length === 7 ? monthCutoff : dayCutoff;
        if (v < cutoff) localStorage.removeItem(k);
      });
    } catch (e) {}
  }

  // Fade tiles (and update badges) to match their saved state. Tiles never move here.
  function updateDone() {
    document.querySelectorAll("#dailies-view .dailies a").forEach(function (a) {
      var tz = tileZone(a);
      if (!tz) return;
      var done = isDone(a, tz);
      a.classList.toggle("done", done);
      var b = a.parentNode.querySelector(".check");
      if (!b) return;
      if (kindOf(a) === "counter") {
        var max = +a.dataset.counter || 1;
        var n = Math.min(stateOf(a, tz).n, max);
        b.textContent = String(n);
        b.classList.toggle("full", done);
        b.setAttribute("aria-label", a.title + ": " + n + " of " + max + ". Tap to add one");
      } else {
        b.setAttribute("aria-pressed", String(done));
      }
    });
  }

  function markDone(e) {
    var a = e.target.closest(".dailies a");
    var tz = a && tileZone(a);
    if (!tz) return;
    var kind = kindOf(a);
    if (kind === "simple") {
      write("done:" + a.href, stampFor(tz, periodOf(a)));
    } else if (kind === "cooldown") {
      if (isDone(a, tz)) return; // already faded: don't count it again
      var s = stateOf(a, tz);
      s.n += 1;
      s.t = Date.now();
      saveState(a, s);
    } else {
      return;
    }
    updateDone();
  }

  function addChecks() {
    document.querySelectorAll("#dailies-view .dailies li").forEach(function (li) {
      var a = li.querySelector("a");
      if (!a || li.querySelector(".check") || !tileZone(a)) return;
      var kind = kindOf(a);
      if (kind !== "manual" && kind !== "counter") return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = kind === "counter" ? "check counter" : "check";
      if (kind === "counter") {
        b.textContent = "0";
        b.setAttribute("aria-label", a.title + ": 0 of " + (+a.dataset.counter || 1) + ". Tap to add one");
      } else {
        b.textContent = "✓";
        b.setAttribute("aria-label", "Mark " + (a.title || "tile") + " done");
      }
      li.appendChild(b);
    });
  }

  function pressBadge(b) {
    var a = b.parentNode.querySelector("a");
    var tz = tileZone(a);
    if (kindOf(a) === "counter") {
      var s = stateOf(a, tz);
      if (s.n < (+a.dataset.counter || 1)) {
        s.n += 1;
        s.t = Date.now();
        saveState(a, s);
      }
    } else {
      var key = "done:" + a.href;
      var stamp = stampFor(tz, periodOf(a));
      write(key, read(key) === stamp ? "" : stamp);
    }
    updateDone();
  }

  // ---- Sorting -----------------------------------------------------------
  // Start the day in the site groups. Once TODO_MAX or fewer tiles are left, the
  // leftovers are copied into one "To do" group at the top and hidden from their
  // site groups; faded tiles stay where they were. This only runs on load and on
  // coming back to the page, so tiles never jump around while you're looking.
  var todoSection = document.getElementById("todo-group");
  var todoList = document.getElementById("todo-list");

  function sortTiles() {
    updateDone();
    todoList.innerHTML = "";
    var originals = document.querySelectorAll("#dailies-view section:not(#todo-group) .dailies li");
    var pending = [];
    originals.forEach(function (li) {
      li.classList.remove("merged");
      var a = li.querySelector("a");
      if (li.hidden || !a || a.classList.contains("done")) return;
      pending.push(li);
    });
    if (pending.length && pending.length <= TODO_MAX) {
      pending.forEach(function (li) {
        todoList.appendChild(li.cloneNode(true));
        li.classList.add("merged");
      });
      todoSection.hidden = false;
    } else {
      todoSection.hidden = true;
    }
    document.querySelectorAll("#dailies-view section:not(#todo-group)").forEach(function (s) {
      var any = Array.prototype.some.call(s.querySelectorAll(".dailies li"), function (li) {
        return !li.hidden && !li.classList.contains("merged");
      });
      s.classList.toggle("group-empty", !any);
    });
    updateDone();
  }

  dailiesView.addEventListener("click", function (e) {
    var b = e.target.closest(".check");
    if (b) pressBadge(b);
    else markDone(e);
  });
  dailiesView.addEventListener("auxclick", markDone);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") sortTiles();
  });
  window.addEventListener("pageshow", sortTiles);
  // Cooldown tiles can come back while the page is open; fade them in place, no moving.
  setInterval(updateDone, 30000);
  sweepDone();
  addChecks();
  sortTiles();

  // Gear: switch between dailies and settings
  var gear = document.getElementById("gear");
  gear.addEventListener("click", function () {
    var showSettings = settingsView.hidden;
    settingsView.hidden = !showSettings;
    dailiesView.hidden = showSettings;
    gear.setAttribute("aria-expanded", String(showSettings));
    if (!showSettings) sortTiles();
  });
})();
