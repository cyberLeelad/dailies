// Tile states: which tiles are done, counted or cooling down, and the buttons
// that change them.
//
// Each tile has a "kind", set by data attributes (see buildTile in tiles.js):
//   (none)          fades when clicked
//   data-check      fades when clicked, and also has a ✓ button to undo it
//   data-manual     fades only when its ✓ button is pressed
//   data-counter=N  shows a number badge; each tap adds one; fades at N
//   data-cooldown=M (minutes) with data-max=N: fades when clicked, comes back
//                   after M minutes, and after N clicks stays faded until reset
// data-period="day" (default) | "week" (resets Sunday) | "month" (resets on the 1st)
// All resets happen at midnight in the tile's site time zone.

import { read, write } from "./storage.js";
import { ZONES } from "./config.js";

// Shared page mode. Edit mode shows every tile unfaded (see edit.js).
export var ui = { editing: false };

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
function tileZone(a) {
  return ZONES[a.dataset.site] || null;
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
  return (kindOf(a) === "counter" ? "cnt:" : "cd:") + a.dataset.tile;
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
  return read("done:" + a.dataset.tile) === stampFor(tz, periodOf(a));
}

// Remove old "done:" markers. Labels are compared as strings: YYYY-MM-DD for
// daily and weekly tiles (a weekly label is the Sunday, up to 6 days back, so the
// margin is 9 days), YYYY-MM for monthly tiles (35 days margin).
export function sweepDone() {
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
export function updateDone() {
  document.querySelectorAll("#dailies-view .dailies a").forEach(function (a) {
    var tz = tileZone(a);
    if (!tz) return;
    var done = isDone(a, tz);
    a.classList.toggle("done", done && !ui.editing);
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

export function markDone(e) {
  var a = e.target.closest(".dailies a");
  var tz = a && tileZone(a);
  if (!tz) return;
  var kind = kindOf(a);
  if (kind === "simple") {
    write("done:" + a.dataset.tile, stampFor(tz, periodOf(a)));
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

export function addChecks() {
  document.querySelectorAll("#dailies-view .dailies li").forEach(function (li) {
    var a = li.querySelector("a");
    if (!a || li.querySelector(".check") || !tileZone(a)) return;
    var kind = kindOf(a);
    if (kind !== "manual" && kind !== "counter" && !a.hasAttribute("data-check")) return;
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

export function pressBadge(b) {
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
    var key = "done:" + a.dataset.tile;
    var stamp = stampFor(tz, periodOf(a));
    write(key, read(key) === stamp ? "" : stamp);
  }
  updateDone();
}

// One-time: done, counter and cooldown state used to be saved under each tile's
// link. Copy it to the tile's ID instead. Safe to delete after you've loaded
// the page once on each device or browser you use.
export function migrateState() {
  if (read("state-ids")) return;
  document.querySelectorAll("#dailies-view > section .dailies a").forEach(function (a) {
    ["done:", "cnt:", "cd:"].forEach(function (p) {
      var old = read(p + a.href);
      if (old && !read(p + a.dataset.tile)) write(p + a.dataset.tile, old);
      write(p + a.href, "");
    });
  });
  write("state-ids", "1");
}
