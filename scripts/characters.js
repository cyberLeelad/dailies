// Character lists (Succubuns Pets, Mothcats Eggs): each is a saved list of
// { name, id, image } entries that makes one tile per character. Also holds the
// Mothcats "Import Bumblebuns" paste flow.

import { validUrl, clean } from "./storage.js";
import { updateDone } from "./state.js";

// Filled by initCharacters(); the settings export/import uses it.
export var lists = [];

function sanitizeChars(raw) {
  return (Array.isArray(raw) ? raw : []).map(function (c) {
    c = c || {};
    var image = typeof c.image === "string" ? c.image.trim() : "";
    return {
      name: typeof c.name === "string" ? c.name.trim().slice(0, 40) : "",
      id: typeof c.id === "string" ? clean(c.id) : "",
      image: image && validUrl(image) ? image : ""
    };
  }).filter(function (c) { return c.name || c.id || c.image; });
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

function createCharList(cfg) {
  var rowsEl = document.querySelector(cfg.rows);
  var slot = document.querySelector(cfg.slot);
  var chars = load();

  function load() {
    try {
      var list = JSON.parse(localStorage.getItem(cfg.key) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(cfg.key, JSON.stringify(chars)); } catch (e) {}
  }

  function renderTiles() {
    slot.parentNode.querySelectorAll('li[data-list="' + cfg.key + '"]').forEach(function (li) {
      li.remove();
    });
    chars.forEach(function (c) {
      var id = clean(c.id);
      if (!id) return;
      var name = (c.name || "").trim();
      var label = name ? name + "’s " + cfg.noun : cfg.noun;
      var li = document.createElement("li");
      li.dataset.list = cfg.key;
      var a = document.createElement("a");
      a.href = "https://" + cfg.host + "/character/" + encodeURIComponent(id) + "/" + cfg.page;
      a.title = label;
      a.dataset.tile = cfg.key + ":" + id;
      a.dataset.site = cfg.site;
      Object.keys(cfg.attrs || {}).forEach(function (k) { a.setAttribute(k, cfg.attrs[k]); });
      var custom = c.image && validUrl(c.image);
      if (custom || !cfg.emoji) {
        var img = document.createElement("img");
        img.loading = "lazy";
        img.src = custom ? c.image : cfg.defaultImage;
        img.alt = "";
        if (custom && cfg.smooth) img.className = "smooth";
        a.appendChild(img);
      } else {
        var em = document.createElement("span");
        em.className = "emoji";
        em.setAttribute("aria-hidden", "true");
        em.textContent = cfg.emoji;
        a.appendChild(em);
      }
      a.appendChild(document.createTextNode(label));
      li.appendChild(a);
      slot.parentNode.insertBefore(li, slot);
    });
    updateDone();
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
        save();
        renderTiles();
      });
      idInput.addEventListener("input", function () {
        c.id = clean(idInput.value);
        idInput.value = c.id;
        save();
        renderTiles();
      });
      imageInput.addEventListener("input", function () {
        var v = imageInput.value.trim();
        if (v === "" || validUrl(v)) {
          imageInput.removeAttribute("aria-invalid");
          c.image = v;
          save();
          renderTiles();
        } else {
          imageInput.setAttribute("aria-invalid", "true");
        }
      });
      remove.addEventListener("click", function () {
        var i = chars.indexOf(c);
        if (i > -1) chars.splice(i, 1);
        save();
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

  document.querySelector(cfg.add).addEventListener("click", function () {
    chars.push({ name: "", id: "" });
    save();
    renderRows();
    var inputs = rowsEl.lastElementChild ? rowsEl.lastElementChild.querySelectorAll("input") : [];
    if (inputs.length) inputs[0].focus();
  });

  renderRows();
  renderTiles();

  return {
    key: cfg.key,
    get: function (id) {
      return chars.find(function (c) { return clean(c.id) === id; });
    },
    set: function (id, fields) {
      var c = chars.find(function (x) { return clean(x.id) === id; });
      if (c) Object.assign(c, fields);
      save(); renderRows(); renderTiles();
    },
    remove: function (id) {
      chars = chars.filter(function (c) { return clean(c.id) !== id; });
      save(); renderRows(); renderTiles();
    },
    load: load,
    // Used by import: sanitize, save, and return how many were kept
    replace: function (raw) {
      chars = sanitizeChars(raw);
      save();
      return chars.length;
    },
    // Add entries whose ID isn't in the list yet; existing entries are left alone
    // (a blank name gets filled in). Returns how many were added.
    merge: function (items) {
      var have = {};
      chars.forEach(function (c) { have[clean(c.id).toUpperCase()] = c; });
      var added = 0;
      items.forEach(function (it) {
        var existing = have[it.id];
        if (existing) {
          if (!existing.name) existing.name = it.name;
          return;
        }
        var c = { name: it.name, id: it.id, image: "" };
        chars.push(c);
        have[it.id] = c;
        added++;
      });
      save();
      renderRows();
      renderTiles();
      return added;
    }
  };
}

// Import Bumblebuns: paste the text of your Mothcats Bumblebuns page. Each one
// shows up as "BBUN-782: Eve". The "Thumbnail for" line keeps the real
// capitalization (the other line can be ALL CAPS on mobile), so its name wins.
function parseBumblebuns(text) {
  var found = {};
  var order = [];
  text.split(/\r?\n/).forEach(function (line) {
    var m = /(BBUN-\d+):\s*(.+?)\s*$/i.exec(line);
    if (!m) return;
    var id = m[1].toUpperCase();
    var name = m[2].slice(0, 40);
    var thumb = /Thumbnail for/i.test(line);
    if (!found[id]) {
      found[id] = { id: id, name: name, thumb: thumb };
      order.push(id);
    } else if (thumb && !found[id].thumb) {
      found[id].name = name;
      found[id].thumb = true;
    }
  });
  return order.map(function (id) { return found[id]; });
}

function initBumblebunImport(moth) {
  var mothPanel = document.getElementById("moth-import-panel");
  var mothOpenBtn = document.getElementById("moth-import-open");
  var mothUser = document.getElementById("moth-username");
  var mothStep2 = document.getElementById("moth-step2");
  var mothPaste = document.getElementById("moth-paste");
  var mothStatus = document.getElementById("moth-import-status");

  mothOpenBtn.addEventListener("click", function () {
    mothPanel.hidden = !mothPanel.hidden;
    mothOpenBtn.setAttribute("aria-expanded", String(!mothPanel.hidden));
    if (!mothPanel.hidden) mothUser.focus();
  });

  // The username is never saved: it only builds the link, and is cleared after import.
  mothUser.addEventListener("input", function () {
    mothStep2.hidden = !mothUser.value.trim();
  });

  document.getElementById("moth-open-page").addEventListener("click", function () {
    var user = mothUser.value.trim();
    if (!user) return;
    window.open(
      "https://mothcats.com/user/" + encodeURIComponent(user) + "/sublist/bbun",
      "_blank", "noopener"
    );
  });

  document.getElementById("moth-import").addEventListener("click", function () {
    var items = parseBumblebuns(mothPaste.value);
    if (!items.length) {
      mothStatus.textContent = "Couldn’t find any Bumblebuns in that text. Use Select All on your Bumblebuns page, copy, and paste it here.";
      return;
    }
    var added = moth.merge(items);
    var skipped = items.length - added;
    mothStatus.textContent = "Added " + added + " new" +
      (skipped ? ", " + skipped + " already in your list" : "") + ".";
    mothPaste.value = "";
    mothUser.value = "";
    mothStep2.hidden = true;
    mothPanel.hidden = true;
    mothOpenBtn.setAttribute("aria-expanded", "false");
  });
}

export function initCharacters() {
  var succ = createCharList({
    key: "succubuns-chars", site: "succubuns",
    rows: "#succ-rows", slot: '[data-slot="succubuns-chars"]', add: "#succ-add",
    host: "succubuns.com", page: "menagerie", noun: "Pets",
    defaultImage: "https://succubuns.com/images/data/items/i4MGnqrQEs419-image.png"
  });
  var moth = createCharList({
    key: "mothcats-bbuns", site: "mothcats",
    rows: "#moth-rows", slot: '[data-slot="mothcats-bbuns"]', add: "#moth-add",
    host: "mothcats.com", page: "drops", noun: "Eggs",
    emoji: "🥚", smooth: true,
    attrs: { "data-period": "month" }
  });
  lists.push(succ, moth);
  initBumblebunImport(moth);
}
