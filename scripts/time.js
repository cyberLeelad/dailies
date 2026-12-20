// Reset times: each site's reset, shown in the visitor's time zone.

import { read, write } from "./storage.js";
import { ZONES } from "./config.js";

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

export function updateResets() {
  var tz = userTz();
  document.querySelectorAll("[data-reset]").forEach(function (el) {
    var zone = ZONES[el.dataset.reset];
    if (!zone) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = "Resets at " + formatTime(nextReset(zone), tz);
  });
}

// The time zone picker in settings
export function initTimeZone() {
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
}
