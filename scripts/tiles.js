// Builds the built-in tiles from the table in config.js, and applies the saved
// link (Featured Pet) and image overrides to them.

import { read, write, validUrl } from "./storage.js";
import { SITES } from "./config.js";

function absUrl(base, p) {
  return /^https?:\/\//.test(p) ? p : base + p;
}

function buildTile(site, t) {
  var li = document.createElement("li");
  if (t.slot) {
    li.hidden = true;
    li.dataset.slot = t.slot;
    return li;
  }
  var a = document.createElement("a");
  a.href = t.urlKey ? "#" : absUrl(site.base, t.path);
  a.title = t.title || t.label;
  a.dataset.tile = site.id + ":" + t.id;
  a.dataset.site = site.id;
  if (t.period) a.dataset.period = t.period;
  if (t.check) a.setAttribute("data-check", "");
  if (t.manual) a.setAttribute("data-manual", "");
  if (t.counter) a.dataset.counter = t.counter;
  if (t.cooldown) {
    a.dataset.cooldown = t.cooldown;
    a.dataset.max = t.max;
  }
  if (t.urlKey) {
    a.dataset.urlKey = t.urlKey;
    a.setAttribute("data-hide-if-incomplete", "");
  }
  if (t.emoji) {
    var em = document.createElement("span");
    em.className = "emoji";
    em.setAttribute("aria-hidden", "true");
    em.textContent = t.emoji;
    a.appendChild(em);
  } else {
    var img = document.createElement("img");
    img.loading = "lazy";
    if (t.imageKey) img.dataset.imageKey = t.imageKey;
    img.src = absUrl(site.base, t.img);
    img.alt = "";
    a.appendChild(img);
  }
  a.appendChild(document.createTextNode(t.label));
  li.appendChild(a);
  return li;
}

export function renderBuiltins() {
  SITES.forEach(function (site) {
    var list = document.querySelector('#dailies-view > section[data-site="' + site.id + '"] .dailies');
    if (!list) return;
    site.tiles.forEach(function (t) { list.appendChild(buildTile(site, t)); });
  });
}

// Featured Pet (CupidCats) uses a saved URL and hides until it is set.
export function updateTiles() {
  document.querySelectorAll("a[data-url-key]").forEach(function (a) {
    var url = read(a.dataset.urlKey).trim();
    var complete = !!url && validUrl(url);
    if (complete) a.href = url;
    if (a.hasAttribute("data-hide-if-incomplete")) {
      a.closest("li").hidden = !complete;
    }
  });
}

// Tile images: a saved https URL replaces the default; clearing it restores the default
export function initImages() {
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
}

// Link boxes in settings: a saved https URL sets the tile's link
export function initUrlInputs() {
  document.querySelectorAll("input[data-url-key]").forEach(function (input) {
    input.value = read(input.dataset.urlKey);
    input.addEventListener("input", function () {
      var v = input.value.trim();
      if (v === "" || validUrl(v)) {
        input.removeAttribute("aria-invalid");
        write(input.dataset.urlKey, v);
        updateTiles();
      } else {
        input.setAttribute("aria-invalid", "true");
      }
    });
  });
}