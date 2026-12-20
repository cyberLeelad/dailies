// Edit mode: the gear toggles it, tiles can be hidden or restored, and the
// Settings button opens the settings page.

import { read, write } from "./storage.js";
import { ui, markDone, pressBadge } from "./state.js";
import { sortTiles } from "./sort.js";

// Hidden tiles: a saved list of tile IDs. Hidden tiles are gone from the page
// normally and shown faded in edit mode.
export var HIDDEN_KEY = "hidden-tiles";

export function hiddenIds() {
  try {
    var v = JSON.parse(read(HIDDEN_KEY) || "[]");
    return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string"; }) : [];
  } catch (e) { return []; }
}

function applyHidden() {
  var ids = hiddenIds();
  document.querySelectorAll("#dailies-view > section .dailies li").forEach(function (li) {
    var a = li.querySelector("a");
    if (!a) return;
    var off = ids.indexOf(a.dataset.tile) > -1;
    li.classList.toggle("off", off);
    var b = li.querySelector(".hide-btn");
    if (b) {
      b.textContent = off ? "↺" : "✕";
      b.setAttribute("aria-label", (off ? "Show " : "Hide ") + a.title);
    }
  });
}

function toggleHidden(btn) {
  var a = btn.parentNode.querySelector("a");
  if (!a) return;
  var ids = hiddenIds();
  var i = ids.indexOf(a.dataset.tile);
  if (i > -1) ids.splice(i, 1);
  else ids.push(a.dataset.tile);
  write(HIDDEN_KEY, ids.length ? JSON.stringify(ids) : "");
  applyHidden();
}

// Pets and Eggs tiles don't get a button yet (they're managed in settings)
export function addEditButtons() {
  document.querySelectorAll("#dailies-view > section .dailies li").forEach(function (li) {
    if (!li.querySelector("a") || li.dataset.list || li.querySelector(".hide-btn")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "hide-btn";
    li.appendChild(b);
  });
  applyHidden();
}

export function initEdit() {
  var dailiesView = document.getElementById("dailies-view");
  var settingsView = document.getElementById("settings-view");
  var gear = document.getElementById("gear");
  var editBar = document.getElementById("edit-bar");

  dailiesView.addEventListener("click", function (e) {
    var h = e.target.closest(".hide-btn");
    if (h) {
      toggleHidden(h);
      return;
    }
    if (ui.editing) {
      // In edit mode, tapping a tile doesn't open it
      if (e.target.closest(".dailies a")) e.preventDefault();
      return;
    }
    var b = e.target.closest(".check");
    if (b) pressBadge(b);
    else markDone(e);
  });
  dailiesView.addEventListener("auxclick", function (e) {
    if (!ui.editing) markDone(e);
  });

  // Gear: normal <-> edit mode. The Settings button in the edit bar opens the
  // settings page; the gear takes you back to the normal view from either.
  function setMode(mode) {
    ui.editing = mode === "edit";
    document.body.classList.toggle("editing", ui.editing);
    dailiesView.hidden = mode === "settings";
    settingsView.hidden = mode !== "settings";
    editBar.hidden = !ui.editing;
    gear.setAttribute("aria-expanded", String(mode !== "normal"));
    sortTiles();
  }

  gear.addEventListener("click", function () {
    setMode(ui.editing || !settingsView.hidden ? "normal" : "edit");
  });
  document.getElementById("open-settings").addEventListener("click", function () {
    setMode("settings");
  });
}
