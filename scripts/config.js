// The built-in tiles. This is the file to edit to add, remove or reorder tiles.

// Each site's daily reset happens at midnight in its time zone.
export var ZONES = {
  succubuns: "America/New_York",
  baobears:  "UTC",
  cupidcats: "America/Chicago",
  mothcats:  "America/Chicago"
};

// Each site's tiles render in this order. A tile's ID only has to be unique
// within its site; saved done/counter state is keyed by "site:id", so don't
// rename an ID without a reason. Paths are relative to the site's base.
//   img / emoji   the tile image (an emoji replaces the image)
//   imageKey      a saved image URL (from settings) overrides img
//   urlKey        the link comes from a saved setting; the tile stays hidden until set
//   slot          a hidden placeholder where a character list inserts its tiles
//   period, check, manual, counter, cooldown, max: see js/state.js
export var SITES = [
  { id: "succubuns", base: "https://succubuns.com", tiles: [
    { id: "slots", label: "Slots", path: "/info/slots",
      img: "/images/data/items/6-image.png", period: "week" },
    { id: "roulette", label: "Roulette", path: "/info/roulette",
      img: "/images/data/items/7-image.png", period: "month" },
    { id: "church", label: "Church of Sulfur", path: "/info/idol-worship",
      img: "/images/data/items/30-image.png" },
    { id: "pillow-pile", label: "Pillow Pile", path: "/shops/donation-shop",
      img: "/images/data/items/19-image.png" },
    { id: "errands", label: "Errands", path: "/errands",
      img: "/images/data/items/193-image.png", check: true },
    { slot: "succubuns-chars" },
    { id: "cherubmas", label: "Cherubmas", path: "/shops/28",
      img: "/images/data/prompts/312-image.png" }
  ] },
  { id: "baobears", base: "https://baobears.com", tiles: [
    { id: "my-baobears", label: "My Baobears", path: "/characters",
      img: "/files/bao_news.png", imageKey: "img-baobears-tile" },
    { id: "beans", label: "Beans", path: "/dailies/1",
      img: "/images/data/dailies/1-image.png" },
    { id: "dumplings", label: "Dumplings", path: "/dailies/2",
      img: "/images/data/dailies/2-image.png" },
    { id: "baoquest", label: "BaoQuest", path: "/dailies/6",
      img: "/images/data/dailies/6-image.png" },
    { id: "konpeito", label: "Konpeito", path: "/dailies/10",
      img: "/images/data/dailies/10-image.png" },
    { id: "random-berry", label: "Random Berry", title: "Rosebeary’s Bistro (Random Berry)",
      path: "/shops/1", img: "/images/data/shops/TyvG5JXYI51-image.png" },
    { id: "random-pet", label: "Random Pet", title: "Challenge Shop (Random Pet)",
      path: "/shops/10", img: "/images/data/shops/P7fuh46PRK10-image.png" }
  ] },
  { id: "cupidcats", base: "https://www.cupidcats.online", tiles: [
    { id: "races", label: "Races", path: "/races",
      img: "/images/data/currencies/KYNxeqX5Uy7-image.png", counter: 5 },
    { id: "featured-pet", label: "Featured Pet", urlKey: "cupidcats-pet-url",
      img: "/images/data/items/uWChVqHOJi386-image.png", imageKey: "img-cupidcats-featured" },
    { id: "all-pets", label: "All Pets", path: "/pets",
      img: "/images/data/pets/103z3yFNsik6C-image.PNG" },
    { id: "expeditions", label: "Expeditions", path: "/expeditions",
      img: "/images/data/items/6H9aiuk2Td140-image.png", cooldown: 60, max: 3 },
    { id: "wheel", label: "Wheel of Fortune", path: "/dailies/11",
      img: "/images/data/dailies/11-image.png" },
    { id: "plinko", label: "Plinko", path: "/dailies/12",
      img: "/images/data/dailies/12-image.png" },
    { id: "heartbits", label: "Heartbits", path: "/dailies/1",
      img: "/images/data/dailies/1-image.png" },
    { id: "cradle-altar", label: "Cradle Altar", path: "/dailies/10",
      img: "/images/data/dailies/10-button-image.png" },
    { id: "cradle", label: "Cradle", path: "/cradle",
      img: "/images/data/dailies/10-image.png" },
    { id: "sachet", label: "Sachet", path: "/dailies/7",
      img: "/images/data/dailies/7-image.png" },
    { id: "slots", label: "Slots", path: "/shops/15",
      img: "/images/data/items/fUuEu2sriP382-image.png" },
    { id: "cheese-sugar", label: "Cheese & Sugar", path: "/shops/13",
      img: "/images/data/items/VQzFjWDhTS371-image.png", period: "week" }
  ] },
  { id: "mothcats", base: "https://mothcats.com", tiles: [
    { id: "amity-park", label: "Amity Park", path: "/amitypark", emoji: "🌳" },
    { id: "honey-tree", label: "Honey Tree", path: "/shops/donation-shop", emoji: "🐝" },
    { id: "part-time-work", label: "Part-Time Work", path: "/foraging", emoji: "🧺",
      cooldown: 60, max: 4, period: "week" },
    { slot: "mothcats-bbuns" },
    { id: "sledvent", label: "Rosey's Sledvent", title: "Rosey’s Cozy Sledvent",
      path: "/advent-calendars/6", emoji: "🎁" }
  ] }
];
