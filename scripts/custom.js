// Edit-mode setup: custom tiles, character tiles, Featured Pet and Bumblebun import.
import { read, write, validUrl, clean } from "./storage.js";
import { lists } from "./characters.js";
import { updateTiles } from "./tiles.js";
import { ZONES } from "./config.js";

var KEY = "custom-tiles";
var PET = "cupidcats-pet-url", PET_IMG = "img-cupidcats-featured";
var PERIODS = ["day", "week", "month"];
var tiles = [], dialog, importer, current;

function changed() { dialog.dispatchEvent(new Event("close")); }
function listByKey(key) { return lists.find(function (l) { return l.key === key; }); }
function sanitize(raw) {
  return (Array.isArray(raw) ? raw : []).map(function (t) {
    t = t || {};
    return {
      id: clean(String(t.id || "")).slice(0, 30),
      site: t.site,
      label: String(t.label || "").trim().slice(0, 30),
      url: String(t.url || "").trim(),
      icon: String(t.icon || "").trim(),
      period: PERIODS.indexOf(t.period) > -1 ? t.period : "day"
    };
  }).filter(function (t) {
    return t.id && ZONES.hasOwnProperty(t.site) && t.label && validUrl(t.url);
  });
}
function save() { write(KEY, tiles.length ? JSON.stringify(tiles) : ""); }
function listFor(site) {
  return document.querySelector('#dailies-view > section[data-site="' + site + '"] .dailies');
}
function span(cls, text) {
  var s = document.createElement("span");
  s.className = cls;
  s.textContent = text;
  return s;
}

function renderCustom() {
  document.querySelectorAll("#dailies-view > section li[data-custom]").forEach(function (li) { li.remove(); });
  tiles.forEach(function (t) {
    var li = document.createElement("li");
    li.dataset.custom = t.id;
    var a = document.createElement("a");
    a.href = t.url;
    a.title = t.label;
    a.dataset.tile = "custom:" + t.id;
    a.dataset.site = t.site;
    a.dataset.period = t.period;
    if (validUrl(t.icon)) {
      var img = document.createElement("img");
      img.src = t.icon;
      img.alt = "";
      a.appendChild(img);
    } else {
      a.appendChild(span("emoji", t.icon || "🔗"));
    }
    a.appendChild(document.createTextNode(t.label));
    li.appendChild(a);
    listFor(t.site).appendChild(li);
  });
}

function extra(site, icon, label, onClick, faded) {
  var li = document.createElement("li");
  li.className = "add-tile" + (faded ? " unset" : "");
  var b = document.createElement("button");
  b.type = "button";
  b.appendChild(span("emoji", icon));
  b.appendChild(document.createTextNode(label));
  b.addEventListener("click", onClick);
  li.appendChild(b);
  listFor(site).appendChild(li);
}

export function renderExtras(editing) {
  document.querySelectorAll(".add-tile").forEach(function (li) { li.remove(); });
  if (!editing) return;
  function addChar(key, site, icon, label) {
    var list = listByKey(key);
    var none = !list.load().some(function (c) { return c.id; });
    extra(site, icon, label, function () { openEditor({ list: list }); }, none);
  }
  addChar("succubuns-chars", "succubuns", "🐾", "Add Pets");
  addChar("mothcats-bbuns", "mothcats", "🥚", "Add Eggs");
  extra("mothcats", "📋", "Import", function () {
    document.getElementById("moth-import-panel").hidden = false;
    document.getElementById("moth-import-status").textContent = "";
    importer.showModal();
  });
  if (!read(PET)) {
    extra("cupidcats", "🐾", "Featured Pet", function () { openEditor({ featured: true }); }, true);
  }
  Object.keys(ZONES).forEach(function (site) {
    extra(site, "+", "Custom", function () { openEditor({ site: site }); });
  });
}

function field(name) { return dialog.querySelector('[name="' + name + '"]'); }

// target: { site } | { custom: id } | { list } or { list, id } | { featured: true }
function openEditor(target) {
  current = target;
  var isChar = !!target.list, pet = !!target.featured, v = {}, title, text;
  if (isChar) {
    var c = (target.id && target.list.get(target.id)) || {};
    v = { label: c.name, url: c.id, icon: c.image };
    title = target.id ? "Edit character" : "Add character";
    text = ["Name", "Character ID (after /character/ in its link)", "Image URL (optional)"];
  } else if (pet) {
    v = { url: read(PET), icon: read(PET_IMG) };
    title = "Featured Pet";
    text = ["", "Pet page URL (blank to remove)", "Image URL (optional)"];
  } else {
    v = tiles.find(function (t) { return t.id === target.custom; }) || {};
    title = target.custom ? "Edit tile" : "New tile";
    text = ["Label", "URL (https://)", "Image URL or emoji (optional)"];
  }
  dialog.querySelector("h2").textContent = title;
  ["label", "url", "icon"].forEach(function (n, i) {
    dialog.querySelector(".l-" + n).textContent = text[i];
    field(n).value = v[n] || "";
  });
  field("label").parentNode.hidden = pet;
  field("period").value = v.period || "day";
  dialog.querySelector(".l-period").hidden = isChar || pet;
  dialog.querySelector(".del").hidden = !(target.id || target.custom);
  dialog.querySelector(".err").textContent = "";
  dialog.showModal();
}

export function editTile(li) {
  if (li.dataset.custom) return openEditor({ custom: li.dataset.custom });
  var a = li.querySelector("a");
  if (a.dataset.urlKey) return openEditor({ featured: true });
  var key = li.dataset.list;
  openEditor({ list: listByKey(key), id: a.dataset.tile.slice(key.length + 1) });
}

export function deleteTile(li) {
  var a = li.querySelector("a");
  if (!confirm("Delete " + a.title + "?")) return false;
  if (li.dataset.custom) {
    tiles = tiles.filter(function (t) { return t.id !== li.dataset.custom; });
    save();
    renderCustom();
  } else {
    var key = li.dataset.list;
    listByKey(key).remove(a.dataset.tile.slice(key.length + 1));
  }
  changed();
  return true;
}

function submit(e) {
  e.preventDefault();
  var label = field("label").value.trim();
  var url = field("url").value.trim();
  var icon = field("icon").value.trim();
  function fail(msg) { dialog.querySelector(".err").textContent = msg; }
  var isChar = !!current.list, pet = !!current.featured;
  if (isChar) {
    url = clean(url);
    if (!url) return fail("Enter a character ID.");
    if (url !== current.id && current.list.get(url)) return fail("That ID is already in your list.");
  } else if (!(pet && !url) && !validUrl(url)) {
    return fail("The URL must be a full https:// link.");
  }
  if (!isChar && !pet && !label) return fail("Enter a label.");
  var isLink = isChar || pet ? !!icon : /^http/i.test(icon);
  if (isLink && !validUrl(icon)) return fail("Image links must start with https://.");

  if (isChar) {
    var c = { name: label.slice(0, 40), id: url, image: icon };
    if (current.id) current.list.set(current.id, c);
    else current.list.add(c);
  } else if (pet) {
    write(PET, url);
    write(PET_IMG, icon);
    var img = document.querySelector('img[data-image-key="' + PET_IMG + '"]');
    img.src = icon || img.dataset.defaultSrc;
    updateTiles();
    if (!url) document.querySelector("a[data-url-key]").closest("li").hidden = true;
  } else {
    var t = { id: current.custom || Date.now().toString(36), site: current.site,
      label: label, url: url, icon: icon, period: field("period").value };
    var i = tiles.findIndex(function (x) { return x.id === t.id; });
    if (i > -1) { t.site = tiles[i].site; tiles[i] = t; }
    else tiles.push(t);
    tiles = sanitize(tiles);
    save();
    renderCustom();
  }
  dialog.close();
}

function makeDialog(cls, html) {
  var d = document.createElement("dialog");
  d.className = cls;
  d.innerHTML = html;
  document.body.appendChild(d);
  return d;
}

export function initCustom() {
  try { tiles = sanitize(JSON.parse(read(KEY) || "[]")); } catch (e) {}
  renderCustom();
  dialog = makeDialog("editor",
    '<form novalidate><h2></h2>' +
    '<label><span class="l-label"></span><input name="label" maxlength="40"></label>' +
    '<label><span class="l-url"></span><input name="url" autocomplete="off" autocapitalize="off"></label>' +
    '<label><span class="l-icon"></span><input name="icon" autocomplete="off" autocapitalize="off"></label>' +
    '<label class="l-period">Resets<select name="period"><option value="day">Daily</option>' +
    '<option value="week">Weekly</option><option value="month">Monthly</option></select></label>' +
    '<p class="err" role="alert"></p><div class="actions"><button type="button" class="del">Delete</button>' +
    '<button type="button" class="cancel">Cancel</button><button>Save</button></div></form>');
  dialog.querySelector("form").addEventListener("submit", submit);
  dialog.querySelector(".cancel").addEventListener("click", function () { dialog.close(); });
  dialog.querySelector(".del").addEventListener("click", function () {
    var tile = current.list ? current.list.key + ":" + current.id : "custom:" + current.custom;
    var a = document.querySelector('#dailies-view > section a[data-tile="' + tile + '"]');
    if (a && deleteTile(a.parentNode)) dialog.close();
  });

  importer = makeDialog("editor import", '<h2>Import Bumblebuns</h2>');
  importer.appendChild(document.getElementById("moth-import-panel"));
  importer.appendChild(document.getElementById("moth-import-status"));
  var close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close";
  close.addEventListener("click", function () { importer.close(); });
  importer.appendChild(close);
  importer.addEventListener("close", changed);

  lists.push({
    key: KEY,
    load: function () { return tiles; },
    replace: function (raw) {
      if (Array.isArray(raw)) { tiles = sanitize(raw); save(); }
      return 0;
    }
  });
}