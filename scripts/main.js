// Entry point. The order below matters: tiles must exist before the character
// lists find their placeholders, and everything is in place before the first sort.

import { renderBuiltins, updateTiles, initImages, initUrlInputs } from "./tiles.js";
import { initCharacters } from "./characters.js";
import { initSettings } from "./settings.js";
import { initTimeZone } from "./time.js";
import { updateDone, migrateState, sweepDone, addChecks } from "./state.js";
import { initSort, sortTiles } from "./sort.js";
import { initEdit, addEditButtons } from "./edit.js";
import { initCustom } from "./custom.js";

renderBuiltins();
initCharacters();
initCustom();
updateTiles();
initUrlInputs();
initImages();
initSettings();
initTimeZone();
initSort();
initEdit();

window.addEventListener("pageshow", sortTiles);
// Cooldown tiles can come back while the page is open; fade them in place, no moving.
setInterval(updateDone, 30000);

migrateState();
sweepDone();
addChecks();
addEditButtons();
sortTiles();
