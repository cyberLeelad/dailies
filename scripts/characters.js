// Character lists (Succubuns Pets, Mothcats Eggs) and the Bumblebun import.
import { validUrl, clean } from "./storage.js";
import { updateDone } from "./state.js";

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

function createCharList(cfg) {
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
  function find(id) {
    return chars.find(function (c) { return clean(c.id) === id; });
  }
  function commit() { save(); renderTiles(); }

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

  renderTiles();

  return {
    key: cfg.key,
    load: load,
    get: find,
    add: function (c) { chars.push(c); commit(); },
    set: function (id, fields) {
      var c = find(id);
      if (c) Object.assign(c, fields);
      commit();
    },
    remove: function (id) {
      chars = chars.filter(function (c) { return clean(c.id) !== id; });
      commit();
    },
    replace: function (raw) {
      chars = sanitizeChars(raw);
      save();
      return chars.length;
    },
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
      commit();
      return added;
    }
  };
}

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
  var user = document.getElementById("moth-username");
  var step2 = document.getElementById("moth-step2");
  var paste = document.getElementById("moth-paste");
  var status = document.getElementById("moth-import-status");

  user.addEventListener("input", function () {
    step2.hidden = !user.value.trim();
  });
  document.getElementById("moth-open-page").addEventListener("click", function () {
    var name = user.value.trim();
    if (!name) return;
    window.open("https://mothcats.com/user/" + encodeURIComponent(name) + "/sublist/bbun",
      "_blank", "noopener");
  });
  document.getElementById("moth-import").addEventListener("click", function () {
    var items = parseBumblebuns(paste.value);
    if (!items.length) {
      status.textContent = "Couldn’t find any Bumblebuns in that text. Use Select All on your Bumblebuns page, copy, and paste it here.";
      return;
    }
    var added = moth.merge(items);
    var skipped = items.length - added;
    status.textContent = "Added " + added + " new" +
      (skipped ? ", " + skipped + " already in your list" : "") + ".";
    paste.value = "";
    user.value = "";
    step2.hidden = true;
    document.getElementById("moth-import-panel").hidden = true;
  });
}

export function initCharacters() {
  var succ = createCharList({
    key: "succubuns-chars", site: "succubuns", slot: '[data-slot="succubuns-chars"]',
    host: "succubuns.com", page: "menagerie", noun: "Pets",
    defaultImage: "https://succubuns.com/images/data/items/i4MGnqrQEs419-image.png"
  });
  var moth = createCharList({
    key: "mothcats-bbuns", site: "mothcats", slot: '[data-slot="mothcats-bbuns"]',
    host: "mothcats.com", page: "drops", noun: "Eggs",
    emoji: "🥚", smooth: true,
    attrs: { "data-period": "month" }
  });
  lists.push(succ, moth);
  initBumblebunImport(moth);
}