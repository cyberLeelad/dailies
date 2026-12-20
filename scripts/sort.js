// Sorting: ready tiles stay in their site sections. Faded tiles are hidden there
// and repeated in the same sections inside the collapsed "Completed" area. The
// original tiles stay the source of truth; the completed copies are rebuilt each
// time. This only runs on load and on coming back to the page, so tiles never
// jump around while you're looking.

import { read, write } from "./storage.js";
import { ui, updateDone } from "./state.js";
import { updateResets } from "./time.js";

var completedGroup = document.getElementById("completed-group");
var completedSections = document.getElementById("completed-sections");
var completedCount = document.getElementById("completed-count");

// Remember whether Completed was left open
export function initSort() {
  completedGroup.open = read("completed-open") === "1";
  completedGroup.addEventListener("toggle", function () {
    write("completed-open", completedGroup.open ? "1" : "");
  });
}

export function sortTiles() {
  updateDone();
  completedSections.innerHTML = "";
  var total = 0;
  document.querySelectorAll("#dailies-view > section").forEach(function (s) {
    var ready = 0;
    var doneItems = [];
    s.querySelectorAll(".dailies li").forEach(function (li) {
      li.classList.remove("merged");
      var a = li.querySelector("a");
      if (li.hidden || !a || li.classList.contains("off")) return;
      if (a.classList.contains("done")) doneItems.push(li);
      else ready++;
    });
    if (doneItems.length) {
      var copy = document.createElement("section");
      copy.appendChild(s.querySelector("h2").cloneNode(true));
      var ul = document.createElement("ul");
      ul.className = "dailies";
      doneItems.forEach(function (li) {
        ul.appendChild(li.cloneNode(true));
        li.classList.add("merged");
      });
      copy.appendChild(ul);
      completedSections.appendChild(copy);
      total += doneItems.length;
    }
    s.classList.toggle("group-empty", !ui.editing && ready === 0);
  });
  completedCount.textContent = "(" + total + ")";
  completedGroup.hidden = total === 0;
  updateResets();
  updateDone();
}
