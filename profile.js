// Yalsify — profile.js
// Adds one "Yalsify" button to the Smartschool top bar. Clicking it opens a
// small dropdown listing every tool separately (Rekenmachine, Notitieblok,
// Timer, Chat); each entry opens its own tool.
// A single button keeps the top bar narrow, so nothing has to scroll sideways.
"use strict";

let gpChatStartupError = "";
window.addEventListener("error", (event) => {
  if (String(event.filename || "").includes("chat.js")) {
    gpChatStartupError = event.message || "Onbekende JavaScript-fout in chat.js.";
  }
}, true);

const GP_KEY = "gg_profile";
const GP_PIN_KEY = "gg_toolbar_pinned_tools";
const GP_EXTENSION_ENABLED_KEY = "yalsify_extension_enabled";
let gpExtensionEnabled = null;
let gpFaviconObserver = null;
const gpOriginalFaviconHrefs = new WeakMap();
let gpTabTitleObserver = null;
let gpOriginalTabTitle = null;
let gpAppliedTabTitle = "";
const GP_DEFAULT_NAV_COLOR = "#B94E34";
const GP_FONT_FAMILIES = {
  arial: "Arial, Helvetica, sans-serif",
  georgia: 'Georgia, "Times New Roman", serif',
  verdana: "Verdana, Geneva, sans-serif",
  trebuchet: '"Trebuchet MS", sans-serif',
  times: '"Times New Roman", Times, serif',
  monospace: '"Courier New", monospace',
};
const GP_NAV_PREFERENCES = [
  { id: "vakken", label: "Vakken", match: ["vakken", "mijn vakken"] },
  { id: "links", label: "Links", match: ["links", "externe links"] },
  { id: "ga-naar", label: "Ga naar", match: ["ga naar"] },
  {
    id: "berichten",
    label: "Berichten",
    match: ["berichten", "messages", "mail", "e-mail", "inbox"],
  },
];
const GP_NAV_POSITIONS = ["start", ...GP_NAV_PREFERENCES.map((item) => item.id), "end"];
const GP_NAV_ICONS = {
  berichten:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  start:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const GP_NAV_ICON_CHOICES = [
  { id: "start", label: "Start", svg: GP_NAV_ICONS.start },
  { id: "berichten", label: "Berichten", svg: GP_NAV_ICONS.berichten },
  { id: "calendar", label: "Kalender", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' },
  { id: "book", label: "Boek", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22zM4 4.5v15A2.5 2.5 0 0 1 6.5 17H20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 6h8m-8 4h7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' },
  { id: "search", label: "Zoeken", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' },
  { id: "bell", label: "Meldingen", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: "user", label: "Profiel", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 21a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' },
  { id: "star", label: "Ster", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: "heart", label: "Hart", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 4.7-8.8 11-8.8 11s-8.8-6.3-8.8-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>' },
  { id: "globe", label: "Wereld", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18m0-18a14 14 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>' },
  { id: "grid", label: "Overzicht", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13" y="3" width="8" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13" y="10" width="8" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="3" y="13" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>' },
  { id: "folder", label: "Map", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M3 9h18" stroke="currentColor" stroke-width="1.7"/></svg>' },
  { id: "pencil", label: "Notitie", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L20 7.5 16.5 4zM14.8 5.7l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: "clock", label: "Tijd", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: "users", label: "Groep", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 20v-1.2A4.8 4.8 0 0 1 7.8 14h2.4a4.8 4.8 0 0 1 4.8 4.8V20M16 5.2a3.2 3.2 0 0 1 0 6.2m2 3a4.6 4.6 0 0 1 3 4.4V20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' },
  { id: "calculator", label: "Rekenen", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 6h8v3H8zm1 7h.1m3-.1h.1m3 0h.1M9 16h.1m3-.1h.1m3 0h.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' },
  { id: "chat", label: "Chat", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h16v12H9l-5 3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 9h8m-8 3.5h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' },
  { id: "clipboard", label: "Takenlijst", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 4V2.5h6V4m-7 6 1.5 1.5L12 9m2 2h2m-8 5 1.5 1.5L12 14m2 2h2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: "document", label: "Document", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.5h8l5 5V21H6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 2.5V8h5M9 12h6m-6 3.5h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' },
  { id: "bookmark", label: "Bewaren", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12V21l-6-4-6 4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>' },
  { id: "location", label: "Locatie", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.2" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>' },
  { id: "chart", label: "Resultaten", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V4m0 16h17M8 16v-4m5 4V7m5 9v-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: "school", label: "School", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 9 9.5-5 9.5 5-9.5 5zM6 11v5.5c3.5 3 8.5 3 12 0V11m3-2v7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: "lightbulb", label: "Idee", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6m-5 3h4m-2-19a7 7 0 0 0-4 12.7c.8.6 1 1.2 1 2.3h6c0-1.1.2-1.7 1-2.3A7 7 0 0 0 12 2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: "link", label: "Link", svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 13.5 4-4m-6.5 7H6a4 4 0 0 1 0-8h4m4-1h4a4 4 0 0 1 0 8h-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
];
const GP_COMPACT_NAV_ITEMS = [
  { id: "start", label: "Start" },
  { id: "berichten", label: "Berichten" },
];
const GT_NOTE_KEY = "gg_tools_note";
const GP_FLASHCARDS_KEY = "gg_flashcards";
const GP_FAVORITES_KEY = "gg_smartschool_favorites";
const GP_HOMEWORK_KEY = "gg_smartschool_homework";
const GP_GRADE_SUMMARY_KEY = "gg_yalsify_grade_summary";
const GP_MINIGAME_RECORDS_KEY = "yalsify_minigame_records";
const GP_MINIGAME_PLAYER_KEY = "yalsify_minigame_player";
const GP_MINIGAME_LEADERBOARD_KEY = "yalsify_minigame_leaderboards";
const GP_SNAKE_SETTINGS_KEY = "yalsify_snake_settings";
const GP_SNAKE_DEFAULT_SETTINGS = Object.freeze({
  snakeColor: "#62bd7d",
  foodColor: "#ef6a35",
  boardColor: "#f5f7f8",
  speed: 3,
  gridSize: 18,
});
const GP_SNAKE_SPEED_DELAYS = [200, 160, 115, 90, 65];
const GP_FLAPPY_SETTINGS_KEY = "yalsify_flappy_settings";
const GP_FLAPPY_DEFAULT_SETTINGS = Object.freeze({
  birdColor: "#ffcc33",
  pipeColor: "#62bd7d",
  boardColor: "#b9e8f5",
  speed: 3,
});
const GP_FLAPPY_SPEEDS = [1.7, 2.1, 2.5, 2.9, 3.3];
let GP_THEME_LIBRARY = [
  {
    id: "smartschool",
    name: "Smartschool",
    navigation: "#b94e34",
    background: "#f6f3eb",
    font: "system",
  },
  {
    id: "ocean",
    name: "Oceaan",
    navigation: "#176b87",
    background: "#eef5f7",
    font: "system",
  },
  {
    id: "forest",
    name: "Bos",
    navigation: "#356b49",
    background: "#eff5ee",
    font: "verdana",
  },
  {
    id: "lavender",
    name: "Lavendel",
    navigation: "#6d5a96",
    background: "#f4f1f8",
    font: "arial",
  },
  {
    id: "rose",
    name: "Roos",
    navigation: "#9c4a60",
    background: "#faf1f3",
    font: "georgia",
  },
  {
    id: "slate",
    name: "Leisteen",
    navigation: "#465466",
    background: "#f0f2f4",
    font: "system",
  },
  { id: "mint", name: "Mint", navigation: "#246b5e", background: "#edf6f1", font: "system" },
  { id: "sky", name: "Hemelsblauw", navigation: "#315f94", background: "#eef4fa", font: "arial" },
  { id: "sunset", name: "Zonsondergang", navigation: "#a84632", background: "#fff1e9", font: "georgia" },
  { id: "butter", name: "Vanille", navigation: "#735918", background: "#fbf6e8", font: "system" },
  { id: "plum", name: "Pruim", navigation: "#654969", background: "#f5f0f5", font: "georgia" },
  { id: "coral", name: "Koraal", navigation: "#a84450", background: "#fff0ef", font: "arial" },
  { id: "graphite", name: "Grafiet", navigation: "#3e4b56", background: "#eff1f2", font: "system" },
  { id: "lagoon", name: "Lagune", navigation: "#155e68", background: "#edf5f5", font: "verdana" },
  { id: "peach", name: "Perzik", navigation: "#96552f", background: "#fff3e8", font: "trebuchet" },
];
const GP_QUICK_BTN_ID = "gg-quick-btn";
const GP_QUICK_MENU_ID = "gg-quick-menu";
const GP_QUICK_MENU_STY = "gg-quick-menu-style";

const GP_ACTION = "gg-yalsify-open";
const GP_MOD_ID = "gg-yalsify-modal";
const GP_STY_ID = "gg-yalsify-style";
const GP_BTN_ID = "gg-yalsify-btn";
const GP_MENU_ID = "gg-yalsify-menu";
const GP_MENU_STY = "gg-yalsify-menu-style";
const GP_HOME_POMO_ID = "gg-yalsify-home-summary";
const GP_HOME_WIDGETS = [
  { id: "overview", label: "Dagoverzicht" },
  { id: "grades", label: "Puntenoverzicht" },
  { id: "pomodoro", label: "Pomodoro" },
  { id: "homework", label: "Huiswerk" },
  { id: "favorites", label: "Favorieten" },
  { id: "mentions", label: "Vermeldingen" },
];
let gpHomeWidgetPrefs = { hidden: [], order: GP_HOME_WIDGETS.map((widget) => widget.id) };
let gpHomePomoControls = null;
let gpHomePomoSnapshot = {
  time: "25:00",
  phase: "Focusblok · 1/4",
  running: false,
  progress: 0,
  rounds: 0,
  done: false,
};
let gpGradeSummaryLoading = false;
let gpHomeSummaryVisible = false;
let gpActiveNavigation = { compact: false, hidden: [] };
let gpDraftNavIcons = { start: "start", berichten: "berichten" };
let gpDraftCustomNavIcons = {};
const gpRenderedNavIconValues = new WeakMap();

// One dropdown entry per tool. `tab` must match a panel id (#gp-panel-<tab>).
const GP_ITEMS = [
  { tab: "profiel", label: "Aanpassen" },
  { tab: "calc", label: "Rekenmachine" },
  { tab: "note", label: "Notitieblok" },
  { tab: "flashcards", label: "Flashcards" },
  { tab: "rapport", label: "Rapport" },
  { tab: "timer", label: "Timer" },
  { tab: "games", label: "Minigames" },
  { tab: "assistant", label: "AI-chat" },
  { tab: "chat", label: "Yalsify-chat" },
];

let gpDraftPhoto = "";
let gpActivePhoto = "";
const gpTrackedPhotoElements = new Set();
let gpDraftBackground = "";
let gpDraftFavicon = "";
let gpCloseTimer = null;
let gpPinnedTabs = [];
let gpMenuPrefs = { hidden: [], order: [] };
let gpMenuTitle = "Yalsify";
let gpAssistantMessages = [];
let gpAssistantSetupCheck = null;
const GP_SHORTCUT_DEFAULTS = {
  chat: { ctrl: true, key: "k" },
  quickmenu: { alt: true, shift: true, key: "q" },
  profile: { alt: true, shift: true, key: "p" },
  calc: { alt: true, shift: true, key: "r" },
  note: { alt: true, shift: true, key: "n" },
  flashcards: { alt: true, shift: true, key: "f" },
  timer: { alt: true, shift: true, key: "t" },
  games: { alt: true, shift: true, key: "g" },
};
const GP_SHORTCUT_LABELS = {
  chat: "Chat zoeken",
  quickmenu: "Snelmenu openen",
  profile: "Aanpassen openen",
  calc: "Rekenmachine",
  note: "Notitieblok",
  flashcards: "Flashcards oefenen",
  timer: "Timer",
  games: "Minigames",
};
let gpDraftShortcuts = JSON.parse(JSON.stringify(GP_SHORTCUT_DEFAULTS));
let gpShortcutCapture = "";
let gpMentionCount = 0;
let gpQuickMenuForwardingClick = false;
let gpSmartschoolFavorites = [];

// Top bar and dropdown menu.
function gpFindTopnav() {
  if (document.body?.dataset.yalsifyWeb === "true") return null;
  return (
    document.querySelector(".topnav") ||
    document.querySelector(".smsc-top-bar,.smsc-top,#smsc-top,.smsc-header,header,[role='banner']")
  );
}

function gpNormalizeShortcuts(value) {
  const normalized = {};
  for (const [action, fallback] of Object.entries(GP_SHORTCUT_DEFAULTS)) {
    const candidate = value?.[action];
    normalized[action] =
      candidate && typeof candidate.key === "string" && candidate.key.length > 0
        ? {
            ctrl: Boolean(candidate.ctrl),
            alt: Boolean(candidate.alt),
            shift: Boolean(candidate.shift),
            meta: Boolean(candidate.meta),
            key: candidate.key.toLowerCase(),
          }
        : { ...fallback };
  }
  return normalized;
}

function gpFormatShortcut(shortcut) {
  if (!shortcut) return "Niet ingesteld";
  return [
    shortcut.ctrl && "Ctrl",
    shortcut.alt && "Alt",
    shortcut.shift && "Shift",
    shortcut.meta && "⌘",
    shortcut.key.toUpperCase(),
  ]
    .filter(Boolean)
    .join("+");
}

function gpRenderShortcutLabels() {
  document.querySelectorAll("[data-gp-shortcut-set]").forEach((button) => {
    button.textContent =
      gpShortcutCapture === button.dataset.gpShortcutSet
        ? "Druk nu op de toetsen…"
        : gpFormatShortcut(gpDraftShortcuts[button.dataset.gpShortcutSet]);
  });
  const hint = document.querySelector(`#${GP_MENU_ID} .gg-shortcut-help`);
  if (hint)
    hint.innerHTML = `Sneltoetsen: <kbd>${gpFormatShortcut(gpDraftShortcuts.chat)}</kbd> chat zoeken · <kbd>Esc</kbd> sluiten`;
}

function gpWireShortcuts() {
  document.querySelectorAll("[data-gp-shortcut-set]").forEach((button) => {
    if (button.dataset.wired) return;
    button.dataset.wired = "true";
    button.addEventListener("click", () => {
      gpShortcutCapture = button.dataset.gpShortcutSet;
      gpRenderShortcutLabels();
      button.focus();
    });
  });
  gpRenderShortcutLabels();
}

function gpHandleGlobalShortcuts(event) {
  const eventKey = event?.key;
  const rawKey = typeof eventKey === "string" ? eventKey : "";
  if (gpShortcutCapture) {
    if (rawKey === "Escape") {
      gpShortcutCapture = "";
      gpRenderShortcutLabels();
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (["Control", "Alt", "Shift", "Meta"].includes(rawKey)) return;
    if (!(event.ctrlKey || event.altKey || event.metaKey)) return;
    if (!rawKey) return;
    const next = {
      ctrl: event.ctrlKey,
      alt: event.altKey,
      shift: event.shiftKey,
      meta: event.metaKey,
      key: String.prototype.toLowerCase.call(rawKey),
    };
    const conflict = Object.entries(gpDraftShortcuts).find(
      ([action, shortcut]) =>
        action !== gpShortcutCapture &&
        shortcut.key === next.key &&
        Boolean(shortcut.ctrl) === next.ctrl &&
        Boolean(shortcut.alt) === next.alt &&
        Boolean(shortcut.shift) === next.shift &&
        Boolean(shortcut.meta) === next.meta
    );
    if (conflict) {
      gpToast(`Deze sneltoets is al ingesteld voor ${GP_SHORTCUT_LABELS[conflict[0]]}.`);
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    gpDraftShortcuts[gpShortcutCapture] = next;
    gpShortcutCapture = "";
    event.preventDefault();
    event.stopImmediatePropagation();
    gpRenderShortcutLabels();
    return;
  }
  const pressedKey = rawKey ? String.prototype.toLowerCase.call(rawKey) : "";
  if (!pressedKey) return;
  const action = Object.entries(gpDraftShortcuts).find(
    ([, shortcut]) =>
      pressedKey === shortcut.key &&
      event.ctrlKey === Boolean(shortcut.ctrl) &&
      event.altKey === Boolean(shortcut.alt) &&
      event.shiftKey === Boolean(shortcut.shift) &&
      event.metaKey === Boolean(shortcut.meta)
  )?.[0];
  if (!action) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (action === "chat") {
    const search = document.getElementById("gg-chat-message-search");
    if (search && document.getElementById("gg-gridgrades-chat")?.classList.contains("open"))
      search.focus();
    else
      gpOpenChatWhenReady({ view: "chat" }, () =>
        window.setTimeout(() => document.getElementById("gg-chat-message-search")?.focus(), 0)
      );
    return;
  }
  if (action === "quickmenu") {
    gpQuickMenuOpen({ modal: true });
    return;
  }
  gpOpen(action === "profile" ? "profiel" : action);
}
function gpEnsureMenuStyle() {
  if (document.getElementById(GP_MENU_STY)) return;
  const s = document.createElement("style");
  s.id = GP_MENU_STY;
  s.textContent = `
    .gg-yalsify-badge-anchor { position:relative; }
    .gg-yalsify-mention-dot {
      position:absolute;top:3px;right:3px;width:9px;height:9px;border:1px solid #fff;
      border-radius:50%;background:#e53935;box-shadow:0 0 0 1px rgba(0,0,0,.12);
    }

    #${GP_MENU_ID} {
      position:fixed;z-index:99990;width:min(330px,calc(100vw - 24px));margin-top:5px;padding:8px;
      box-sizing:border-box;
      background:#fff;color:#333;
      border:1px solid #d2d5d9;border-radius:6px;
      box-shadow:0 4px 12px rgba(0,0,0,.14);
      font-family:Arial,Helvetica,sans-serif;
      display:grid;grid-template-columns:1fr;gap:2px;
    }
    #${GP_MENU_ID}::before {
      content:"";position:absolute;top:-7px;left:var(--gg-menu-arrow-left,50%);
      width:12px;height:12px;background:#fff;
      border-top:1px solid #d2d5d9;border-left:1px solid #d2d5d9;
      transform:translateX(-50%) rotate(45deg);
    }
    #${GP_MENU_ID}[hidden] { display:none; }

    #${GP_MENU_ID} .gg-menu-heading { display:flex;align-items:center;justify-content:space-between;gap:8px;padding:3px 4px 9px;border-bottom:1px solid #e2e4e7;margin-bottom:3px; }
    #${GP_MENU_ID} .gg-menu-heading strong { display:block;margin:0;color:#e94e0a;font-size:15px;font-weight:600; }
    #${GP_MENU_ID} .gg-menu-heading span { display:none; }
    #${GP_MENU_ID} .gg-menu-actions { display:flex;align-items:center;gap:6px; }
    #${GP_MENU_ID} .gg-menu-discord,#${GP_MENU_ID} .gg-menu-yals { display:grid;place-items:center;flex:none;padding:0;border:1px solid #d1d5da;background:#fff;cursor:pointer; }
    #${GP_MENU_ID} .gg-menu-discord { width:32px;height:32px;border-radius:4px;color:#5865f2; }
    #${GP_MENU_ID} .gg-menu-discord svg { display:block;width:19px;height:19px; }
    #${GP_MENU_ID} .gg-menu-discord:hover,#${GP_MENU_ID} .gg-menu-discord:focus-visible { border-color:#5865f2;background:#f3f4ff;outline:none; }
    #${GP_MENU_ID} .gg-menu-yals { width:34px;height:34px;border-radius:5px; }
    #${GP_MENU_ID} .gg-menu-yals img { display:block;width:25px;height:25px;object-fit:contain;border-radius:50%; }
    #${GP_MENU_ID} .gg-menu-yals:hover,#${GP_MENU_ID} .gg-menu-yals:focus-visible { border-color:#87936f;background:#fafaf5;outline:none; }
    #${GP_MENU_ID} .gg-extension-toggle { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 8px;border-bottom:1px solid #e5e7eb;color:#343a40;font-size:12px;cursor:pointer; }
    #${GP_MENU_ID} .gg-extension-toggle input { width:16px;height:16px;margin:0;accent-color:#e94e0a; }
    #${GP_MENU_ID} .gg-extension-toggle:focus-within { outline:2px solid var(--blue);outline-offset:1px; }
    .gg-mi {
      display:flex;align-items:center;gap:9px;width:100%;min-height:38px;
      padding:6px 8px;border:1px solid transparent;border-radius:4px;
      background:#fff;color:#343a40;font:inherit;font-size:13px;
      font-weight:400;text-align:left;cursor:pointer;
    }
    .gg-mi-row { display:grid;grid-template-columns:minmax(0,1fr) 27px;align-items:center;gap:2px; }
    .gg-mi-row[hidden] { display:none; }
    #${GP_MENU_ID} .gg-owner-tools { margin:7px 0;padding:7px 0;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb; }
    #${GP_MENU_ID} .gg-owner-tools[hidden] { display:none; }
    #${GP_MENU_ID} .gg-owner-tools-heading { margin:2px 8px 4px;color:#657083;font-size:10px;font-weight:650;text-transform:uppercase; }
    .gg-mi-pin {
      display:grid;width:27px;height:27px;place-items:center;border:0;border-radius:5px;
      background:transparent;color:#777;cursor:pointer;font-size:17px;line-height:1;
    }
    .gg-mi-pin:hover,.gg-mi-pin:focus-visible { background:#fff1e8;color:#e94e0a;outline:none; }
    .gg-mi-pin[aria-pressed="true"] { color:#e94e0a; }
    .gg-mi-pin[hidden] { display:none; }
    .gg-mi:hover,.gg-mi:focus-visible { background:#fff3eb;border-color:transparent;color:#282828;outline:none; }
    #${GP_MENU_ID} .gg-shortcut-help { margin:6px 2px 0;padding-top:9px;border-top:1px solid #e5e7eb;color:#657083;font-size:12px; }
    #${GP_MENU_ID} kbd { padding:2px 5px;border:1px solid #cbd0d6;border-radius:4px;background:#f7f8fa;color:#39465a;font:inherit;font-size:11px; }
    .gg-mi-icon { width:20px;height:20px;display:flex;align-items:center;justify-content:center;flex:none; }
    .gg-mi-icon svg { width:20px;height:20px;display:block; }
    [data-gg-compact-nav] {
      display:inline-flex !important;align-items:center !important;justify-content:center !important;
      box-sizing:border-box !important;width:36px !important;min-width:36px !important;height:36px !important;
      padding:5px !important;font-size:0 !important;line-height:0 !important;
    }
    [data-gg-compact-nav] > :not(.gg-smartschool-nav-icon) { display:none !important; }
    .gg-smartschool-nav-icon { display:grid !important;width:20px !important;height:20px !important;place-items:center !important;font-size:16px !important;line-height:1 !important; }
    .gg-smartschool-nav-icon svg { display:block;width:20px;height:20px; }
    .gg-smartschool-nav-icon img { display:block;width:20px;height:20px;object-fit:contain; }
    [data-gg-nav-hidden] { display:none !important; }
    #${GP_MENU_ID} .gg-mi[hidden] { display:none; }
    @media (max-width:520px) {
      #${GP_MENU_ID} { grid-template-columns:1fr;padding:10px; }
    }
  `;
  document.head.appendChild(s);
}

function gpDefaultMenuPrefs() {
  return { hidden: [], order: GP_ITEMS.map((item) => item.tab) };
}

function gpNormalizeMenuPrefs(value) {
  const defaults = gpDefaultMenuPrefs();
  const valid = new Set(defaults.order);
  const savedOrder = Array.isArray(value?.order) ? value.order : [];
  const order = [...new Set([...savedOrder, ...defaults.order])].filter((tab) => valid.has(tab));
  // Older preferences deliberately omitted the customization panel. Put it
  // first when migrating so the restored menu entry is easy to find.
  if (!savedOrder.includes("profiel")) order.unshift(order.splice(order.indexOf("profiel"), 1)[0]);
  return {
    hidden: Array.isArray(value?.hidden) ? value.hidden.filter((tab) => valid.has(tab)) : [],
    order,
  };
}

function gpApplyMenuPrefs(value = gpMenuPrefs) {
  gpMenuPrefs = gpNormalizeMenuPrefs(value);
  const menu = document.getElementById(GP_MENU_ID);
  const list = document.getElementById("gp-tool-order");
  const parent = menu;
  if (parent) {
    gpMenuPrefs.order.forEach((tab) => {
      const row = parent.querySelector(`.gg-mi-row[data-gg-menu-item="${CSS.escape(tab)}"]`);
      if (row) {
        row.hidden = !gpExtensionEnabled || gpMenuPrefs.hidden.includes(tab);
        parent.insertBefore(row, parent.querySelector(".gg-shortcut-help"));
      }
    });
  }
  if (list) {
    gpMenuPrefs.order.forEach((tab) => {
      const row = list.querySelector(`[data-gp-menu-item="${CSS.escape(tab)}"]`);
      if (row) list.appendChild(row);
    });
    list.querySelectorAll("[data-gp-menu-toggle]").forEach((input) => {
      input.checked = !gpMenuPrefs.hidden.includes(input.dataset.gpMenuToggle);
    });
  }
  gpRenderPinnedButtons();
}

function gpReadMenuPrefsFromForm() {
  const list = document.getElementById("gp-tool-order");
  const order = list
    ? [...list.querySelectorAll("[data-gp-menu-item]")].map((row) => row.dataset.gpMenuItem)
    : gpMenuPrefs.order;
  const hidden = [...document.querySelectorAll("[data-gp-menu-toggle]:not(:checked)")].map(
    (input) => input.dataset.gpMenuToggle
  );
  return gpNormalizeMenuPrefs({ hidden, order });
}

function gpWireMenuOrder() {
  const list = document.getElementById("gp-tool-order");
  if (!list || list.dataset.wired) return;
  list.dataset.wired = "true";
  let dragging = null;
  list.addEventListener("dragstart", (event) => {
    const row = event.target.closest("[data-gp-menu-item]");
    if (!row) return;
    dragging = row;
    row.classList.add("gp-dragging");
    event.dataTransfer.effectAllowed = "move";
  });
  list.addEventListener("dragend", () => {
    dragging?.classList.remove("gp-dragging");
    dragging = null;
  });
  list.addEventListener("dragover", (event) => {
    event.preventDefault();
    const target = event.target.closest("[data-gp-menu-item]");
    if (!dragging || !target || target === dragging) return;
    const bounds = target.getBoundingClientRect();
    list.insertBefore(
      dragging,
      event.clientY < bounds.top + bounds.height / 2 ? target : target.nextSibling
    );
  });
}

function gpDefaultHomeWidgetPrefs() {
  return { hidden: [], order: GP_HOME_WIDGETS.map((widget) => widget.id) };
}

function gpNormalizeHomeWidgetPrefs(value) {
  const defaults = gpDefaultHomeWidgetPrefs();
  const valid = new Set(defaults.order);
  const savedOrder = Array.isArray(value?.order) ? value.order : [];
  return {
    hidden: Array.isArray(value?.hidden) ? [...new Set(value.hidden)].filter((id) => valid.has(id)) : [],
    order: [...new Set([...savedOrder, ...defaults.order])].filter((id) => valid.has(id)),
  };
}

function gpApplyHomeWidgetPrefs(value = gpHomeWidgetPrefs) {
  gpHomeWidgetPrefs = gpNormalizeHomeWidgetPrefs(value);
  const list = document.getElementById("gp-home-widget-order");
  if (list) {
    gpHomeWidgetPrefs.order.forEach((id) => {
      const row = list.querySelector(`[data-gp-home-widget-pref="${CSS.escape(id)}"]`);
      if (row) list.appendChild(row);
    });
    list.querySelectorAll("[data-gp-home-widget-toggle]").forEach((input) => {
      input.checked = !gpHomeWidgetPrefs.hidden.includes(input.dataset.gpHomeWidgetToggle);
    });
  }
  const host = document.getElementById(GP_HOME_POMO_ID);
  const widgetBox = host?.shadowRoot?.querySelector("#gg-home-widgets");
  if (widgetBox) {
    gpHomeWidgetPrefs.order.forEach((id) => {
      const widget = widgetBox.querySelector(`[data-home-widget="${CSS.escape(id)}"]`);
      if (widget) {
        widget.hidden = gpHomeWidgetPrefs.hidden.includes(id);
        widgetBox.appendChild(widget);
      }
    });
  }
}

function gpReadHomeWidgetPrefsFromForm() {
  const list = document.getElementById("gp-home-widget-order");
  const order = list
    ? [...list.querySelectorAll("[data-gp-home-widget-pref]")].map((row) => row.dataset.gpHomeWidgetPref)
    : gpHomeWidgetPrefs.order;
  const hidden = [...document.querySelectorAll("[data-gp-home-widget-toggle]:not(:checked)")].map(
    (input) => input.dataset.gpHomeWidgetToggle
  );
  return gpNormalizeHomeWidgetPrefs({ hidden, order });
}

function gpWireHomeWidgetOrder() {
  const list = document.getElementById("gp-home-widget-order");
  if (!list || list.dataset.wired) return;
  list.dataset.wired = "true";
  let dragging = null;
  list.addEventListener("dragstart", (event) => {
    const row = event.target.closest("[data-gp-home-widget-pref]");
    if (!row) return;
    dragging = row;
    row.classList.add("gp-dragging");
    event.dataTransfer.effectAllowed = "move";
  });
  list.addEventListener("dragend", () => {
    dragging?.classList.remove("gp-dragging");
    dragging = null;
  });
  list.addEventListener("dragover", (event) => {
    event.preventDefault();
    const target = event.target.closest("[data-gp-home-widget-pref]");
    if (!dragging || !target || target === dragging) return;
    const bounds = target.getBoundingClientRect();
    list.insertBefore(dragging, event.clientY < bounds.top + bounds.height / 2 ? target : target.nextSibling);
  });
}
function gpBuildMenu() {
  if (document.getElementById(GP_MENU_ID)) return;
  const m = document.createElement("div");
  m.id = GP_MENU_ID;
  m.setAttribute("role", "menu");
  m.setAttribute("aria-label", gpMenuTitle);
  m.hidden = true;
  const heading = document.createElement("div");
  heading.className = "gg-menu-heading";
  const headingTitle = document.createElement("strong");
  headingTitle.textContent = gpMenuTitle;
  heading.appendChild(headingTitle);
  const actions = document.createElement("div");
  actions.className = "gg-menu-actions";
  const discord = document.createElement("a");
  discord.className = "gg-menu-discord";
  discord.href = "https://discord.gg/SM4xk86cER";
  discord.target = "_blank";
  discord.rel = "noopener noreferrer";
  discord.title = "Yalsify op Discord";
  discord.setAttribute("aria-label", "Yalsify op Discord");
  discord.setAttribute("role", "menuitem");
  discord.innerHTML = '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M25.5 7.5a23 23 0 0 0-5.7-1.8l-.7 1.5a21 21 0 0 0-6.2 0l-.7-1.5a23 23 0 0 0-5.7 1.8C2.9 12.8 1.9 18 2.4 23.1a23 23 0 0 0 7 3.5l1.5-2.4-2.3-1.1.6-.5c4.4 2.1 9.2 2.1 13.5 0l.6.5-2.3 1.1 1.5 2.4a23 23 0 0 0 7-3.5c.6-5.9-1-11.1-4-15.6ZM11.7 19.8c-1.3 0-2.3-1.2-2.3-2.6s1-2.6 2.3-2.6 2.3 1.2 2.3 2.6-1 2.6-2.3 2.6Zm8.6 0c-1.3 0-2.3-1.2-2.3-2.6s1-2.6 2.3-2.6 2.3 1.2 2.3 2.6-1 2.6-2.3 2.6Z"/></svg>';
  const yals = document.createElement("a");
  yals.className = "gg-menu-yals";
  yals.href = "https://yals.netlify.app";
  yals.target = "_blank";
  yals.rel = "noopener noreferrer";
  yals.title = "Open YALS";
  yals.setAttribute("aria-label", "Open YALS");
  yals.setAttribute("role", "menuitem");
  const yalsLogo = document.createElement("img");
  yalsLogo.src = chrome.runtime.getURL("yals-logo.svg");
  yalsLogo.alt = "Yals";
  yals.appendChild(yalsLogo);
  actions.append(discord, yals);
  heading.appendChild(actions);
  m.appendChild(heading);
  const extensionToggle = document.createElement("label");
  extensionToggle.className = "gg-extension-toggle";
  const extensionToggleLabel = document.createElement("span");
  const extensionToggleInput = document.createElement("input");
  extensionToggleInput.type = "checkbox";
  extensionToggleInput.checked = gpExtensionEnabled;
  extensionToggleLabel.textContent = gpExtensionEnabled ? "Yalsify-extensie aan" : "Yalsify-extensie uit";
  extensionToggleInput.setAttribute("aria-label", "Yalsify-extensie aanzetten");
  extensionToggleInput.addEventListener("change", () => {
    extensionToggleLabel.textContent = extensionToggleInput.checked
      ? "Yalsify-extensie aan"
      : "Yalsify-extensie uit";
    chrome.storage.local.set({ [GP_EXTENSION_ENABLED_KEY]: extensionToggleInput.checked }, () => {
      if (chrome.runtime.lastError) extensionToggleInput.checked = gpExtensionEnabled;
    });
  });
  extensionToggle.append(extensionToggleLabel, extensionToggleInput);
  m.appendChild(extensionToggle);
  GP_ITEMS.forEach((it) => {
    const row = document.createElement("div");
    row.className = "gg-mi-row";
    row.dataset.ggMenuItem = it.tab;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "gg-mi";
    b.setAttribute("role", "menuitem");
    b.setAttribute("data-gg-action", `${GP_ACTION}-${it.tab}`);
    if (it.hidden || !gpExtensionEnabled) row.hidden = true;
    const icon = document.createElement("span");
    icon.className = "gg-mi-icon";
    icon.setAttribute("aria-hidden", "true");
    const iconMarkup = {
      profiel:
        '<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="10" r="6" fill="#ffad33"/><path d="M5 27c.8-6 4.8-9 11-9s10.2 3 11 9" fill="#1688e8"/><path d="m20 20 2 2 5-5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      calc: '<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="2" width="22" height="28" rx="3" fill="#4b91d1"/><rect x="9" y="6" width="14" height="6" rx="1" fill="#eaf6ff"/><path d="M10 17h2m4 0h2m4 0h1M10 22h2m4 0h2m4 0h1M10 27h2m4 0h2m4 0h1" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
      note: '<svg viewBox="0 0 32 32" fill="none"><path d="M7 3h14l6 6v20H7z" fill="#ffdc4a"/><path d="M21 3v7h6M11 15h12M11 20h12M11 25h8" stroke="#9a7410" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      flashcards:
        '<svg viewBox="0 0 32 32" fill="none"><rect x="4" y="6" width="19" height="22" rx="3" fill="#4b91d1"/><path d="M10 3h15a3 3 0 0 1 3 3v18" stroke="#245b8a" stroke-width="2"/><path d="M9 13h9M9 18h9M9 23h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
      timer:
        '<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="18" r="11" fill="#55c85a"/><path d="M16 11v7l5 3M12 3h8M16 3v4" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="m23 7 2 2" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>',
      games:
        '<svg viewBox="0 0 32 32" fill="none"><rect x="3" y="8" width="26" height="17" rx="5" fill="#7b68ee"/><path d="M9 16h6m-3-3v6m9-2h.1m3-3h.1" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
      rapport: '<svg viewBox="0 0 32 32" fill="none"><path d="M7 3h14l6 6v20H7z" fill="#ff7a3d"/><path d="M21 3v7h6" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M11 24v-4m5 4v-8m5 8v-6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
      chat: '<svg viewBox="0 0 32 32" fill="none"><path d="M5 6h22v16H15l-7 5v-5H5z" fill="#7b68ee"/><path d="M10 12h12M10 17h8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
      assistant: '<svg viewBox="0 0 32 32" fill="none"><path d="M7 5h18a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-8l-7 5v-5H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="#39724b"/><path d="M11 12h10M11 17h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
      logs: '<svg viewBox="0 0 32 32" fill="none"><rect x="5" y="4" width="22" height="24" rx="3" fill="#526579"/><path d="M11 11h10M11 16h10M11 21h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
      "owner-settings":
        '<svg viewBox="0 0 32 32" fill="none"><path d="M16 3 27 8v7c0 7-4.7 11.5-11 14-6.3-2.5-11-7-11-14V8z" fill="#d69224"/><path d="m11 16 3 3 7-7" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      "owner-mutes":
        '<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="11" r="6" fill="#526579"/><path d="M5 28c.7-6.2 4.5-9 11-9s10.3 2.8 11 9M24 6l5 5m0-5-5 5" stroke="#526579" stroke-width="2.4" stroke-linecap="round"/></svg>',
      "blocked-words":
        '<svg viewBox="0 0 32 32" fill="none"><path d="M6 7h20v18H6z" fill="#ce6b35"/><path d="M11 13h10M11 18h10M11 23h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="m23 3 6 6" stroke="#9b4027" stroke-width="2.5" stroke-linecap="round"/></svg>',
      "word-alerts":
        '<svg viewBox="0 0 32 32" fill="none"><path d="M16 3 29 27H3z" fill="#ce6b35"/><path d="M16 11v7m0 4v.2" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>',
    }[it.tab];
    icon.innerHTML = iconMarkup;
    const label = document.createElement("span");
    label.textContent = it.label;
    b.append(icon, label);
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "gg-mi-pin";
    pin.dataset.ggPin = it.tab;
    pin.setAttribute("aria-label", `Vastmaken: ${it.label}`);
    pin.setAttribute("aria-pressed", "false");
    pin.title = "Vastmaken aan de Smartschool-balk";
    pin.textContent = "☆";
    row.append(b, pin);
    m.appendChild(row);
  });
  const ownerTools = document.createElement("section");
  ownerTools.className = "gg-owner-tools";
  ownerTools.hidden = true;
  const ownerHeading = document.createElement("div");
  ownerHeading.className = "gg-owner-tools-heading";
  ownerHeading.textContent = "Ownerbeheer";
  ownerTools.appendChild(ownerHeading);
  [
    ["Thema-bibliotheek", "owner-themes", '<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/><path d="m15 17 2 2 4-5"/>'],
    ["Community-iconen", "owner-icons", '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 20c0-3 2-5 5-5s5 2 5 5m0 0c0-3 2-5 5-5s5 2 5 5"/>'],
    ["Minigamebeheer", "owner-games", '<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M7 12h4m-2-2v4m7-1h.01m3-2h.01"/>'],
  ].forEach(([label, action, iconPath]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gg-mi";
    button.dataset.ownerAction = action;
    button.setAttribute("role", "menuitem");
    button.setAttribute("data-gg-action", `${GP_ACTION}-${action}`);
    const icon = document.createElement("span");
    icon.className = "gg-mi-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPath}</svg>`;
    const text = document.createElement("span");
    text.textContent = label;
    button.append(icon, text);
    ownerTools.appendChild(button);
  });
  m.appendChild(ownerTools);
  const gpRefreshOwnerTools = () => {
    ownerTools.querySelectorAll("[data-owner-action]").forEach((item) => (item.hidden = false));
    gpGameLeaderboardRequest("status")
      .then((auth) => {
        const isOwner = Boolean(auth?.signedIn && auth.isOwner);
        ownerTools.hidden = !isOwner;
        if (isOwner || !auth?.signedIn) return;
        // Rollen met de machtiging "Ownerpaneel in games gebruiken" zien alleen Minigamebeheer.
        return gpGameLeaderboardRequest("minigame-owner-status").then((canManageGames) => {
          if (canManageGames !== true) return;
          ownerTools.querySelectorAll("[data-owner-action]").forEach((item) => {
            item.hidden = item.dataset.ownerAction !== "owner-games";
          });
          ownerTools.hidden = false;
        });
      })
      .catch(() => {
        ownerTools.hidden = true;
      });
  };
  if (gpExtensionEnabled) {
    gpRefreshOwnerTools();
    // Rol opnieuw bepalen zodra de chatsessie verandert (inloggen in het chatvenster).
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.yalsify_chat_google_session) gpRefreshOwnerTools();
    });
  }
  const shortcuts = document.createElement("div");
  shortcuts.className = "gg-shortcut-help";
  shortcuts.innerHTML =
    "Sneltoetsen: <kbd>Ctrl</kbd> + <kbd>K</kbd> chat zoeken · <kbd>Esc</kbd> sluiten";
  if (gpExtensionEnabled) m.appendChild(shortcuts);
  document.body.appendChild(m);
  chrome.storage.local.get({ [GP_FAVORITES_KEY]: [] }, (result) => {
    gpSmartschoolFavorites = Array.isArray(result[GP_FAVORITES_KEY])
      ? result[GP_FAVORITES_KEY].filter((x) => typeof x === "string")
      : [];
    if (gpExtensionEnabled) gpBuildQuickMenu();
  });
  chrome.storage.local.get({ [GP_KEY]: null }, (result) => {
    gpApplyMenuTitle(result[GP_KEY]?.menuTitle);
    gpApplyMenuPrefs(result[GP_KEY]?.menuPrefs);
  });
}

function gpNormalizeMenuTitle(value) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 40) : "Yalsify";
}

function gpApplyMenuTitle(value) {
  gpMenuTitle = gpNormalizeMenuTitle(value);
  const headingTitle = document.querySelector(`#${GP_MENU_ID} .gg-menu-heading strong`);
  if (headingTitle) headingTitle.textContent = gpMenuTitle;
  const menu = document.getElementById(GP_MENU_ID);
  if (menu) menu.setAttribute("aria-label", gpMenuTitle);
  const button = document.getElementById(GP_BTN_ID);
  if (!button) return;
  const textNode = [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
  if (textNode) textNode.textContent = gpMenuTitle;
  else button.insertBefore(document.createTextNode(gpMenuTitle), button.firstChild);
  button.title = gpMenuTitle;
  button.setAttribute(
    "aria-label",
    gpMentionCount ? `${gpMenuTitle}, ${gpMentionCount} nieuwe vermeldingen` : gpMenuTitle
  );
}

function gpEnsureQuickMenuStyle() {
  if (document.getElementById(GP_QUICK_MENU_STY)) return;
  const sty = document.createElement("style");
  sty.id = GP_QUICK_MENU_STY;
  sty.textContent = `
    #${GP_QUICK_MENU_ID} {
      position:fixed;z-index:999999;box-sizing:border-box;width:min(370px,calc(100vw - 24px));
      max-height:calc(100vh - 24px);overflow:auto;padding:6px;background:#fff;color:#333;
      border:1px solid #d2d5d9;border-radius:7px;box-shadow:0 5px 18px rgba(35,45,55,.16);
      font:14px/1.4 Arial,Helvetica,sans-serif;
    }
    #${GP_QUICK_MENU_ID}[hidden] { display:none; }
    #${GP_QUICK_MENU_ID}.gg-quick-modal {
      inset:0 !important;z-index:100001 !important;display:flex !important;align-items:center !important;justify-content:center !important;
      width:100vw !important;height:100vh !important;max-height:none !important;overflow:hidden !important;
      padding:16px !important;border:0 !important;border-radius:0 !important;background:rgba(0,0,0,.38) !important;box-shadow:none !important;
    }
    #${GP_QUICK_MENU_ID} .gg-quick-shell,#${GP_QUICK_MENU_ID} .gg-quick-results { display:contents; }
    #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-shell {
      display:flex;width:min(620px,100%);height:min(680px,calc(100vh - 40px));max-height:calc(100vh - 32px);
      min-height:min(420px,calc(100vh - 32px));flex-direction:column;overflow:hidden;
      border:1px solid #d2d5d9;border-radius:8px;background:#fff;color:#333;box-shadow:0 8px 26px rgba(35,45,55,.18);
    }
    #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-search-wrap { position:static;flex:none;margin:0;padding:16px 20px 14px;border-radius:0;border-bottom:1px solid #e5e9ef; }
    #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-search-title { margin:0 0 9px;font-size:16px;color:#333; }
    #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-search-title kbd { display:none; }
    #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-search { height:38px;border-radius:4px;font-size:14px; }
    #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-results { display:block;flex:1;min-height:0;overflow:auto;padding:10px 16px 16px; }
    #${GP_QUICK_MENU_ID} .gg-quick-close {
      display:none;width:30px;height:30px;place-items:center;border:1px solid #d2d5d9;border-radius:4px;
      background:#fff;color:#555;font:inherit;font-size:20px;line-height:1;cursor:pointer;
    }
    #${GP_QUICK_MENU_ID} .gg-quick-close:hover { background:#f3f3f3;color:#222; }
    #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-close { display:grid; }
    #${GP_QUICK_MENU_ID} .gg-quick-search-wrap { position:sticky;top:-8px;z-index:2;margin:-6px -6px 8px;padding:11px 12px 10px;background:#fff;border-bottom:1px solid #ddd;border-radius:0; }
    #${GP_QUICK_MENU_ID} .gg-quick-search-title { display:flex;align-items:center;justify-content:space-between;margin:0 2px 7px;color:#333;font-size:14px;font-weight:600; }
    #${GP_QUICK_MENU_ID} .gg-quick-search-title kbd { color:#666;font-size:10px;font-weight:400; }
    #${GP_QUICK_MENU_ID} .gg-quick-search { width:100%;height:36px;box-sizing:border-box;padding:0 10px;border:1px solid #c9cdd2;border-radius:4px;background:#fff;color:#333;font:inherit;font-size:13px;outline:none; }
    #${GP_QUICK_MENU_ID} .gg-quick-search:focus { border-color:#e94e0a; }
    #${GP_QUICK_MENU_ID} .gg-quick-no-results { margin:10px 5px;padding:10px 2px;border-radius:0;background:#fff;color:#666;font-size:12px; }
    #${GP_QUICK_MENU_ID} .gg-quick-no-results[hidden] { display:none; }
    #${GP_QUICK_MENU_ID} .gg-quick-section { margin:0 0 7px;padding-bottom:5px;border-bottom:1px solid #f0f2f5; }
    #${GP_QUICK_MENU_ID} .gg-quick-section:last-child { border-bottom:0; }
    #${GP_QUICK_MENU_ID} .gg-quick-section[hidden],#${GP_QUICK_MENU_ID} .gg-quick-item[hidden],#${GP_QUICK_MENU_ID} .gg-quick-group[hidden],#${GP_QUICK_MENU_ID} .gg-homework-list li[hidden] { display:none !important; }
    #${GP_QUICK_MENU_ID} .gg-quick-heading {
      margin:8px 9px 4px;color:#555;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;
    }
    #${GP_QUICK_MENU_ID} .gg-quick-item {
      display:flex;align-items:center;gap:10px;width:100%;min-height:36px;box-sizing:border-box;
      padding:6px 9px;border:0;border-radius:3px;background:transparent;color:inherit;
      font:inherit;text-align:left;text-decoration:none;cursor:pointer;
    }
    #${GP_QUICK_MENU_ID} .gg-quick-item:hover,
    #${GP_QUICK_MENU_ID} .gg-quick-item:focus-visible { background:#fff1e8;color:#c7450a;outline:none; }
    #${GP_QUICK_MENU_ID} .gg-quick-icon { display:grid;width:20px;height:20px;place-items:center;flex:none;color:#e94e0a; }
    #${GP_QUICK_MENU_ID} .gg-quick-icon svg { width:19px;height:19px; }
    #${GP_QUICK_MENU_ID} .gg-profile-customize-icon svg { display:block;width:1em;height:1em; }
    #${GP_QUICK_MENU_ID} .gg-quick-group { margin:0; }
    #${GP_QUICK_MENU_ID} .gg-quick-children { margin:0 0 4px 29px;padding-left:8px;border-left:1px solid #ddd; }
    #${GP_QUICK_MENU_ID} .gg-quick-children[hidden] { display:none; }
    #${GP_QUICK_MENU_ID} .gg-quick-chevron { margin-left:auto;transition:transform .15s ease; }
    #${GP_QUICK_MENU_ID} .gg-quick-favorite { margin-left:auto;border:0;background:transparent;color:#a0a8b5;font-size:19px;line-height:1;cursor:pointer;padding:3px 6px; }
    #${GP_QUICK_MENU_ID} .gg-quick-favorite.is-favorite { color:#e5a500; }
    #${GP_QUICK_MENU_ID} .gg-homework { margin:4px 5px;padding:9px;border:1px solid #d8d8d8;border-radius:4px;background:#fff; }
    #${GP_QUICK_MENU_ID} .gg-homework-title { margin:0 0 7px;color:#333;font-size:12px;font-weight:600; }
    #${GP_QUICK_MENU_ID} .gg-homework-feedback { min-height:1em;margin:6px 0 0;color:#657286;font-size:11px;line-height:1.4; }
    #${GP_QUICK_MENU_ID} .gg-homework form { display:grid;gap:6px; }
    #${GP_QUICK_MENU_ID} .gg-homework input { min-width:0;padding:7px;border:1px solid #c9cdd2;border-radius:3px;font:inherit; }
    #${GP_QUICK_MENU_ID} .gg-homework button { padding:7px;border:1px solid #c9cdd2;border-radius:3px;background:#f5f5f5;font:inherit;cursor:pointer; }
    #${GP_QUICK_MENU_ID} .gg-homework-list { margin:4px 5px;padding:0;list-style:none; }
    #${GP_QUICK_MENU_ID} .gg-homework-list li { display:flex;gap:6px;align-items:center;padding:6px 3px;border-bottom:1px solid #edf0f4;font-size:12px; }
    #${GP_QUICK_MENU_ID} .gg-homework-list time { margin-left:auto;white-space:nowrap;color:#687181; }
    #${GP_QUICK_MENU_ID} [aria-expanded="true"] .gg-quick-chevron { transform:rotate(90deg); }
    @media (max-width:480px) {
      #${GP_QUICK_MENU_ID}.gg-quick-modal { padding:8px !important; }
      #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-shell { width:100%;height:calc(100vh - 16px);max-height:none;min-height:0;border-radius:10px; }
      #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-search-wrap { padding:12px 14px; }
      #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-results { padding:8px 10px 12px; }
    }
    /* Plain, flat look */
    #${GP_QUICK_MENU_ID},
    body.gg-smpp #${GP_QUICK_MENU_ID} { border-radius:3px !important;box-shadow:0 2px 8px rgba(0,0,0,.14) !important; }
    #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-shell,
    body.gg-smpp #${GP_QUICK_MENU_ID}.gg-quick-modal .gg-quick-shell { border-radius:3px !important;box-shadow:0 6px 20px rgba(0,0,0,.2) !important; }
    #${GP_QUICK_MENU_ID} .gg-quick-icon { display:none !important; }
    #${GP_QUICK_MENU_ID} .gg-quick-search,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-quick-search,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-homework,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-homework input,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-homework button,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-quick-close { border-radius:3px !important; }
    #${GP_QUICK_MENU_ID} .gg-quick-search-title { font-size:13px !important;font-weight:600;color:#555; }
    #${GP_QUICK_MENU_ID} .gg-quick-heading,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-quick-heading { margin:12px 10px 4px !important;color:#7a8597 !important;font-size:11px !important;font-weight:600 !important;letter-spacing:.06em !important;text-transform:uppercase !important; }
    #${GP_QUICK_MENU_ID} .gg-quick-item,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-quick-item { min-height:32px !important;padding:5px 10px !important;border-radius:2px !important;border-left:3px solid transparent !important;font-size:14px; }
    #${GP_QUICK_MENU_ID} .gg-quick-item:hover,
    #${GP_QUICK_MENU_ID} .gg-quick-item:focus-visible,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-quick-item:hover,
    body.gg-smpp #${GP_QUICK_MENU_ID} .gg-quick-item:focus-visible { background:rgba(0,0,0,.05) !important;color:inherit !important;border-left-color:var(--color-accent,#e94e0a) !important; }
    #${GP_QUICK_MENU_ID} .gg-quick-children { margin-left:12px !important;border-left:1px solid #e1e4e8 !important; }
    #${GP_QUICK_MENU_ID} .gg-quick-chevron { color:#7a8597;font-size:16px; }
    #${GP_QUICK_MENU_ID} .gg-quick-native { color:var(--color-accent,#c7450a) !important;font-weight:600; }
    #${GP_QUICK_MENU_ID} .gg-quick-native[hidden] { display:none !important; }
    #${GP_QUICK_MENU_ID} .gg-quick-path { margin-left:auto;padding-left:10px;color:#8a94a4;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40%; }
    #${GP_QUICK_BTN_ID} {
      display:inline-flex;align-items:center;justify-content:center;cursor:pointer;
      border:0;background:transparent;color:#fff !important;font:inherit;
    }
    .gg-profile-featured-entry { min-height:54px !important;padding-top:7px !important;padding-bottom:7px !important;font-size:16px !important; }
    .gg-profile-featured-entry img { width:40px !important;height:40px !important; }
  `;
  document.head.appendChild(sty);
}

function gpQuickElementLabel(element) {
  const imageAlt = element.querySelector("img")?.alt || "";
  return (
    element.getAttribute("aria-label") ||
    element.getAttribute("title") ||
    element.getAttribute("data-original-title") ||
    element.getAttribute("data-bs-title") ||
    imageAlt ||
    element.innerText ||
    element.textContent ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim();
}

function gpQuickNormalizedLabel(element) {
  return gpQuickElementLabel(element)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

function gpQuickIsUnsupportedNotification(label) {
  const normalized = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
  return /\b(meldingen|notifications?|notificaties)\b/.test(normalized);
}

function gpQuickIsGroupLabel(label) {
  const normalized = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
  return /^(ga naar|vakken|mijn vakken)(\b|$)/.test(normalized);
}

function gpQuickIsCourseGroup(label) {
  const normalized = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
  return /^(?:mijn\s+)?vakken(?:\b|$)/.test(normalized);
}

function gpQuickNavContainer(topnav, element) {
  let container = element.parentElement;
  while (container && container !== topnav) {
    if (
      container.matches(
        "li,[role='none'],[role='presentation'],.dropdown,.dropdown-menu,.submenu"
      ) ||
      /(?:^|[\s_-])(?:dropdown|submenu|nav-item|menu-item)(?:$|[\s_-])/i.test(
        container.className?.toString() || ""
      )
    ) {
      return container;
    }
    container = container.parentElement;
  }
  return element;
}

function gpQuickAddRoot(roots, selector) {
  try {
    const root = document.querySelector(selector);
    if (root && !roots.includes(root)) roots.push(root);
  } catch {
    // Ignore malformed selectors supplied by Smartschool markup.
  }
}

function gpQuickCollectGroupItems(topnav, trigger) {
  const container = gpQuickNavContainer(topnav, trigger);
  const roots = [];
  const addRoot = (root) => {
    if (root && root !== document.body && !roots.includes(root)) roots.push(root);
  };
  const targetRefs = [
    trigger.getAttribute("aria-controls"),
    trigger.getAttribute("aria-owns"),
    trigger.getAttribute("data-target"),
    trigger.getAttribute("data-bs-target"),
  ]
    .filter(Boolean)
    .join(" ")
    .split(/\s+/);
  targetRefs.forEach((target) => {
    target
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .forEach((ref) => {
        if (ref.startsWith("#") || ref.startsWith("[")) gpQuickAddRoot(roots, ref);
        else
          ref
            .split(/\s+/)
            .filter(Boolean)
            .forEach((id) => addRoot(document.getElementById(id)));
      });
  });
  if (trigger.id) {
    document.querySelectorAll(`[aria-labelledby~="${CSS.escape(trigger.id)}"]`).forEach(addRoot);
  }
  if (container) {
    addRoot(container);
    const menuLike =
      "ul,ol,[role='menu'],[role='group'],.dropdown-menu,.submenu,[class*='submenu'],[class*='dropdown-menu']";
    [container, container.parentElement, container.parentElement?.parentElement]
      .filter(Boolean)
      .forEach((owner) => {
        [owner.previousElementSibling, owner.nextElementSibling].forEach((sibling) => {
          if (sibling?.matches(menuLike)) addRoot(sibling);
        });
        owner.querySelectorAll(`:scope > ${menuLike}`).forEach(addRoot);
      });
  }
  const candidates = [];
  roots.forEach((root) => {
    root.querySelectorAll("a,button,[role='menuitem'],[role='option']").forEach((item) => {
      if (item === trigger || item.contains(trigger) || item.disabled) return;
      if (item.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`)) return;
      const label = gpQuickElementLabel(item);
      if (!label || gpQuickIsUnsupportedNotification(label) || gpQuickIsGroupLabel(label)) return;
      const normalizedLabel = label
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase();
      if (
        candidates.some(
          (candidate) => candidate.element === item || candidate.normalizedLabel === normalizedLabel
        )
      )
        return;
      candidates.push({ element: item, label, normalizedLabel });
    });
  });
  return candidates;
}

function gpQuickCanClickGroupSource(source) {
  if (!(source instanceof HTMLAnchorElement)) return true;
  const href = source.getAttribute("href") || "";
  const menuLike =
    "ul,ol,[role='menu'],[role='group'],.dropdown-menu,.submenu,[class*='submenu'],[class*='dropdown-menu']";
  const navContainer = source.closest(
    "li,[role='none'],[role='presentation'],.dropdown,.nav-item,[class*='menu-item']"
  );
  const adjacentMenu = [
    navContainer?.previousElementSibling,
    navContainer?.nextElementSibling,
    navContainer?.parentElement?.previousElementSibling,
    navContainer?.parentElement?.nextElementSibling,
  ].some((element) => element?.matches(menuLike));
  const submenuBehavior =
    source.hasAttribute("aria-haspopup") ||
    source.hasAttribute("aria-controls") ||
    source.hasAttribute("aria-owns") ||
    source.hasAttribute("data-toggle") ||
    source.hasAttribute("data-bs-toggle") ||
    source.hasAttribute("data-target") ||
    source.hasAttribute("data-bs-target") ||
    source.hasAttribute("data-submenu") ||
    /(?:^|\s)(?:dropdown-toggle|has-submenu|submenu-trigger)(?:\s|$)/i.test(
      source.className?.toString() || ""
    ) ||
    Boolean(
      source.parentElement?.querySelector(
        ":scope > ul,:scope > [role='menu'],:scope > .dropdown-menu,:scope > .submenu"
      )
    ) ||
    adjacentMenu;
  return !href || href === "#" || href.toLowerCase().startsWith("javascript:") || submenuBehavior;
}

function gpQuickOpenGroupSource(source) {
  if (typeof PointerEvent === "function") {
    source.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    source.dispatchEvent(
      new PointerEvent("pointerenter", { bubbles: false, pointerType: "mouse" })
    );
  }
  source.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
  source.dispatchEvent(new MouseEvent("mouseenter", { bubbles: false }));
  source.dispatchEvent(new FocusEvent("focus", { bubbles: true }));
  if (gpQuickCanClickGroupSource(source)) {
    const href = source instanceof HTMLAnchorElement ? source.getAttribute("href") || "" : "";
    const needsNavigationGuard = Boolean(
      href && href !== "#" && !href.toLowerCase().startsWith("javascript:")
    );
    const preventNavigation = (event) => event.preventDefault();
    if (needsNavigationGuard) source.addEventListener("click", preventNavigation, true);
    source.click();
    if (needsNavigationGuard) source.removeEventListener("click", preventNavigation, true);
  }
}

function gpQuickWaitForOpenedItems(trigger, knownElements) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (items) => {
      if (settled) return;
      settled = true;
      observer.disconnect();
      window.clearTimeout(timeout);
      resolve(items);
    };
    const findNewItems = () =>
      [...document.querySelectorAll("a,button,[role='menuitem'],[role='option']")]
        .filter(
          (element) =>
            knownElements.get(element) !== true && element !== trigger && !element.disabled
        )
        .filter((element) => !element.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`))
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => ({ element, label: gpQuickElementLabel(element) }))
        .filter(
          (item) =>
            item.label &&
            !gpQuickIsUnsupportedNotification(item.label) &&
            !gpQuickIsGroupLabel(item.label)
        );
    const observer = new MutationObserver(() => {
      const items = findNewItems();
      if (items.length) finish(items);
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "aria-expanded", "aria-hidden"],
    });
    const timeout = window.setTimeout(() => finish(findNewItems()), 1400);
    window.requestAnimationFrame(() => {
      const items = findNewItems();
      if (items.length) finish(items);
    });
  });
}

const GP_KNOWN_PAGES_KEY = "yalsifyKnownPages";

// Remember every navigation link we see in Smartschool menus, so the quick menu can open any page you've seen.
function gpQuickHarvest() {
  const containers = document.querySelectorAll(
    "header,nav,aside,[role='navigation'],[role='menu'],[role='toolbar'],[class*='menu'],[class*='nav'],[class*='sidebar'],[class*='topbar']"
  );
  const found = new Map();
  containers.forEach((container) => {
    if (container.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`)) return;
    container.querySelectorAll("a[href]").forEach((link) => {
      const raw = link.getAttribute("href") || "";
      if (!raw || raw === "#" || /^(javascript|mailto|tel):/i.test(raw)) return;
      let url;
      try {
        url = new URL(link.href, location.href);
      } catch {
        return;
      }
      if (url.origin !== location.origin) return;
      const label = gpQuickElementLabel(link);
      if (!label || label.length < 2 || label.length > 60) return;
      if (gpQuickIsUnsupportedNotification(label)) return;
      if (/(?:^|[&?])(?:msgID|messageId|id|uid|userID)=\d{3,}/i.test(url.search)) return;
      const key = url.pathname + url.search;
      if (!found.has(key)) found.set(key, { href: key, label });
    });
  });
  if (!found.size) return;
  chrome.storage.local.get({ [GP_KNOWN_PAGES_KEY]: [] }, (stored) => {
    const known = new Map((Array.isArray(stored[GP_KNOWN_PAGES_KEY]) ? stored[GP_KNOWN_PAGES_KEY] : []).map((page) => [page.href, page]));
    let changed = false;
    found.forEach((page, key) => {
      if (known.get(key)?.label !== page.label) changed = true;
      known.set(key, page);
    });
    if (!changed) return;
    chrome.storage.local.set({ [GP_KNOWN_PAGES_KEY]: [...known.values()].slice(-500) });
  });
}

// Use Smartschool's own search for anything not in the list.
function gpQuickNativeSearch(query) {
  const scope = document.querySelector("header,[role='banner'],nav") || document;
  const toggle = [...scope.querySelectorAll("button,a,[role='button']")].find((element) => {
    if (element.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`)) return false;
    const label = (gpQuickElementLabel(element) + " " + (element.className?.toString() || "")).toLowerCase();
    return /zoek|search/.test(label) && element.getClientRects().length > 0;
  });
  toggle?.click();
  window.setTimeout(() => {
    const input = [...document.querySelectorAll("input[type='search'],input[type='text'],input:not([type])")].find(
      (element) =>
        !element.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`) &&
        element.getClientRects().length > 0 &&
        /zoek|search/i.test(`${element.placeholder} ${element.getAttribute("aria-label") || ""} ${element.name} ${element.id}`)
    );
    if (!input) return;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(input, query);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  }, 350);
}

function gpBuildQuickMenu() {
  gpEnsureQuickMenuStyle();
  gpQuickHarvest();
  let menu = document.getElementById(GP_QUICK_MENU_ID);
  if (!menu) {
    menu = document.createElement("div");
    menu.id = GP_QUICK_MENU_ID;
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    document.body.appendChild(menu);
  }
  const previousQuery = menu.querySelector(".gg-quick-search")?.value || "";
  const restoreSearchFocus = menu.contains(document.activeElement);
  menu.replaceChildren();
  const shell = document.createElement("div");
  shell.className = "gg-quick-shell";
  const results = document.createElement("div");
  results.className = "gg-quick-results";
  const searchWrap = document.createElement("div");
  searchWrap.className = "gg-quick-search-wrap";
  const searchTitle = document.createElement("div");
  searchTitle.className = "gg-quick-search-title";
  const searchLabel = document.createElement("span");
  searchLabel.textContent = "Snelmenu";
  const searchHint = document.createElement("kbd");
  searchHint.textContent = "Esc om te sluiten";
  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "gg-quick-close";
  closeButton.setAttribute("aria-label", "Snelmenu sluiten");
  closeButton.title = "Sluiten";
  closeButton.textContent = "×";
  closeButton.addEventListener("click", gpQuickMenuClose);
  searchTitle.append(searchLabel, searchHint, closeButton);
  const search = document.createElement("input");
  search.className = "gg-quick-search";
  search.type = "search";
  search.placeholder = "Zoek in Smartschool en Yalsify…";
  search.setAttribute("aria-label", "Zoek in het snelmenu");
  search.value = previousQuery;
  const noResults = document.createElement("div");
  noResults.className = "gg-quick-no-results";
  noResults.textContent = "Geen onderdelen gevonden. Probeer een andere zoekterm.";
  noResults.hidden = true;
  const nativeItem = document.createElement("button");
  nativeItem.type = "button";
  nativeItem.className = "gg-quick-item gg-quick-native";
  nativeItem.hidden = true;
  nativeItem.addEventListener("click", () => {
    const query = search.value.trim();
    gpQuickMenuClose();
    gpQuickNativeSearch(query);
  });
  searchWrap.append(searchTitle, search);
  results.append(nativeItem);
  results.appendChild(noResults);
  shell.append(searchWrap, results);
  menu.appendChild(shell);

  let currentSection = results;
  const addHeading = (text) => {
    const section = document.createElement("section");
    section.className = "gg-quick-section";
    section.dataset.ggQuickSection = "true";
    const heading = document.createElement("div");
    heading.className = "gg-quick-heading";
    heading.textContent = text;
    section.appendChild(heading);
    results.appendChild(section);
    currentSection = section;
  };
  const addItem = (label, element, action, parent = currentSection) => {
    const href = element instanceof HTMLAnchorElement ? element.getAttribute("href") || "" : "";
    const navigableAnchor =
      element instanceof HTMLAnchorElement &&
      href &&
      href !== "#" &&
      !href.toLowerCase().startsWith("javascript:");
    const item =
      navigableAnchor && !action ? document.createElement("a") : document.createElement("button");
    if (item instanceof HTMLButtonElement) item.type = "button";
    item.className = "gg-quick-item";
    item.dataset.ggQuickFilterText = label.toLocaleLowerCase();
    if (action) {
      item.setAttribute("data-gg-action", `${GP_ACTION}-${action}`);
    } else if (element) {
      if (navigableAnchor && item instanceof HTMLAnchorElement) {
        item.href = element.href;
        if (element.target) item.target = element.target;
        if (element.target === "_blank") item.rel = "noopener noreferrer";
      } else {
        item.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          gpQuickMenuClose();
          element.click();
        });
      }
      if (navigableAnchor)
        item.addEventListener("click", (event) => {
          event.stopPropagation();
          gpQuickMenuClose();
        });
    }
    const icon = document.createElement("span");
    icon.className = "gg-quick-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = action
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 14.7 8.3 21 9.2 16.5 13.6 17.6 20 12 17 6.4 20 7.5 13.6 3 9.2 9.3 8.3z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>';
    const text = document.createElement("span");
    text.textContent = label;
    item.append(icon, text);
    const favoriteKey = element ? gpFavoriteKey(element) : "";
    if (favoriteKey && !action) {
      const favorite = document.createElement("button");
      favorite.type = "button";
      favorite.className = `gg-quick-favorite${gpSmartschoolFavorites.includes(favoriteKey) ? " is-favorite" : ""}`;
      favorite.textContent = gpSmartschoolFavorites.includes(favoriteKey) ? "★" : "☆";
      favorite.title = gpSmartschoolFavorites.includes(favoriteKey)
        ? "Verwijder uit favorieten"
        : "Voeg toe aan favorieten";
      favorite.setAttribute("aria-label", favorite.title);
      favorite.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        gpSmartschoolFavorites = gpSmartschoolFavorites.includes(favoriteKey)
          ? gpSmartschoolFavorites.filter((key) => key !== favoriteKey)
          : [...gpSmartschoolFavorites, favoriteKey];
        chrome.storage.local.set({ [GP_FAVORITES_KEY]: gpSmartschoolFavorites }, gpBuildQuickMenu);
      });
      item.appendChild(favorite);
    }
    parent.appendChild(item);
    return item;
  };
  const addGroup = (label, source, entries) => {
    const group = document.createElement("div");
    group.className = "gg-quick-group";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "gg-quick-item";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-haspopup", "true");
    const icon = document.createElement("span");
    icon.className = "gg-quick-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
    const text = document.createElement("span");
    text.textContent = label;
    const chevron = document.createElement("span");
    chevron.className = "gg-quick-chevron";
    chevron.textContent = "›";
    toggle.append(icon, text, chevron);
    const children = document.createElement("div");
    children.className = "gg-quick-children";
    children.hidden = true;
    children.setAttribute("role", "group");
    entries.forEach((entry) => addItem(entry.label, entry.element, null, children));
    let groupItemsLoaded = entries.length > 0;
    const normalizedLabel = label
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase();
    if (
      /^(vakken|mijn vakken)(\b|$)/.test(normalizedLabel) &&
      source instanceof HTMLAnchorElement
    ) {
      const href = source.getAttribute("href") || "";
      if (href && href !== "#" && !href.toLowerCase().startsWith("javascript:")) {
        addItem("Alle vakken", source, null, children);
      }
    }
    toggle.dataset.ggQuickFilterText = label.toLocaleLowerCase();
    group.append(toggle, children);
    currentSection.appendChild(group);

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpening = children.hidden;
      if (isOpening && !groupItemsLoaded) {
        const topnav = gpFindTopnav();
        const related = topnav ? gpQuickCollectGroupItems(topnav, source) : [];
        const appendNewEntries = (items) => {
          const existing = new Set(
            [...children.querySelectorAll(".gg-quick-item")].map(
              (item) => item.dataset.ggQuickFilterText || ""
            )
          );
          const added = items.filter((entry) => {
            const key = entry.label.toLocaleLowerCase();
            if (!key || existing.has(key)) return false;
            existing.add(key);
            return true;
          });
          added.forEach((entry) => addItem(entry.label, entry.element, null, children));
          return added.length;
        };
        if (appendNewEntries(related)) {
          groupItemsLoaded = true;
          children.hidden = false;
          toggle.setAttribute("aria-expanded", "true");
          menu
            .querySelector(".gg-quick-search")
            ?.dispatchEvent(new Event("input", { bubbles: true }));
          return;
        }

        const knownElements = new Map(
          [...document.querySelectorAll("a,button,[role='menuitem'],[role='option']")].map(
            (element) => [element, element.getClientRects().length > 0]
          )
        );
        const openedItems = gpQuickWaitForOpenedItems(source, knownElements);
        gpQuickMenuForwardingClick = true;
        try {
          gpQuickOpenGroupSource(source);
        } finally {
          gpQuickMenuForwardingClick = false;
        }
        openedItems.then((items) => {
          if (appendNewEntries(items)) groupItemsLoaded = true;
          if (!children.querySelector(".gg-quick-item")) {
            if (source instanceof HTMLAnchorElement && source.href) {
              addItem(`Open ${label}`, source, null, children);
            } else {
              addItem(`Open ${label}`, source, null, children);
            }
          }
          children.hidden = false;
          toggle.setAttribute("aria-expanded", "true");
        });
        return;
      }
      children.hidden = !isOpening;
      toggle.setAttribute("aria-expanded", String(isOpening));
    });
  };

  addHeading("Favorieten");
  const favoriteEntries = [];
  const findFavoriteEntry = (key) => {
    const candidates = [...document.querySelectorAll("a,button,[role='menuitem']")].filter(
      (el) => !el.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`) && el.getClientRects().length > 0
    );
    const found = candidates.find((el) => gpFavoriteKey(el) === key);
    if (!found) return null;
    return { element: found, label: gpQuickElementLabel(found) || found.textContent.trim() };
  };
  gpSmartschoolFavorites.forEach((key) => {
    const entry = findFavoriteEntry(key);
    if (entry) favoriteEntries.push(entry);
  });
  if (favoriteEntries.length)
    favoriteEntries.forEach((entry) => addItem(entry.label, entry.element));
  else {
    const emptyFavorites = document.createElement("div");
    emptyFavorites.className = "gg-quick-heading";
    emptyFavorites.textContent = "Markeer pagina’s of vakken met ☆";
    currentSection.appendChild(emptyFavorites);
  }
  addHeading("Smartschool");
  const topnav = gpFindTopnav();
  const seenLabels = new Set();
  const groupedElements = new Set();
  const hiddenCourseElements = new Set();
  if (topnav) {
    [...topnav.querySelectorAll("a,button,[role='menuitem']")].forEach((trigger) => {
      if (!gpQuickIsCourseGroup(gpQuickElementLabel(trigger))) return;
      hiddenCourseElements.add(trigger);
      const container = gpQuickNavContainer(topnav, trigger);
      if (container)
        container
          .querySelectorAll("a,button,[role='menuitem'],[role='option']")
          .forEach((item) => hiddenCourseElements.add(item));
      gpQuickCollectGroupItems(topnav, trigger).forEach((entry) =>
        hiddenCourseElements.add(entry.element)
      );
    });
  }
  const navItems = topnav
    ? [...topnav.querySelectorAll("a,button,[role='menuitem']")]
        .filter((element) => !element.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`))
        .filter(
          (element) => !element.closest(`#${GP_BTN_ID},#${GP_QUICK_BTN_ID},[data-gg-pinned-tool]`)
        )
        .filter((element) => !hiddenCourseElements.has(element))
        .filter(
          (element) => !element.disabled && !element.hidden && element.getClientRects().length > 0
        )
        .filter((element) => !gpQuickIsUnsupportedNotification(gpQuickElementLabel(element)))
    : [];
  const groupTriggers = navItems.filter((element) =>
    gpQuickIsGroupLabel(gpQuickElementLabel(element))
  );
  groupTriggers.forEach((trigger) => {
    const label = gpQuickElementLabel(trigger);
    const entries = gpQuickCollectGroupItems(topnav, trigger);
    entries.forEach((entry) => groupedElements.add(entry.element));
    if (label && !seenLabels.has(gpQuickNormalizedLabel(trigger))) {
      seenLabels.add(gpQuickNormalizedLabel(trigger));
      addGroup(label, trigger, entries);
    }
  });
  navItems.forEach((element) => {
    if (groupedElements.has(element) || groupTriggers.includes(element)) return;
    const label = gpQuickElementLabel(element);
    const normalized = gpQuickNormalizedLabel(element);
    if (!label || seenLabels.has(normalized)) return;
    seenLabels.add(normalized);
    addItem(label, element);
  });

  // Every page remembered from Smartschool menus
  addHeading("Alle pagina’s");
  const knownSection = currentSection;
  const shownHrefs = new Set(
    [...results.querySelectorAll("a.gg-quick-item")].map((link) => {
      try {
        const url = new URL(link.href, location.href);
        return url.pathname + url.search;
      } catch {
        return "";
      }
    })
  );
  chrome.storage.local.get({ [GP_KNOWN_PAGES_KEY]: [] }, (stored) => {
    if (!knownSection.isConnected) return;
    const pages = (Array.isArray(stored[GP_KNOWN_PAGES_KEY]) ? stored[GP_KNOWN_PAGES_KEY] : [])
      .filter((page) => page?.href && page?.label && !shownHrefs.has(page.href) && !seenLabels.has(page.label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase()))
      .sort((a, b) => a.label.localeCompare(b.label, "nl"));
    pages.forEach((page) => {
      const link = document.createElement("a");
      link.className = "gg-quick-item";
      link.href = page.href;
      link.dataset.ggQuickFilterText = `${page.label} ${page.href}`.toLocaleLowerCase();
      const name = document.createElement("span");
      name.textContent = page.label;
      const path = document.createElement("span");
      path.className = "gg-quick-path";
      path.textContent = page.href.split("?")[0];
      link.append(name, path);
      link.addEventListener("click", () => gpQuickMenuClose());
      knownSection.appendChild(link);
    });
    if (!pages.length) knownSection.remove();
    search.dispatchEvent(new Event("input", { bubbles: true }));
  });

  addHeading("Yalsify");
  GP_ITEMS.filter((item) => {
    const menuItem = document.querySelector(
      `#${GP_MENU_ID} [data-gg-action="${GP_ACTION}-${item.tab}"]`
    );
    return menuItem && !menuItem.closest(".gg-mi-row")?.hidden;
  }).forEach((item) => addItem(item.label, null, item.tab));
  addHeading("Huiswerk");
  gpRenderHomework(currentSection);

  const applyFilter = () => {
    const query = search.value.trim().toLocaleLowerCase();
    menu.querySelectorAll(".gg-quick-item").forEach((item) => {
      const parentGroup = item.closest(".gg-quick-children")?.parentElement;
      const parentLabelMatches = parentGroup
        ?.querySelector(":scope > .gg-quick-item")
        ?.dataset.ggQuickFilterText.includes(query);
      item.hidden =
        Boolean(query) && !item.dataset.ggQuickFilterText.includes(query) && !parentLabelMatches;
    });
    menu.querySelectorAll(".gg-quick-group").forEach((group) => {
      const toggle = group.querySelector(":scope > .gg-quick-item");
      const matchingChild = group.querySelector(
        ".gg-quick-children > .gg-quick-item:not([hidden])"
      );
      group.hidden =
        Boolean(query) && !toggle?.dataset.ggQuickFilterText.includes(query) && !matchingChild;
    });
    menu.querySelectorAll(".gg-homework-list li").forEach((row) => {
      row.hidden = Boolean(query) && !row.textContent.toLocaleLowerCase().includes(query);
    });
    menu.querySelectorAll(".gg-quick-section").forEach((section) => {
      const heading =
        section.querySelector(":scope > .gg-quick-heading")?.textContent.toLocaleLowerCase() || "";
      const hasItem = Boolean(section.querySelector(".gg-quick-item:not([hidden])"));
      const hasHomework = Boolean(section.querySelector(".gg-homework-list li:not([hidden])"));
      section.hidden = Boolean(query) && !heading.includes(query) && !hasItem && !hasHomework;
    });
    menu.querySelectorAll(".gg-quick-group").forEach((group) => {
      const children = group.querySelector(":scope > .gg-quick-children");
      if (query && children && children.querySelector(":scope > .gg-quick-item:not([hidden])")) children.hidden = false;
    });
    nativeItem.hidden = !query;
    nativeItem.textContent = `Zoek ‘${search.value.trim()}’ in Smartschool`;
    noResults.hidden = !query || Boolean(menu.querySelector(".gg-quick-section:not([hidden])"));
  };
  const visibleItems = () =>
    [...menu.querySelectorAll(".gg-quick-item")].filter((item) => !item.hidden && !item.closest("[hidden]") && item.getClientRects().length > 0);
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = visibleItems();
    if (!items.length) return;
    event.preventDefault();
    const index = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") (items[index + 1] || items[0]).focus();
    else if (index <= 0) search.focus();
    else items[index - 1].focus();
  });
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && search.value.trim()) {
      const items = visibleItems();
      const first = items.find((item) => !item.classList.contains("gg-quick-native")) || items[0];
      if (first) {
        event.preventDefault();
        first.click();
      }
    }
  });
  search.addEventListener("input", applyFilter);
  search.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    if (search.value) {
      search.value = "";
      applyFilter();
    } else gpQuickMenuClose();
  });
  applyFilter();
  if (restoreSearchFocus) search.focus();
}

function gpFavoriteKey(element) {
  if (!element) return "";
  const href = element instanceof HTMLAnchorElement ? element.href : "";
  const label = gpQuickElementLabel(element);
  if (!href || !label || !/^https?:$/.test(new URL(href, location.href).protocol)) return "";
  try {
    const u = new URL(href, location.href);
    return `${u.origin}${u.pathname}${u.search}::${label}`;
  } catch {
    return "";
  }
}

function gpRenderHomework(section) {
  chrome.storage.local.get({ [GP_HOMEWORK_KEY]: [] }, (result) => {
    if (!section.isConnected) return;
    section.querySelector(".gg-homework")?.remove();
    section.querySelector(".gg-homework-list")?.remove();
    const tasks = gpNormalizeHomework(result[GP_HOMEWORK_KEY]);
    const box = document.createElement("div");
    box.className = "gg-homework";
    const heading = document.createElement("p");
    heading.className = "gg-homework-title";
    heading.textContent = "Eigen taken";
    const form = document.createElement("form");
    const title = document.createElement("input");
    title.placeholder = "Taak of huiswerk";
    title.required = true;
    title.maxLength = 120;
    const deadline = document.createElement("input");
    deadline.type = "date";
    deadline.setAttribute("aria-label", "Deadline (optioneel)");
    deadline.title = "Deadline (optioneel)";
    const save = document.createElement("button");
    save.type = "submit";
    save.textContent = "Taak toevoegen";
    const scan = document.createElement("button");
    scan.type = "button";
    scan.textContent = "Taken uit Planner verzamelen";
    const feedback = document.createElement("p");
    feedback.className = "gg-homework-feedback";
    feedback.setAttribute("aria-live", "polite");
    scan.addEventListener("click", () => {
      const found = gpScanHomeworkPage();
      if (!found.length) {
        feedback.textContent =
          "Geen Planner-opdrachten gevonden. Open Planner, kies lijstweergave en probeer opnieuw.";
        return;
      }
      const known = new Set(tasks.map(gpHomeworkIdentity));
      const added = found.filter((task) => !known.has(gpHomeworkIdentity(task)));
      if (!added.length) {
        feedback.textContent = `${found.length} gevonden; deze taken stonden al in je lijst.`;
        return;
      }
      const merged = gpNormalizeHomework([...tasks, ...added]);
      chrome.storage.local.set({ [GP_HOMEWORK_KEY]: merged }, () => {
        if (chrome.runtime.lastError) {
          feedback.textContent = "Opslaan is niet gelukt. Probeer opnieuw.";
          return;
        }
        feedback.textContent = `${added.length} nieuwe taak/taken toegevoegd${found.length > added.length ? `; ${found.length - added.length} dubbel overgeslagen` : ""}.`;
        gpToast(`${added.length} Planner-taak/taken toegevoegd.`);
        gpBuildQuickMenu();
      });
    });
    form.append(title, deadline, save, scan);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const next = gpNormalizeHomework([
        ...tasks,
        { title: title.value.trim(), deadline: deadline.value },
      ]);
      chrome.storage.local.set({ [GP_HOMEWORK_KEY]: next }, () => {
        if (chrome.runtime.lastError) {
          feedback.textContent = "Taak opslaan is niet gelukt.";
          return;
        }
        gpBuildQuickMenu();
      });
    });
    box.append(heading, form, feedback);
    section.appendChild(box);
    if (tasks.length) {
      const list = document.createElement("ul");
      list.className = "gg-homework-list";
      tasks.forEach((task, index) => {
        const li = document.createElement("li");
        const label = document.createElement("span");
        label.textContent = task.title;
        const time = document.createElement("time");
        if (task.deadline) {
          time.dateTime = task.deadline;
          time.textContent = new Date(`${task.deadline}T00:00:00`).toLocaleDateString("nl-BE");
        } else time.textContent = "Geen deadline";
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "×";
        remove.title = "Taak verwijderen";
        remove.addEventListener("click", () => {
          tasks.splice(index, 1);
          chrome.storage.local.set({ [GP_HOMEWORK_KEY]: tasks }, gpBuildQuickMenu);
        });
        li.append(label, time, remove);
        list.appendChild(li);
      });
      section.appendChild(list);
    }
    document
      .querySelector(`#${GP_QUICK_MENU_ID} .gg-quick-search`)
      ?.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function gpNormalizeHomework(value) {
  if (!Array.isArray(value)) return [];
  const unique = new Map();
  for (const task of value) {
    if (!task || typeof task.title !== "string") continue;
    const deadline =
      typeof task.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(task.deadline)
        ? task.deadline
        : "";
    const normalized = { title: task.title.replace(/\s+/g, " ").trim().slice(0, 120), deadline };
    if (!normalized.title) continue;
    unique.set(gpHomeworkIdentity(normalized), normalized);
  }
  return [...unique.values()].sort(
    (a, b) =>
      (a.deadline || "9999-12-31").localeCompare(b.deadline || "9999-12-31") ||
      a.title.localeCompare(b.title, "nl")
  );
}

function gpHomeworkIdentity(task) {
  const title = String(task?.title || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  return `${title}::${task?.deadline || ""}`;
}

function gpParseHomeworkDate(raw) {
  const value = String(raw || "")
    .trim()
    .toLocaleLowerCase();
  if (!value) return "";
  if (/^\d{10,13}$/.test(value)) {
    const stamp = Number(value);
    const date = new Date(value.length === 10 ? stamp * 1000 : stamp);
    if (Number.isFinite(date.getTime())) return gpLocalDateString(date);
  }
  const iso = value.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  const numeric = value.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\b/);
  const monthNames = {
    jan: 1,
    januari: 1,
    feb: 2,
    februari: 2,
    mrt: 3,
    maart: 3,
    apr: 4,
    april: 4,
    mei: 5,
    jun: 6,
    juni: 6,
    jul: 7,
    juli: 7,
    aug: 8,
    augustus: 8,
    sep: 9,
    september: 9,
    okt: 10,
    oktober: 10,
    nov: 11,
    november: 11,
    dec: 12,
    december: 12,
  };
  const named = value.match(
    /\b(\d{1,2})\s+(jan(?:uari)?|feb(?:ruari)?|m(?:rt|aart)|apr(?:il)?|mei|jun(?:i)?|jul(?:i)?|aug(?:ustus)?|sep(?:tember)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?)[.]?\s*(20\d{2})?\b/
  );
  let year, month, day;
  if (iso) [, year, month, day] = iso;
  else if (numeric) {
    [, day, month, year] = numeric;
    if (year.length === 2) year = `20${year}`;
  } else if (named) {
    day = named[1];
    year = named[3] || String(new Date().getFullYear());
    const key = named[2].replace(/[.]$/, "");
    month = String(monthNames[key] || monthNames[key.slice(0, 3)] || "");
  } else if (/\bvandaag\b/.test(value)) return gpLocalDateString(new Date());
  else if (/\bmorgen\b/.test(value)) {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return gpLocalDateString(d);
  } else return "";
  if (!year || !month || !day) return "";
  const d = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    d.getFullYear() !== Number(year) ||
    d.getMonth() !== Number(month) - 1 ||
    d.getDate() !== Number(day)
  )
    return "";
  return gpLocalDateString(d);
}

function gpLocalDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function gpScanHomeworkPage() {
  const found = [];
  const selector =
    "[data-task-id],[data-assignment-id],[data-event-id],[data-deadline],[data-due-date],[class*='task' i],[class*='homework' i],[class*='assignment' i],[class*='opdracht' i],[class*='planner-item' i],[class*='event-item' i],[class*='event-card' i],[role='listitem'],tr,li,article";
  const roots = [document];
  document.querySelectorAll("iframe").forEach((frame) => {
    try {
      if (frame.contentDocument?.documentElement) roots.push(frame.contentDocument);
    } catch {}
  });
  for (const root of roots)
    for (const node of root.querySelectorAll(selector)) {
      if (node.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`)) continue;
      if (!node.getClientRects().length) continue;
      const text = (node.innerText || node.textContent || "").replace(/\s+/g, " ").trim();
      if (text.length < 4 || text.length > 700) continue;
      const semanticTask =
        /task|homework|assignment|opdracht|huiswerk|todo|to-do|deadline/i.test(
          `${node.className || ""} ${node.id || ""} ${node.getAttribute("data-testid") || ""}`
        ) ||
        Boolean(
          node.hasAttribute("data-task-id") ||
            node.hasAttribute("data-assignment-id") ||
            node.hasAttribute("data-deadline") ||
            node.hasAttribute("data-due-date")
        );
      const taskWords =
        /\b(taak|huiswerk|opdracht|toets|to\s*do|studeren|studie|leren|indienen|deadline|voorbereiden|meebrengen)\b/i.test(
          text
        );
      if (!semanticTask && !taskWords) continue;

      let deadline = "";
      let current = node;
      for (
        let depth = 0;
        current && depth < 5 && !deadline;
        depth++, current = current.parentElement
      ) {
        const dateNode = current.matches("time[datetime],input[type='date']")
          ? current
          : current.querySelector(
              "time[datetime],input[type='date'],[data-date],[data-deadline],[data-due-date]"
            );
        const raw =
          current.getAttribute("data-deadline") ||
          current.getAttribute("data-due-date") ||
          current.getAttribute("data-date") ||
          current.getAttribute("data-start") ||
          current.getAttribute("datetime") ||
          current.getAttribute("aria-label") ||
          current.getAttribute("title") ||
          dateNode?.getAttribute("datetime") ||
          dateNode?.getAttribute("data-date") ||
          dateNode?.getAttribute("data-deadline") ||
          dateNode?.value ||
          (depth === 0 ? current.innerText : "");
        deadline = gpParseHomeworkDate(raw);
      }
      const titleNode = node.matches("h1,h2,h3,h4,[data-title]")
        ? node
        : node.querySelector(
            "[data-title],[class*='title' i],[class*='subject' i],h1,h2,h3,h4,strong,a"
          );
      let title = (titleNode?.getAttribute("data-title") || titleNode?.textContent || text)
        .replace(/\s+/g, " ")
        .trim();
      title = title
        .replace(/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/g, " ")
        .replace(
          /\b\d{1,2}\s+(?:jan(?:uari)?|feb(?:ruari)?|m(?:rt|aart)|apr(?:il)?|mei|jun(?:i)?|jul(?:i)?|aug(?:ustus)?|sep(?:tember)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?)[.]?\s*(?:20\d{2})?\b/gi,
          " "
        )
        .replace(/\s+/g, " ")
        .trim();
      if (/^(taak|opdracht|huiswerk|deadline|toets)\s*:?$/i.test(title)) title = text;
      if (title.length > 120) title = title.slice(0, 117).trimEnd() + "…";
      if (title.length >= 3) found.push({ title, deadline });
    }
  return gpNormalizeHomework(found);
}

function gpQuickMenuOpen({ modal = false } = {}) {
  const menu = document.getElementById(GP_QUICK_MENU_ID);
  const button = document.getElementById(GP_QUICK_BTN_ID);
  if (!menu || (!button && !modal)) return;
  gpBuildQuickMenu();
  chrome.storage.local.get({ [GP_KEY]: null }, (result) =>
    gpApplyMenuPrefs(result[GP_KEY]?.menuPrefs)
  );
  menu.classList.toggle("gg-quick-modal", modal);
  menu.setAttribute("role", modal ? "dialog" : "menu");
  if (modal) {
    menu.setAttribute("aria-modal", "true");
    menu.style.removeProperty("left");
    menu.style.removeProperty("top");
    document.dispatchEvent(new Event("gg-gridgrades-close-window"));
  } else {
    menu.removeAttribute("aria-modal");
  }
  menu.hidden = false;
  if (!modal && button) {
    const rect = button.getBoundingClientRect();
    const width = Math.min(370, window.innerWidth - 24);
    menu.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))}px`;
    menu.style.top = `${Math.max(12, Math.min(rect.bottom + 6, window.innerHeight - menu.offsetHeight - 12))}px`;
  }
  button?.setAttribute("aria-expanded", "true");
  menu.querySelector(".gg-quick-search")?.focus({ preventScroll: true });
}

function gpQuickMenuClose() {
  const menu = document.getElementById(GP_QUICK_MENU_ID);
  const button = document.getElementById(GP_QUICK_BTN_ID);
  if (menu) {
    menu.hidden = true;
    menu.classList.remove("gg-quick-modal");
    menu.removeAttribute("aria-modal");
    menu.setAttribute("role", "menu");
  }
  button?.setAttribute("aria-expanded", "false");
}

function gpQuickMenuCloseOutside(event) {
  if (gpQuickMenuForwardingClick) return;
  const menu = document.getElementById(GP_QUICK_MENU_ID);
  const button = document.getElementById(GP_QUICK_BTN_ID);
  if (menu?.classList.contains("gg-quick-modal") && event.target === menu) {
    gpQuickMenuClose();
    return;
  }
  if (menu && !menu.hidden && !menu.contains(event.target) && !button?.contains(event.target)) {
    gpQuickMenuClose();
  }
}

function gpFindProfileNavItem(topnav) {
  const directItems = [...topnav.children];
  return (
    directItems.find(
      (item) =>
        item.querySelector("img") &&
        gpQuickElementLabel(item) &&
        !item.matches(`#${GP_BTN_ID},#${GP_QUICK_BTN_ID}`)
    ) || null
  );
}

function gpInjectQuickBtn() {
  const topnav = gpFindTopnav();
  if (!topnav) return;
  let btn = document.getElementById(GP_QUICK_BTN_ID);
  if (!btn) {
    btn = document.createElement("button");
    btn.id = GP_QUICK_BTN_ID;
    btn.type = "button";
    btn.className = "topnav__btn js-btn-home";
    btn.title = "Snelmenu openen";
    btn.setAttribute("aria-label", "Snelmenu openen");
    btn.setAttribute("aria-haspopup", "menu");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const menu = document.getElementById(GP_QUICK_MENU_ID);
      if (menu && !menu.hidden) gpQuickMenuClose();
      else gpQuickMenuOpen();
    });
  }
  const profileItem = gpFindProfileNavItem(topnav);
  if (
    profileItem &&
    profileItem.parentElement === topnav &&
    btn.previousElementSibling !== profileItem
  ) {
    topnav.insertBefore(btn, profileItem.nextSibling);
  } else if (!profileItem && btn.parentElement !== topnav) {
    topnav.insertBefore(btn, document.getElementById(GP_BTN_ID) || topnav.firstChild);
  }
}

// One single "Yalsify" button in the top bar, which opens a dropdown with
// every tool as its own entry. One button keeps the bar narrow (no sideways
// scrolling) while each tool still gets a separate menu entry.
// Walk up from a named nav entry to the element that sits directly in the bar.
function gpNavAnchor(topnav, label) {
  const target = [...topnav.querySelectorAll("a,button,[role='menuitem']")].find(
    (el) => el.closest("[data-gg-nav-item]")?.dataset.ggNavItem === label ||
      (el.dataset.ggNavOriginalLabel || el.textContent).trim().toLowerCase() ===
        GP_NAV_PREFERENCES.find((item) => item.id === label)?.match[0]
  );
  if (!target) return null;
  let node = target;
  while (node.parentElement && node.parentElement !== topnav) node = node.parentElement;
  return node.parentElement === topnav ? node : null;
}

function gpPlaceYalsifyButton(topnav, button) {
  const position = GP_NAV_POSITIONS.includes(gpActiveNavigation.yalsifyPosition)
    ? gpActiveNavigation.yalsifyPosition
    : "ga-naar";
  if (position === "start") {
    if (topnav.firstChild !== button) topnav.insertBefore(button, topnav.firstChild);
    return;
  }
  if (position === "end") {
    const firstPinnedTool = topnav.querySelector("[data-gg-pinned-tool]");
    if (firstPinnedTool && button.nextElementSibling !== firstPinnedTool) {
      topnav.insertBefore(button, firstPinnedTool);
    } else if (!firstPinnedTool && (button.parentElement !== topnav || button.nextSibling)) {
      topnav.appendChild(button);
    }
    return;
  }
  const anchor = gpNavAnchor(topnav, position);
  if (anchor && anchor.nextElementSibling !== button) topnav.insertBefore(button, anchor.nextSibling);
  else if (!anchor && topnav.firstChild !== button) topnav.insertBefore(button, topnav.firstChild);
}

function gpInjectBtn() {
  const topnav = gpFindTopnav();
  if (!topnav) return;
  gpEnsureMenuStyle();
  gpBuildMenu();
  const existingButton = document.getElementById(GP_BTN_ID);
  if (existingButton) {
    gpPlaceYalsifyButton(topnav, existingButton);
    if (gpExtensionEnabled) {
      gpInjectQuickBtn();
      gpRenderPinnedButtons();
    } else {
      document.getElementById(GP_QUICK_BTN_ID)?.remove();
      document.getElementById(GP_QUICK_MENU_ID)?.remove();
      topnav.querySelectorAll("[data-gg-pinned-tool]").forEach((button) => button.remove());
    }
    return;
  }

  const btn = document.createElement("a");
  btn.id = GP_BTN_ID;
  btn.className = "topnav__btn js-btn-home gg-yalsify-badge-anchor";
  btn.href = `#${GP_ACTION}`;
  btn.textContent = gpMenuTitle;
  btn.title = gpMenuTitle;
  btn.setAttribute("data-gg-toggle", "1");
  btn.setAttribute(
    "aria-label",
    gpMentionCount ? `${gpMenuTitle}, ${gpMentionCount} nieuwe vermeldingen` : gpMenuTitle
  );

  gpPlaceYalsifyButton(topnav, btn);
  if (gpExtensionEnabled) {
    gpInjectQuickBtn();
    const dot = document.createElement("span");
    dot.className = "gg-yalsify-mention-dot";
    dot.setAttribute("aria-label", "Je bent genoemd in de chat");
    dot.hidden = gpMentionCount < 1;
    btn.appendChild(dot);
    gpRenderPinnedButtons();
  }
}

function gpRenderPinnedButtons() {
  const topnav = gpFindTopnav();
  const yalsifyButton = document.getElementById(GP_BTN_ID);
  if (!topnav || !yalsifyButton) return;
  const visiblePinnedTabs = gpPinnedTabs.filter((tab) => {
    const menuItem = document.querySelector(
      `#${GP_MENU_ID} [data-gg-action="${GP_ACTION}-${CSS.escape(tab)}"]`
    );
    return (
      GP_ITEMS.some((item) => item.tab === tab) &&
      menuItem &&
      !menuItem.hidden &&
      !menuItem.closest(".gg-mi-row")?.hidden
    );
  });
  const existing = [...topnav.querySelectorAll("[data-gg-pinned-tool]")].map(
    (button) => button.dataset.ggPinnedTool
  );
  if (
    existing.length === visiblePinnedTabs.length &&
    existing.every((tab, index) => tab === visiblePinnedTabs[index]) &&
    (!existing.length || topnav.querySelector("[data-gg-pinned-tool]").previousElementSibling === yalsifyButton)
  )
    return;
  topnav.querySelectorAll("[data-gg-pinned-tool]").forEach((button) => button.remove());
  let insertAfter = yalsifyButton;
  visiblePinnedTabs.forEach((tab) => {
    const item = GP_ITEMS.find((candidate) => candidate.tab === tab);
    if (!item) return;
    const button = document.createElement("a");
    button.className = "topnav__btn js-btn-home";
    button.href = `#${GP_ACTION}-${tab}`;
    button.textContent = item.label;
    button.setAttribute("data-gg-action", `${GP_ACTION}-${tab}`);
    button.dataset.ggPinnedTool = tab;
    topnav.insertBefore(button, insertAfter.nextSibling);
    insertAfter = button;
  });
}

function gpUpdatePinnedTabs(tabs) {
  gpPinnedTabs = Array.isArray(tabs)
    ? [...new Set(tabs.filter((tab) => GP_ITEMS.some((item) => item.tab === tab)))]
    : [];
  GP_ITEMS.forEach((item) => {
    const pin = document.querySelector(`#${GP_MENU_ID} [data-gg-pin="${CSS.escape(item.tab)}"]`);
    if (!pin) return;
    const isPinned = gpPinnedTabs.includes(item.tab);
    pin.setAttribute("aria-pressed", String(isPinned));
    pin.textContent = isPinned ? "★" : "☆";
    pin.title = isPinned ? "Losmaken van de Smartschool-balk" : "Vastmaken aan de Smartschool-balk";
  });
  gpRenderPinnedButtons();
}

function gpTogglePinnedTab(tab) {
  if (!GP_ITEMS.some((item) => item.tab === tab)) return;
  const next = gpPinnedTabs.includes(tab)
    ? gpPinnedTabs.filter((item) => item !== tab)
    : [...gpPinnedTabs, tab];
  chrome.storage.local.set({ [GP_PIN_KEY]: next }, () => {
    if (chrome.runtime.lastError) {
      gpToast(`Vastmaken mislukt: ${chrome.runtime.lastError.message}`);
      return;
    }
    gpUpdatePinnedTabs(next);
  });
}

window.ggSetYalsifyMentionBadge = (count) => {
  gpMentionCount = Number.isFinite(count) ? Math.max(0, count) : 0;
  const button = document.getElementById(GP_BTN_ID);
  if (!button) {
    gpRefreshHomeSummary();
    return;
  }
  let dot = button.querySelector(".gg-yalsify-mention-dot");
  if (!dot) {
    dot = document.createElement("span");
    dot.className = "gg-yalsify-mention-dot";
    dot.setAttribute("aria-label", "Je bent genoemd in de chat");
    button.appendChild(dot);
  }
  dot.hidden = gpMentionCount < 1;
  button.setAttribute(
    "aria-label",
    gpMentionCount ? `${gpMenuTitle}, ${gpMentionCount} nieuwe vermeldingen` : gpMenuTitle
  );
  gpRefreshHomeSummary();
};

window.ggRefreshYalsifyPinnedTools = gpRenderPinnedButtons;

function gpMenuIsOpen() {
  const menu = document.getElementById(GP_MENU_ID);
  return Boolean(menu && !menu.hidden);
}

function gpMenuOpen() {
  const btn = document.getElementById(GP_BTN_ID);
  const menu = document.getElementById(GP_MENU_ID);
  if (!btn || !menu) return;
  const r = btn.getBoundingClientRect();
  menu.style.visibility = "hidden";
  menu.hidden = false;
  const width = menu.getBoundingClientRect().width || Math.min(330, window.innerWidth - 24);
  const left = Math.max(
    13,
    Math.min(r.left + r.width / 2 - width / 2, window.innerWidth - width - 13)
  );
  const arrowLeft = Math.max(16, Math.min(r.left + r.width / 2 - left, width - 16));
  menu.style.left = `${Math.round(left)}px`;
  menu.style.setProperty("--gg-menu-arrow-left", `${Math.round(arrowLeft)}px`);
  menu.style.top = `${Math.round(r.bottom)}px`;
  menu.style.visibility = "";
}

function gpMenuClose() {
  const menu = document.getElementById(GP_MENU_ID);
  if (menu) menu.hidden = true;
}

function gpMenuCloseOutside(event) {
  if (!gpMenuIsOpen()) return;
  const menu = document.getElementById(GP_MENU_ID);
  const btn = document.getElementById(GP_BTN_ID);
  if (menu.contains(event.target) || (btn && btn.contains(event.target))) return;
  gpMenuClose();
}

function gpOpenChatWhenReady(options = {}, afterOpen) {
  const deadline = Date.now() + 4000;
  const attempt = () => {
    const openChat = window.ggOpenGridGradesChat;
    if (typeof openChat === "function") {
      try {
        openChat(options);
        afterOpen?.();
      } catch (error) {
        gpToast(`Chat openen mislukt: ${error.message}`);
      }
      return;
    }
    if (Date.now() < deadline) {
      window.setTimeout(attempt, 100);
      return;
    }
    const detail = gpChatStartupError ? ` ${gpChatStartupError.slice(0, 180)}` : "";
    gpToast(`Yalsify-chat is niet gestart.${detail} Herlaad de extensie en Smartschool.`);
  };
  attempt();
}

function gpHandleActionClick(event) {
  const pin = event.target.closest("[data-gg-pin]");
  if (pin) {
    event.preventDefault();
    event.stopPropagation();
    gpTogglePinnedTab(pin.dataset.ggPin || "");
    return;
  }
  if (event.target.closest(`[data-gg-toggle]`)) {
    event.preventDefault();
    event.stopPropagation();
    gpMenuIsOpen() ? gpMenuClose() : gpMenuOpen();
    return;
  }
  const btn = event.target.closest(`[data-gg-action^="${GP_ACTION}"]`);
  if (!btn) return;
  event.preventDefault();
  event.stopPropagation();
  gpMenuClose();
  const action = btn.getAttribute("data-gg-action") || "";
  const tab = action.slice(GP_ACTION.length + 1);
  if (tab === "owner-games") {
    gpQuickMenuClose();
    gpOpen("games");
    return;
  }
  if (
    tab === "chat" ||
    tab === "logs" ||
    tab === "owner-themes" ||
    tab === "owner-icons" ||
    tab === "owner-settings" ||
    tab === "owner-mutes" ||
    tab === "blocked-words" ||
    tab === "word-alerts"
  ) {
    gpQuickMenuClose();
    gpOpenChatWhenReady({ view: tab });
    return;
  }
  gpQuickMenuClose();
  gpOpen(tab);
}

document.addEventListener("gg-yalsify-close-window", () => {
  gpMenuClose();
  gpStopGames();
  const modal = document.getElementById(GP_MOD_ID);
  const backdrop = document.getElementById("gg-yalsify-bd");
  clearTimeout(gpCloseTimer);
  gpCloseTimer = null;
  modal?.classList.remove("gp-open", "gp-out");
  backdrop?.classList.remove("gp-open", "gp-out");
  document.body.style.overflow = "hidden";
});

// Helpers for the Smartschool page.
function gpFindNameElement(root) {
  const explicit = root.querySelector(
    ".smsc-user-name,.smsc-profile-name,[class*='user-name'],[class*='profile-name']"
  );
  if (explicit && !explicit.children.length) return explicit;

  const photoEl = root.querySelector(
    'img[src*="userpicture" i],img[src*="userimage" i],img[src*="profile" i],img[class*="avatar" i]'
  );
  const profileControl = photoEl?.closest("a,button,[role='button']");
  if (!profileControl) return null;

  return (
    [...profileControl.querySelectorAll("span,div,p")].find((el) => {
      const text = el.textContent.trim();
      return (
        !el.children.length &&
        text.length >= 3 &&
        text.length <= 60 &&
        /\s/.test(text) &&
        /^[A-Za-zÀ-ÿ\s\-'.]+$/.test(text) &&
        !/^(start|berichten|resultaten|tabel|rapporten|feedback|ga naar|help|zoek|afmelden|gradegrid|grade)/i.test(
          text
        )
      );
    }) || null
  );
}

function gpFindPhotoElement() {
  return gpFindPhotoElements()[0] || null;
}

function gpFindPhotoElements() {
  const isAvatar = (image) =>
    /userpicture|userimage|profile|avatar/i.test(
      `${image.currentSrc || image.src || ""} ${image.className || ""} ${image.alt || ""}`
    );
  const roots = document.querySelectorAll(
    '.smsc-top-bar,.smsc-top,#smsc-top,.smsc-header,.topnav,[role="banner"]'
  );
  const images = new Set();
  for (const root of roots) {
    root.querySelectorAll("img").forEach((image) => {
      if (isAvatar(image)) images.add(image);
    });
  }
  for (const item of document.querySelectorAll(
    '.smsc-top-bar a,.smsc-top-bar button,.smsc-top [role="menuitem"],#smsc-top a,#smsc-top button,.smsc-header a,.smsc-header button,.topnav a,.topnav button,[role="banner"] a,[role="banner"] button'
  )) {
    const label = (item.innerText || item.textContent || "").replace(/\s+/g, " ").trim();
    if (/^(profiel|profile)(\b|$)/i.test(label)) {
      item.querySelectorAll("img").forEach((image) => {
        if (isAvatar(image)) images.add(image);
      });
    }
  }
  return [...images].filter((image) => !image.closest(`#${GP_MOD_ID},#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`));
}

function gpEmphasizeProfileEntry() {
  const entry = [...document.querySelectorAll("a,button,[role='menuitem']")].find((element) => {
    if (!element.getClientRects().length || element.closest(`#${GP_QUICK_MENU_ID},#${GP_MENU_ID}`)) return false;
    const label = (element.innerText || element.textContent || "").replace(/\s+/g, " ").trim();
    return /^(profiel|profile)(\b|$)/i.test(label);
  });
  entry?.classList.add("gg-profile-featured-entry");
}

function gpReadPage() {
  const root =
    document.querySelector(
      ".smsc-top-bar,.smsc-top,#smsc-top,.smsc-header,header,[role='banner'],.topnav"
    ) || document.body;
  const nameEl = gpFindNameElement(root);
  const photoEl = gpFindPhotoElement();
  return { name: nameEl?.textContent.trim() || "", photo: photoEl?.src || "" };
}

function gpValidColor(color) {
  return typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color) ? color : "";
}

// Styles for the profile panel.
function gpInjectStyle() {
  if (document.getElementById(GP_STY_ID)) return;
  const s = document.createElement("style");
  s.id = GP_STY_ID;
  s.textContent = `
    @keyframes gp-bd-in  { from{opacity:0} to{opacity:1} }
    @keyframes gp-bd-out { from{opacity:1} to{opacity:0} }
    @keyframes gp-in  { from{opacity:0;transform:translate(-50%,-48%)} to{opacity:1;transform:translate(-50%,-50%)} }
    @keyframes gp-out { from{opacity:1;transform:translate(-50%,-50%)} to{opacity:0;transform:translate(-50%,-48%)} }

    #gg-yalsify-bd {
      display:none;position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.3);
    }
    #gg-yalsify-bd.gp-open { display:block;animation:gp-bd-in .18s ease forwards; }
    #gg-yalsify-bd.gp-out  { animation:gp-bd-out .14s ease forwards; }

    #${GP_MOD_ID} {
      display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
      z-index:99999;width:720px;max-width:96vw;max-height:92vh;
      flex-direction:column;background:#fff;border-radius:4px;overflow:hidden;
      box-shadow:0 2px 14px rgba(0,0,0,.13);
      font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;
      color:#333;
    }
    #${GP_MOD_ID}.gp-open { display:flex;animation:gp-in .18s ease forwards; }
    #${GP_MOD_ID}.gp-out  { animation:gp-out .14s ease forwards; }

    /* ── Header ── */
    .gp-hd {
      display:flex;align-items:center;gap:10px;
      padding:12px 16px;border-bottom:1px solid #e8e8e8;flex-shrink:0;
    }
    .gp-hd-logo { width:22px;height:22px;flex-shrink:0;display:block; }
    .gp-hd-title { flex:1;font-size:.88rem;font-weight:600;color:#333; }
    .gp-x {
      width:26px;height:26px;border:1px solid #ddd;border-radius:4px;
      background:#fff;color:#888;cursor:pointer;
      display:flex;align-items:center;justify-content:center;flex-shrink:0;
    }
    .gp-x:hover { background:#f5f5f5;border-color:#bbb;color:#333; }

    /* ── Tab bar ──
       Hidden on purpose: every menu entry opens only its own tool, so there is
       nothing to switch between. The header shows which tool is open. */
    .gp-tabs { display:none; }
    .gp-tab {
      padding:6px 14px;border:1px solid transparent;border-bottom:none;
      border-radius:4px 4px 0 0;background:transparent;
      color:#666;font-size:.78rem;font-weight:500;cursor:pointer;
      font-family:inherit;margin-bottom:-1px;white-space:nowrap;flex-shrink:0;
    }
    .gp-tab:hover { background:#f0f0f0;color:#333; }
    .gp-tab.gp-active {
      background:#fff;border-color:#e8e8e8;color:#333;font-weight:600;
      border-bottom-color:#fff;
    }

    /* ── Panels ── */
    .gp-body { flex:1;overflow:auto;min-height:0; }
    .gp-panel { display:none;padding:18px 18px 4px; }
    .gp-panel.gp-show { display:block; }
    .gp-assistant { display:flex;height:min(60vh,520px);min-height:320px;flex-direction:column;border:1px solid #e1e5e9;border-radius:4px;background:#fafbfc; }
    .gp-assistant-header { display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-bottom:1px solid #e1e5e9;background:#fff; }
    .gp-assistant-header strong { font-size:.8rem; }
    .gp-assistant-note { margin:0;padding:7px 12px;border-bottom:1px solid #e1e5e9;background:#fff;color:#687386;font-size:.68rem;line-height:1.45; }
    .gp-assistant-key { border-bottom:1px solid #e1e5e9;background:#fff; }
    .gp-assistant-key summary { padding:9px 12px;color:#596273;font-size:.72rem;font-weight:600;cursor:pointer; }
    .gp-assistant-key-body { display:grid;gap:6px;padding:0 12px 10px; }
    .gp-assistant-key label { color:#596273;font-size:.7rem;font-weight:600; }
    .gp-assistant-key-row { display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px; }
    .gp-assistant-key > select,.gp-assistant-key-row input { min-width:0;height:34px;padding:0 8px;border:1px solid #d5dae2;border-radius:4px;background:#fff;color:#333;font:inherit;font-size:.75rem; }
    .gp-assistant-key-model { width:100%;height:34px;padding:0 8px;border:1px solid #d5dae2;border-radius:4px;background:#fff;color:#333;font:inherit;font-size:.75rem; }
    .gp-assistant-key > select { width:100%; }
    .gp-assistant-key-row button { padding:0 9px;border:1px solid #d5dae2;border-radius:4px;background:#fff;color:#344052;font:inherit;font-size:.7rem;cursor:pointer; }
    .gp-assistant-provider-link { width:fit-content;color:#176d9c;font-size:.7rem; }
    .gp-assistant-key-status { min-height:1em;margin:0;color:#687386;font-size:.68rem; }
    .gp-assistant-setup { width:min(420px,calc(100vw - 32px));padding:20px;border:0;border-radius:8px;box-shadow:0 12px 40px #17202a40;color:#344052;font:inherit; }
    .gp-assistant-setup::backdrop { background:#17202a80; }
    .gp-assistant-setup h2 { margin:0 0 8px;font-size:1.05rem; }
    .gp-assistant-setup p { margin:0 0 14px;color:#687386;font-size:.78rem;line-height:1.5; }
    .gp-assistant-setup label { display:block;margin:10px 0 5px;color:#596273;font-size:.75rem;font-weight:600; }
    .gp-assistant-setup select,.gp-assistant-setup input { width:100%;height:38px;padding:0 9px;border:1px solid #d5dae2;border-radius:4px;background:#fff;color:#333;font:inherit;font-size:.8rem; }
    .gp-assistant-setup-actions { display:flex;justify-content:flex-end;gap:8px;margin-top:16px; }
    .gp-assistant-setup-actions button { min-height:36px;padding:0 12px;border:1px solid #d5dae2;border-radius:4px;background:#fff;color:#344052;font:inherit;font-size:.76rem;cursor:pointer; }
    .gp-assistant-setup-actions button[type="submit"] { border-color:var(--blue);background:var(--blue);color:#fff;font-weight:600; }
    .gp-assistant-setup-status { min-height:1em;margin:10px 0 0!important;color:#a33!important; }
    .gp-assistant-messages { display:flex;flex:1;flex-direction:column;gap:10px;overflow:auto;margin:0;padding:14px;list-style:none; }
    .gp-assistant-message { max-width:min(90%,560px);align-self:flex-start;padding:9px 11px;border:1px solid #e3e7ed;border-radius:4px;background:#fff;color:#344052;font-size:.82rem;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere; }
    .gp-assistant-message.user { align-self:flex-end;border-color:#f5c2ad;background:#fff4ef; }
    .gp-assistant-compose { display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:10px;border-top:1px solid #e1e5e9;background:#fff; }
    .gp-assistant-compose textarea { width:100%;min-height:42px;max-height:120px;resize:vertical;padding:9px;border:1px solid #d5dae2;border-radius:4px;color:#333;font:inherit;font-size:.82rem; }
    .gp-assistant-compose button,.gp-assistant-new { min-height:36px;padding:0 12px;border:1px solid #d5dae2;border-radius:4px;background:#fff;color:#344052;font:inherit;font-size:.76rem;cursor:pointer; }
    .gp-assistant-compose button { border-color:var(--blue);background:var(--blue);color:#fff;font-weight:600; }
    .gp-assistant-compose button:disabled { cursor:wait;opacity:.55; }
    .gp-assistant-status { min-height:1.4em;margin:0;padding:0 11px 8px;color:#687386;font-size:.7rem; }

    /* ── Profile panel ── */
    .gp-preview {
      display:flex;align-items:center;gap:12px;background:#f8f8f8;
      border:1px solid #e4e4e4;border-radius:4px;padding:8px 10px;margin-bottom:14px;
    }
    .gp-preview-av { width:40px;height:40px;border-radius:50%;object-fit:cover;flex-shrink:0; }
    .gp-preview-name { font-size:.88rem;font-weight:600; }
    .gp-preview-lbl  { font-size:.65rem;color:#999;margin-top:1px; }

    .gp-av-row { display:flex;align-items:center;gap:12px;margin-bottom:14px; }
    .gp-av-wrap { position:relative;width:72px;height:72px;flex-shrink:0;cursor:pointer;border-radius:50%; }
    .gp-av-wrap:hover .gp-av-ov { opacity:1; }
    .gp-av-img  { width:72px;height:72px;border-radius:50%;object-fit:cover;border:2px solid #e0e0e0;display:block; }
    .gp-av-init { width:72px;height:72px;border-radius:50%;background:#eee;color:#666;display:flex;align-items:center;justify-content:center;font-size:1.35rem;font-weight:600;border:2px solid #e0e0e0; }
    .gp-av-ov   { position:absolute;inset:0;border-radius:50%;background:rgba(0,0,0,.35);color:#fff;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .15s;font-size:.62rem;font-weight:600;text-align:center;line-height:1.4;pointer-events:none; }
    .gp-av-info { flex:1; }
    .gp-av-name { font-size:.88rem;font-weight:600;margin-bottom:2px; }
    .gp-av-sub  { font-size:.72rem;color:#999;margin-bottom:8px; }
    .gp-av-btns { display:flex;gap:6px;flex-wrap:wrap; }
    .gp-upload-lbl { padding:5px 12px;border:1px solid #d0d0d0;border-radius:4px;background:#fff;color:#444;font-size:.74rem;font-weight:500;cursor:pointer;font-family:inherit; }
    .gp-upload-lbl:hover { background:#f5f5f5; }
    .gp-rm-btn { padding:5px 12px;border:1px solid #e0e0e0;border-radius:4px;background:#fff;color:#888;font-size:.74rem;font-weight:500;cursor:pointer;font-family:inherit; }
    .gp-rm-btn:hover { background:#f5f5f5;color:#444; }
    input[type=file]#gp-file { display:none; }

    .gp-div { height:1px;background:#f0f0f0;margin:0 0 14px; }

    .gp-lbl   { display:block;font-size:.76rem;font-weight:600;color:#555;margin-bottom:6px; }
    .gp-input { width:100%;box-sizing:border-box;height:38px;padding:0 12px;border:1px solid #ddd;border-radius:4px;background:#fff;color:#333;font-family:inherit;font-size:.9rem;outline:none; }
    .gp-input:focus { border-color:#555; }
    .gp-hint  { font-size:.68rem;color:#aaa;margin-top:5px; }

    .gp-color-row   { display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px; }
    .gp-color-field { min-width:0; }
    .gp-color-input { width:100%;height:38px;padding:4px;border:1px solid #ddd;border-radius:4px;background:#fff;cursor:pointer; }
    .gp-font-field { margin-top:12px; }
    .gp-font-select { width:100%;height:38px;padding:0 10px;border:1px solid #ddd;border-radius:4px;background:#fff;color:#333;font:inherit; }
    .gp-font-preview { margin:6px 0 0;color:#777;font-size:.78rem; }

    .gp-tool-settings { margin-top:16px;padding:12px;border:1px solid #e4e4e4;border-radius:8px;background:#fafafa; }
    .gp-tool-order { display:grid;gap:5px;margin:0;padding:0;list-style:none; }
    .gp-tool-order-row { display:flex;align-items:center;gap:9px;padding:7px 9px;border:1px solid #e0e4eb;border-radius:6px;background:#fff;cursor:grab; }
    .gp-tool-order-row.gp-dragging { opacity:.45; }
    .gp-tool-order-row label { display:flex;align-items:center;gap:7px;flex:1;font-size:.78rem; }
    .gp-shortcut-list { display:grid;gap:5px; }
.gp-shortcut-row { display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.78rem; }
.gp-shortcut-set { min-width:128px;padding:5px 8px;border:1px solid #d5dae2;border-radius:5px;background:#fff;color:#344054;font:inherit;font-size:.72rem;cursor:pointer; }
    .gp-tool-drag { color:#667085;font-size:18px;line-height:1; }
    .gp-nav-settings { margin-top:16px;padding:12px;border:1px solid #e4e4e4;border-radius:4px;background:#fafafa; }
    .gp-nav-settings-title { margin:0 0 4px;font-size:.78rem;font-weight:600;color:#444; }
    .gp-nav-settings-hint { margin:0 0 10px;font-size:.7rem;line-height:1.45;color:#888; }
    .gp-nav-control-group + .gp-nav-control-group { margin-top:12px;padding-top:10px;border-top:1px solid #e8e8e8; }
    .gp-nav-control-title { margin:0 0 7px;font-size:.72rem;font-weight:600;color:#596273; }
    .gp-nav-control-hint { margin:-2px 0 8px;font-size:.68rem;line-height:1.4;color:#888; }
    .gp-favicon-actions { display:flex;align-items:center;gap:8px;flex-wrap:wrap; }
    .gp-favicon-actions button { min-height:30px;padding:4px 8px;border:1px solid #d5d9df;border-radius:4px;background:#fff;color:#444;font:inherit;font-size:.7rem;cursor:pointer; }
    .gp-favicon-actions button:hover { border-color:#8793a0;background:#f7f8f9; }
    .gp-favicon-actions img { width:24px;height:24px;object-fit:contain; }
    .gp-favicon-actions img[hidden] { display:none; }
    .gp-favicon-status { color:#777;font-size:.68rem; }
    .gp-nav-options { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 12px; }
    .gp-nav-option { display:flex;align-items:center;gap:7px;min-width:0;font-size:.74rem;color:#555;cursor:pointer; }
    .gp-nav-option input { margin:0;accent-color:var(--blue); }
    .gp-nav-rename-option { align-items:stretch;flex-direction:column; }
    .gp-nav-option input[data-gp-rename-nav],.gp-nav-option select { width:100%;min-width:0;min-height:32px;padding:4px 7px;border:1px solid #d5d9df;border-radius:4px;background:#fff;color:#444;font:inherit; }
    .gp-nav-select-field { display:grid;gap:5px;width:100%;margin-top:8px;color:#555;font-size:.74rem; }
    .gp-nav-select-field select { display:block;box-sizing:border-box;width:100%;min-width:0;min-height:36px;padding:5px 9px;border:1px solid #d5d9df;border-radius:4px;background:#fff;color:#444;font:inherit; }
    .gp-nav-compact { display:grid;gap:7px;margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid #e8e8e8; }
    .gp-nav-icon-row { display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px; }
    .gp-nav-icon-option { display:flex;align-items:center;gap:7px;min-width:0;font-size:.74rem;color:#555;cursor:pointer; }
    .gp-nav-icon-option input { margin:0;accent-color:var(--blue); }
    .gp-nav-icon-preview { display:grid;width:18px;height:18px;flex:none;place-items:center;color:#555; }
    .gp-nav-icon-preview svg { display:block;width:16px;height:16px; }
    .gp-nav-icon-preview img { display:block;width:18px;height:18px;object-fit:contain; }
    .gp-nav-icon-open { min-height:30px;padding:4px 8px;border:1px solid #d5d9df;border-radius:4px;background:#fff;color:#444;font:inherit;font-size:.7rem;cursor:pointer; }
    .gp-nav-icon-open:hover { border-color:#8793a0;background:#f7f8f9; }
    .gp-nav-icon-backdrop { position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:20px;background:rgba(27,35,43,.32); }
    .gp-nav-icon-backdrop[hidden] { display:none; }
    .gp-nav-icon-dialog { width:min(520px,100%);max-height:100%;overflow:auto;padding:18px;border:1px solid #d5d9df;border-radius:8px;background:#fff;box-shadow:0 10px 30px rgba(24,32,40,.18); }
    .gp-nav-icon-head { display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:15px; }
    .gp-nav-icon-current-wrap { display:flex;align-items:center;gap:11px;min-width:0; }
    .gp-nav-icon-current { display:grid;width:42px;height:42px;flex:none;place-items:center;border:1px solid #e0e4e8;border-radius:6px;background:#f5f6f7;color:#3f4b57; }
    .gp-nav-icon-current svg,.gp-nav-icon-current img { display:block;width:25px;height:25px;object-fit:contain; }
    .gp-nav-icon-title { display:grid;gap:3px;min-width:0; }
    .gp-nav-icon-title strong { color:#303943;font-size:.92rem;font-weight:650; }
    .gp-nav-icon-title span { color:#7a838d;font-size:.7rem; }
    .gp-nav-icon-close { display:grid;width:32px;height:32px;flex:none;place-items:center;padding:0;border:1px solid #d5d9df;border-radius:5px;background:#fff;color:#58616b;font:20px/1 Arial,sans-serif;cursor:pointer; }
    .gp-nav-icon-close svg { display:block;width:17px;height:17px; }
    .gp-nav-icon-close:hover { background:#f2f4f6;color:#242b33; }
    .gp-nav-icon-grid { display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px; }
    .gp-nav-icon-choice { display:grid;min-width:0;min-height:76px;justify-items:center;align-content:center;gap:6px;padding:7px 4px;border:1px solid #e0e4e8;border-radius:5px;background:#fff;color:#47515b;font:inherit;font-size:.68rem;cursor:pointer;transition:background .12s,border-color .12s,color .12s; }
    .gp-nav-icon-choice:hover { border-color:#aab3bc;background:#f7f8f9; }
    .gp-nav-icon-choice[aria-pressed="true"] { border-color:#dc5a26;background:#fff6f1;color:#b94217; }
    .gp-nav-icon-choice-mark { display:grid;width:35px;height:35px;place-items:center;border-radius:5px;background:#f1f3f5;color:#46525e; }
    .gp-nav-icon-choice[aria-pressed="true"] .gp-nav-icon-choice-mark { background:#ffe9dd;color:#b94217; }
    .gp-nav-icon-choice svg,.gp-nav-icon-choice img { display:block;width:23px;height:23px;object-fit:contain; }
    .gp-nav-icon-choice:focus-visible,.gp-nav-icon-close:focus-visible,.gp-nav-icon-upload:focus-within,.gp-nav-icon-reset:focus-visible { outline:2px solid var(--blue);outline-offset:2px; }
    .gp-nav-icon-community:focus-visible { outline:2px solid var(--blue);outline-offset:2px; }
    .gp-nav-icon-status { min-height:1.2em;margin:8px 0 0;color:#697586;font-size:.7rem; }
    .gp-nav-icon-status[hidden] { display:none; }
    .gp-nav-icon-actions { display:flex;align-items:center;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid #eceff1; }
    .gp-nav-icon-upload,.gp-nav-icon-reset,.gp-nav-icon-community { display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:6px 10px;border:1px solid #d5d9df;border-radius:5px;background:#fff;color:#424b55;font:inherit;font-size:.72rem;cursor:pointer; }
    .gp-nav-icon-upload:hover,.gp-nav-icon-reset:hover,.gp-nav-icon-community:hover { border-color:#aab3bc;background:#f7f8f9; }
    .gp-nav-icon-upload svg,.gp-nav-icon-reset svg { display:block;width:15px;height:15px; }
    .gp-nav-icon-upload input { display:none; }
    @media (max-width:520px) { .gp-nav-options { grid-template-columns:1fr; } }
    @media (max-width:520px) { .gp-nav-icon-dialog { padding:14px; } .gp-nav-icon-grid { grid-template-columns:repeat(4,minmax(0,1fr));gap:6px; } }
    @media (max-width:360px) { .gp-nav-icon-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } }

    .gp-background { margin-top:14px; }
    .gp-bg-title { display:flex;align-items:center;gap:7px;margin-bottom:4px; }
    .gp-bg-title .gp-lbl { margin:0; }
    .gp-beta-badge { padding:2px 5px;border:1px solid #e8c46a;border-radius:3px;background:#fff8df;color:#8a6410;font-size:.58rem;font-weight:700;letter-spacing:.04em;line-height:1.2; }
    .gp-bg-actions { display:flex;align-items:center;gap:8px;flex-wrap:wrap; }
    .gp-bg-upload,.gp-bg-remove { padding:6px 11px;border:1px solid #d0d0d0;border-radius:4px;background:#fff;color:#444;font-size:.76rem;font-weight:500;cursor:pointer;font-family:inherit; }
    .gp-bg-upload:hover,.gp-bg-remove:hover { background:#f5f5f5; }
    .gp-bg-name { font-size:.72rem;color:#888; }
    #gp-bg-file { display:none; }
    .gp-bg-hint { font-size:.7rem;color:#999;margin-top:6px; }

    .gp-ft {
      display:flex;justify-content:flex-end;align-items:center;gap:8px;
      padding:12px 18px;border-top:1px solid #e8e8e8;background:#fafafa;flex-shrink:0;
    }
    .gp-reset { margin-right:auto;padding:7px 12px;border:1px solid #ddd;border-radius:4px;background:#fff;color:#777;font-size:.76rem;font-weight:500;cursor:pointer;font-family:inherit; }
    .gp-reset:hover { border-color:#bbb;color:#333;background:#f5f5f5; }
    .gp-cancel { padding:7px 14px;border:1px solid #ddd;border-radius:4px;background:#fff;color:#555;font-size:.8rem;font-weight:500;cursor:pointer;font-family:inherit; }
    .gp-cancel:hover { border-color:#bbb;color:#333; }
    .gp-save   { padding:7px 18px;border:none;border-radius:4px;background:#333;color:#fff;font-size:.8rem;font-weight:600;cursor:pointer;font-family:inherit; }
    .gp-save:hover { background:#111; }

    /* ── Toast ── */
    #gp-toast {
      position:fixed;bottom:28px;left:50%;transform:translateX(-50%) translateY(10px);
      background:#333;color:#fff;padding:8px 18px;border-radius:4px;
      font-family:-apple-system,sans-serif;font-size:.82rem;font-weight:500;
      box-shadow:0 2px 10px rgba(0,0,0,.2);z-index:999999;
      opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;
    }
    #gp-toast.gp-show { opacity:1;transform:translateX(-50%) translateY(0); }

    /* ── Calculator ── */
    .gt-calc { background:#f8f8f8;border:1px solid #e4e4e4;border-radius:4px;overflow:hidden; }
    .gt-calc-display { background:#fff;border-bottom:1px solid #e4e4e4;padding:10px 14px;text-align:right; }
    .gt-calc-expr { font-size:.72rem;color:#aaa;min-height:1.2em;word-break:break-all;margin-bottom:2px; }
    .gt-calc-val  { font-size:1.8rem;font-weight:300;color:#333;word-break:break-all;line-height:1.1; }
    .gt-calc-grid { display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:#e4e4e4; }
    .gt-calc-btn  { background:#fff;border:none;padding:0;height:52px;font-size:.95rem;font-weight:500;color:#333;cursor:pointer;font-family:inherit; }
    .gt-calc-btn:hover  { background:#f0f0f0; }
    .gt-calc-btn:active { background:#e8e8e8; }
    .gt-calc-btn.op  { background:#f5f5f5;color:#555; }
    .gt-calc-btn.op:hover { background:#ebebeb; }
    .gt-calc-btn.eq  { background:#333;color:#fff; }
    .gt-calc-btn.eq:hover { background:#222; }
    .gt-calc-btn.ac  { color:#c0392b; }
    .gt-calc-btn.span2 { grid-column:span 2; }

    /* ── Notepad ── */
    .gt-note-toolbar { display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px; }
    .gt-note-btn { padding:5px 12px;border:1px solid #ddd;border-radius:4px;background:#fff;color:#555;font-size:.74rem;font-weight:500;cursor:pointer;font-family:inherit; }
    .gt-note-btn:hover { background:#f5f5f5;border-color:#bbb; }
    .gt-note-btn.save { background:#333;color:#fff;border-color:#333; }
    .gt-note-btn.save:hover { background:#111; }
    .gt-note-area { width:100%;height:260px;box-sizing:border-box;border:1px solid #ddd;border-radius:4px;padding:10px 12px;font-family:'Segoe UI',Arial,sans-serif;font-size:.85rem;line-height:1.6;color:#333;background:#fff;resize:vertical;outline:none; }
    .gt-note-area:focus { border-color:#555; }
    .gt-note-status { font-size:.68rem;color:#aaa;margin-top:5px;text-align:right;min-height:1em; }
    .gp-flash-create,.gp-flash-study,.gp-flash-library { margin:0 0 14px;padding:15px;border:1px solid #e1e5e9;border-radius:7px;background:#fff; }
    .gp-flash-create h3,.gp-flash-library h3 { margin:0 0 10px;color:#344258;font-size:.92rem;font-weight:650; }
    .gp-flash-text { display:block;box-sizing:border-box;height:72px;min-height:56px;margin:5px 0 11px;resize:vertical; }
    .gp-flash-primary { min-height:36px;padding:7px 14px;border:1px solid var(--blue);border-radius:5px;background:var(--blue);color:#fff;font:inherit;font-size:.8rem;font-weight:600;cursor:pointer; }
    .gp-flash-primary:hover { background:#e94809; }
    .gp-flash-status { display:inline;margin-left:9px;color:#677383;font-size:.74rem; }
    .gp-flash-study-head { display:flex;align-items:center;justify-content:space-between;gap:10px; }
    .gp-flash-study-head div { display:grid;gap:3px;color:#344258; }
    .gp-flash-study-head span,.gp-flash-progress,.gp-flash-deck-label { color:#748092;font-size:.73rem; }
    .gp-flash-card { display:grid;justify-items:center;gap:12px;margin-top:14px;padding:18px;border:1px solid #d8e0e8;border-radius:7px;background:#f8fafc;text-align:center; }
    .gp-flash-face { width:100%;min-height:76px;display:grid;place-items:center;color:#29384b;font-size:1.04rem;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere; }
    .gp-flash-rating { display:flex;gap:8px; }
    .gp-flash-empty { margin:12px 0 0;color:#718096;font-size:.8rem;line-height:1.5; }
    .gp-flash-list { display:grid;gap:7px;margin:0;padding:0;list-style:none; }
    .gp-flash-list li { display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:9px 10px;border:1px solid #e4e8ed;border-radius:5px;background:#fbfcfd; }
    .gp-flash-list-text { min-width:0;display:grid;gap:4px;color:#344258;font-size:.78rem;overflow-wrap:anywhere; }
    .gp-flash-list-text span { color:#748092;font-size:.7rem; }
    .gp-flash-delete { flex:0 0 auto;padding:4px 8px;border:1px solid #d8dde3;border-radius:4px;background:#fff;color:#7d3030;font:inherit;font-size:.7rem;cursor:pointer; }

    /* ── Timer ── */
    .gt-timer { display:flex;flex-direction:column;align-items:center;gap:16px;padding:8px 0; }
    .gt-timer-display { font-size:3.2rem;font-weight:200;letter-spacing:.05em;color:#333;font-variant-numeric:tabular-nums;line-height:1; }
    .gt-timer-display.running { color:var(--blue); }
    .gt-timer-display.done    { color:#a52d38; }
    .gt-timer-inputs { display:flex;align-items:center;gap:8px; }
    .gt-timer-field  { display:flex;flex-direction:column;align-items:center;gap:4px; }
    .gt-timer-field label { font-size:.65rem;color:#aaa;font-weight:600; }
    .gt-timer-input { width:60px;height:38px;text-align:center;border:1px solid #ddd;border-radius:4px;font-size:1.1rem;font-weight:500;color:#333;font-family:inherit;outline:none;background:#fff; }
    .gt-timer-input:focus { border-color:#555; }
    .gt-timer-sep  { font-size:1.4rem;font-weight:300;color:#ccc;margin-top:12px; }
    .gt-timer-btns { display:flex;gap:8px; }
    .gt-timer-btn  { padding:8px 20px;border:1px solid #ddd;border-radius:4px;background:#fff;color:#333;font-size:.82rem;font-weight:600;cursor:pointer;font-family:inherit;min-width:80px;text-align:center; }
    .gt-timer-btn:hover { background:#f5f5f5;border-color:#bbb; }
    .gt-timer-btn.start { background:#333;color:#fff;border-color:#333; }
    .gt-timer-btn.start:hover { background:#111; }
    .gt-timer-btn.reset { color:#888; }
    .gt-timer-label { font-size:.72rem;color:#aaa;min-height:1em; }
    .gt-pomo-settings { display:grid;gap:7px;width:min(100%,260px);font-size:.78rem;color:#555; }
    .gt-pomo-settings summary { cursor:pointer;font-weight:600; }
    .gt-pomo-settings label { display:flex;align-items:center;justify-content:space-between;gap:8px; }
    .gt-pomo-settings input { width:62px;padding:4px;border:1px solid #ddd;border-radius:4px;font:inherit; }
    .gt-pomo-progress { width:min(100%,320px);height:6px;overflow:hidden;border-radius:99px;background:#eceff3; }
    .gt-pomo-progress span { display:block;width:0;height:100%;border-radius:inherit;background:var(--blue);transition:width .25s linear; }
    .gt-pomo-rounds { color:#737c88;font-size:.74rem; }
    .gt-pomo-controls { display:flex;justify-content:center;gap:7px;flex-wrap:wrap; }
    .gt-pomo-controls .gt-timer-btn { min-width:88px;padding:8px 13px; }
    .gt-timer-btn.skip { color:#555; }

    /* ── Mini-games ── */
    .gp-games-nav { display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px; }
    .gp-game-pick,.gp-game-btn {
      padding:7px 12px;border:1px solid #ddd;border-radius:5px;background:#fff;
      color:#444;font:inherit;font-size:.78rem;font-weight:600;cursor:pointer;
    }
    .gp-game-pick:hover,.gp-game-btn:hover { background:#f5f5f5;border-color:#bbb; }
    .gp-game-pick.active { background:#333;border-color:#333;color:#fff; }
    .gp-game-panel { display:none; }
    .gp-game-panel.active { display:block; }
    .gp-panel#gp-panel-games { position:relative; }
    .gp-game-player-current { display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 12px;color:#58616b;font-size:.74rem; }
    .gp-game-player-current[hidden] { display:none; }
    .gp-game-player { display:grid;gap:11px;width:min(380px,100%);box-sizing:border-box;padding:18px;border:1px solid #d9dee4;border-radius:7px;background:#fff;box-shadow:0 12px 32px rgba(20,28,36,.2);text-align:left; }
    .gp-game-player-label { margin:0;color:#303943;font-size:.95rem;font-weight:650; }
    .gp-game-player-hint { margin:4px 0 0;color:#68717c;font-size:.76rem;line-height:1.45; }
    .gp-game-player-field { display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px; }
    .gp-game-player-field input { width:100%;min-width:0;box-sizing:border-box;height:36px;padding:0 10px;border:1px solid #cfd5dc;border-radius:4px;background:#fff;color:#343a40;font:inherit;font-size:.78rem; }
    .gp-game-player-field button { min-height:36px;padding:0 11px;border:1px solid #333;border-radius:4px;background:#333;color:#fff;font:inherit;font-size:.72rem;font-weight:600;cursor:pointer; }
    .gp-game-player-field button:hover { background:#111;border-color:#111; }
    .gp-game-player-choices { grid-template-columns:1fr 1fr; }
    #gp-game-offline { background:transparent;color:#333; }
    #gp-game-offline:hover { background:#eef0f3;color:#111;border-color:#333; }
    .gp-game-player-status { min-height:1em;margin:0;color:#9b3232;font-size:.72rem; }
    .gp-games-stage { position:relative;min-width:0; }
    .gp-game-lock { position:absolute;inset:0;z-index:10;display:grid;place-items:center;padding:18px;box-sizing:border-box;background:rgba(35,42,49,.34);backdrop-filter:blur(2px); }
    .gp-game-lock[hidden] { display:none; }
    .gp-leaderboard { margin:14px 0 0;padding:11px 12px;border:1px solid #e0e3e7;border-radius:5px;background:#fafbfc; }
    .gp-leaderboard-head { display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 7px; }
    .gp-leaderboard-head h3 { margin:0;color:#343a40;font-size:.82rem;font-weight:600; }
    .gp-leaderboard-game { color:#6f7984;font-size:.7rem; }
    .gp-leaderboard-list { display:grid;gap:4px;margin:0;padding:0;list-style:none; }
    .gp-leaderboard-row { display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;gap:8px;min-height:32px;padding:4px 7px;border-bottom:1px solid #e8ebee;color:#404a54;font-size:.74rem; }
    .gp-leaderboard-row:last-child { border-bottom:0; }
    .gp-leaderboard-rank { color:#87919b;font-variant-numeric:tabular-nums; }
    .gp-leaderboard-name { overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
    .gp-leaderboard-row { grid-template-columns:24px 28px minmax(0,1fr) auto !important; }
    .gp-lb-avatar { width:26px;height:26px;border-radius:50%;object-fit:cover;background:#dfe3e8;color:#4c5663;display:grid;place-items:center;font-size:.62rem;font-weight:700;overflow:hidden; }
    button.gp-leaderboard-name { all:unset;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;font-weight:600; }
    button.gp-leaderboard-name:hover { text-decoration:underline; }
    button.gp-leaderboard-name:focus-visible { outline:2px solid #315fbd;outline-offset:2px; }
    .gp-lb-profile-back { position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:rgba(0,0,0,.35); }
    .gp-lb-profile { width:min(340px,92%);box-sizing:border-box;padding:18px;border:1px solid var(--color-base02,#d2d6dc);border-radius:4px;background:var(--color-base01,#fff);color:var(--color-text,#2b3440);box-shadow:0 6px 24px rgba(0,0,0,.25); }
    .gp-lb-profile-top { display:flex;align-items:center;gap:12px;margin-bottom:10px; }
    .gp-lb-profile .gp-lb-avatar { width:56px;height:56px;font-size:1.1rem; }
    .gp-lb-profile h4 { margin:0;font-size:1rem; }
    .gp-lb-profile p { margin:4px 0 0;font-size:.82rem;line-height:1.45;white-space:pre-wrap;word-break:break-word; }
    .gp-lb-profile .gp-lb-badges { display:flex;flex-wrap:wrap;gap:4px;margin-top:6px; }
    .gp-lb-profile .gp-lb-badges span { padding:1px 7px;border-radius:3px;background:var(--color-accent,#315fbd);color:#fff;font-size:.68rem;font-weight:700; }
    .gp-lb-profile-actions { display:flex;justify-content:flex-end;margin-top:14px; }
    .gp-leaderboard-score { color:#303943;font-weight:650;font-variant-numeric:tabular-nums; }
    .gp-leaderboard-empty { margin:0;padding:8px 2px;color:#76808b;font-size:.72rem; }
    .gp-game-owner-check { margin:10px 0 0;color:#9b3232;font-size:.74rem; }
    .gp-game-admin { width:min(620px,calc(100vw - 32px));max-height:calc(100vh - 40px);margin:auto;padding:22px;border:1px solid #d6dce4;border-radius:14px;background:linear-gradient(145deg,#fff,#f6f8fb);box-shadow:0 20px 60px rgba(20,30,44,.3);overflow:auto; }
    .gp-game-admin[hidden],.gp-game-owner-check[hidden] { display:none; }
    .gp-game-admin::backdrop { background:rgba(22,30,42,.58);backdrop-filter:blur(3px); }
    .gp-game-admin-head { display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px; }
    .gp-game-admin h3 { margin:0;color:#273344;font-size:1.12rem;font-weight:750; }
    .gp-game-admin-close { width:34px;height:34px;border:1px solid #d7dde5;border-radius:8px;background:#fff;color:#5c6673;font:inherit;font-size:1.2rem;line-height:1;cursor:pointer; }
    .gp-game-admin-close:hover { background:#f0f3f6;color:#222; }
    .gp-game-admin-player-label { display:block;margin:10px 0 6px;color:#4f5c6b;font-size:.82rem;font-weight:650; }
    .gp-game-admin h4 { margin:22px 0 9px;padding-top:18px;border-top:1px solid #dfe4ea;color:#343a40;font-size:.95rem;font-weight:700; }
    .gp-game-admin p { margin:0 0 10px;color:#596575;font-size:.84rem;line-height:1.55; }
    .gp-game-admin-field { display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px; }
    .gp-game-admin-score-field { grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto; }
    .gp-game-admin-field input { width:100%;min-width:0;box-sizing:border-box;height:44px;padding:0 12px;border:1px solid #c6ced8;border-radius:7px;background:#fff;color:#343a40;font:inherit;font-size:.88rem; }
    .gp-game-admin-field button,.gp-game-admin-ban button { min-height:44px;padding:0 16px;border:1px solid #273344;border-radius:7px;background:#273344;color:#fff;font:inherit;font-size:.82rem;font-weight:650;cursor:pointer; }
    .gp-game-admin-field button:hover,.gp-game-admin-ban button:hover { background:#111;border-color:#111; }
    .gp-game-admin-field button:disabled,.gp-game-admin-ban button:disabled { cursor:wait;opacity:.55; }
    .gp-game-admin-status { min-height:1.2em;margin:12px 0 0!important;color:#596575!important;font-size:.82rem!important; }
    .gp-game-admin-bans { display:grid;gap:6px;margin:10px 0 0;padding:0;list-style:none; }
    .gp-game-admin-ban { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #e2e6eb;color:#404a54;font-size:.84rem; }
    .gp-game-admin-ban button { min-height:36px; }
    @media(max-width:520px) {
      .gp-game-player-field,.gp-game-admin-field { grid-template-columns:1fr; }
      .gp-game-player-field button { min-height:36px; }
      .gp-game-admin { width:calc(100vw - 20px);max-height:calc(100vh - 20px);padding:16px; }
      .gp-game-admin-score-field { grid-template-columns:1fr; }
      .gp-game-admin-field button { justify-self:start; }
    }
    .gp-theme-library { margin:14px 0 5px;padding:14px;border:1px solid #ded8cb;border-radius:8px;background:#fffdf8; }
    .gp-theme-library-title { margin:0 0 10px;color:#263246;font-size:.84rem;font-weight:700; }
    .gp-theme-share { display:grid;gap:6px;margin-top:10px; }
    .gp-theme-share-row { display:flex;gap:6px;align-items:center; }
    .gp-theme-share-row .gp-input { flex:1;min-width:0; }
    .gp-theme-grid { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px; }
    .gp-theme-option { display:grid;min-width:0;grid-template-columns:52px minmax(0,1fr);align-items:center;gap:9px;min-height:66px;padding:8px;border:1px solid #ded8cb;border-radius:7px;background:#fff;color:#263246;font:inherit;text-align:left;cursor:pointer;transition:border-color .15s ease,background .15s ease,box-shadow .15s ease,transform .15s ease; }
    .gp-theme-option:hover { transform:translateY(-1px);border-color:#9cafd1;box-shadow:0 3px 10px rgba(38,50,70,.08); }
    .gp-theme-option[aria-pressed="true"] { border-color:#315fbd;background:#f3f6fc;box-shadow:0 0 0 2px rgba(49,95,189,.16); }
    .gp-theme-option:focus-visible { outline:3px solid #91a9df;outline-offset:2px; }
    .gp-theme-preview { display:grid;width:52px;height:42px;overflow:hidden;grid-template-rows:12px 1fr;border:1px solid rgba(38,50,70,.12);border-radius:5px; }
    .gp-theme-preview-nav { display:block; }
    .gp-theme-preview-page { display:grid;place-items:center; }
    .gp-theme-preview-page span { font-size:17px;font-weight:700;line-height:1; }
    .gp-theme-copy { display:grid;min-width:0;gap:3px; }
    .gp-theme-name { overflow:hidden;font-size:.73rem;font-weight:700;text-overflow:ellipsis;white-space:nowrap; }
    .gp-theme-font { color:#6e6c63;font-size:.63rem; }
    .gp-records { margin:0 0 12px;padding:10px 12px;border:1px solid #e0e3e7;border-radius:8px;background:#fafbfc; }
    .gp-records-title { margin:0 0 7px;color:#343a40;font-size:.82rem;font-weight:600; }
    .gp-records-grid { display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px; }
    .gp-record { min-width:0;padding:7px 8px;border:1px solid #e4e7eb;border-radius:6px;background:#fff; }
    .gp-record-name { display:block;color:#68717c;font-size:.68rem; }
    .gp-record-score { display:block;overflow:hidden;margin-top:2px;color:#343a40;font-size:.83rem;font-weight:700;text-overflow:ellipsis;white-space:nowrap; }
    @media(max-width:520px) { .gp-theme-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }.gp-records-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    @media(max-width:380px) { .gp-theme-grid { grid-template-columns:1fr; } }
    .gp-game-help { margin:0 0 10px;color:#777;font-size:.76rem;line-height:1.5;text-align:center; }
    .gp-game-canvas { display:block;width:min(100%,360px);height:auto;margin:0 auto;border:1px solid #e3e3e3;border-radius:6px;touch-action:none; }
    .gp-snake-settings { display:flex;align-items:center;justify-content:center;gap:8px 14px;flex-wrap:wrap;margin:0 auto 10px;padding:8px 10px;border:1px solid #e3e3e3;border-radius:6px; }
    .gp-snake-settings[hidden] { display:none; }
    .gp-snake-settings legend { padding:0 5px;color:#68717c;font-size:.72rem;font-weight:600; }
    .gp-snake-settings label { display:flex;align-items:center;gap:6px;color:#555;font-size:.72rem; }
    .gp-snake-settings input[type="color"] { width:30px;height:26px;padding:2px;border:1px solid #d5d9de;border-radius:4px;background:#fff;cursor:pointer; }
    .gp-snake-speed { min-width:150px; }
    .gp-snake-speed input[type="range"] { width:90px;accent-color:#3c9b63; }
    .gp-snake-speed output { min-width:48px;color:#68717c; }
    .gp-snake-grid input[type="range"],.gp-flappy-speed input[type="range"] { width:90px;accent-color:#3c9b63; }
    .gp-snake-grid output,.gp-flappy-speed output { min-width:48px;color:#68717c; }
    .gp-flappy-settings input[type="color"] { width:30px;height:26px;padding:2px;border:1px solid #d5d9de;border-radius:4px;background:#fff;cursor:pointer; }
    .gp-flappy-canvas { cursor:pointer; }
    .gp-flappy-flap { min-width:90px; }
    #gp-tetris-canvas { width:min(100%,240px); }
    .gp-game-controls { display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px 0; }
    .gp-game-status { min-height:1.25em;margin:7px 0;color:#555;font-size:.78rem;text-align:center; }
    .gp-game-score { font-weight:700;color:#333; }
    .gp-game-touch { display:none;grid-template-columns:repeat(3,44px);gap:5px;justify-content:center;margin:8px auto; }
    .gp-game-touch button { width:44px;height:38px;border:1px solid #ddd;border-radius:5px;background:#fafafa;font-size:1rem;touch-action:manipulation; }
    .gp-game-touch button[data-dir="up"] { grid-column:2; }
    .gp-game-touch button[data-dir="left"] { grid-column:1;grid-row:2; }
    .gp-game-touch button[data-dir="down"] { grid-column:2;grid-row:2; }
    .gp-game-touch button[data-dir="right"] { grid-column:3;grid-row:2; }
    .gp-2048-board { display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:min(100%,320px);aspect-ratio:1;margin:10px auto;padding:6px;border-radius:5px;background:#c9c7be; }
    .gp-2048-tile { display:grid;min-width:0;place-items:center;border-radius:3px;background:#eeede6;color:#3f4650;font-size:clamp(1rem,5vw,1.55rem);font-weight:700; }
    .gp-2048-tile[data-value="0"] { color:transparent; }
    .gp-2048-tile[data-value="4"] { background:#e8e3d8; }
    .gp-2048-tile[data-value="8"] { background:#e7c99f;color:#fff; }
    .gp-2048-tile[data-value="16"] { background:#dea978;color:#fff; }
    .gp-2048-tile[data-value="32"],.gp-2048-tile[data-value="64"] { background:#d78468;color:#fff; }
    .gp-2048-tile[data-value="128"],.gp-2048-tile[data-value="256"],.gp-2048-tile[data-value="512"],.gp-2048-tile[data-value="1024"],.gp-2048-tile[data-value="2048"] { background:#d5b85d;color:#fff;font-size:clamp(.85rem,4vw,1.25rem); }
    .gp-memory-board { display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;width:min(100%,360px);margin:10px auto; }
    .gp-memory-card { display:grid;min-width:0;aspect-ratio:1;place-items:center;border:1px solid #d8dce2;border-radius:5px;background:#f3f4f5;color:#374151;font:inherit;font-size:clamp(1.15rem,5vw,1.7rem);cursor:pointer; }
    .gp-memory-card:hover { border-color:#aeb5bf;background:#eceff2; }
    .gp-memory-card.is-open,.gp-memory-card.is-matched { border-color:#c8d1dc;background:#fff; }
    .gp-memory-card.is-matched { color:#47664d; }
    .gp-memory-card:disabled { cursor:default; }
    @media (max-width:520px) { .gp-game-touch { display:grid; } }
  `;
  document.head.appendChild(s);
}

// Build the profile panel.
function gpBuild() {
  if (document.getElementById(GP_MOD_ID)) return;

  const bd = document.createElement("div");
  bd.id = "gg-yalsify-bd";
  bd.addEventListener("click", gpClose);
  document.body.appendChild(bd);

  const m = document.createElement("div");
  m.id = GP_MOD_ID;
  m.setAttribute("role", "dialog");
  m.setAttribute("aria-modal", "true");
  m.setAttribute("aria-label", "Yalsify");
  m.innerHTML = `
    <div class="gp-hd">
      <img class="gp-hd-logo" src="${chrome.runtime.getURL("icon_48.png")}" alt="Yalsify">
      <div class="gp-hd-title">Yalsify</div>
      <button class="gp-x" id="gp-x" aria-label="Sluiten">
        <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
          <line x1="1" y1="1" x2="8" y2="8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          <line x1="8" y1="1" x2="1" y2="8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      </button>
    </div>

    <div class="gp-tabs" role="tablist">
      <button class="gp-tab gp-active" data-tab="profiel" role="tab" aria-selected="true" >✏️ Aanpassen</button>
      <button class="gp-tab"           data-tab="calc"    role="tab" aria-selected="false">🧮 Rekenmachine</button>
      <button class="gp-tab"           data-tab="note"    role="tab" aria-selected="false">📝 Notitieblok</button>
      <button class="gp-tab"           data-tab="timer"   role="tab" aria-selected="false">⏱ Timer</button>
    </div>

    <div class="gp-body">

      <!-- ── Profiel tab ── -->
      <div class="gp-panel gp-show" id="gp-panel-profiel">
        <div class="gp-preview">
          <div id="gp-prev-av" class="gp-preview-av"></div>
          <div>
            <div class="gp-preview-name" id="gp-prev-name">...</div>
            <div class="gp-preview-lbl">Zo zie jij jezelf in Smartschool</div>
          </div>
        </div>

        <div class="gp-av-row">
          <div class="gp-av-wrap" id="gp-av-wrap">
            <div class="gp-av-ov">Wijzigen</div>
          </div>
          <div class="gp-av-info">
            <div class="gp-av-name" id="gp-av-name">Jouw naam</div>
            <div class="gp-av-sub">Klik op de foto of upload hieronder</div>
            <div class="gp-av-btns">
              <label class="gp-upload-lbl" for="gp-file">Foto uploaden</label>
              <button class="gp-rm-btn" id="gp-rm">Verwijderen</button>
            </div>
          </div>
        </div>
        <input type="file" id="gp-file" accept="image/*">

        <div class="gp-div"></div>

        <label class="gp-lbl" for="gp-name">Weergavenaam</label>
        <input class="gp-input" id="gp-name" type="text" placeholder="Jouw naam..." maxlength="60" autocomplete="off">
        <div class="gp-hint">Zo wordt jouw naam getoond in Smartschool.</div>

        <div class="gp-color-row">
          <div class="gp-color-field">
            <label class="gp-lbl" for="gp-nav-color">Navigatiekleur</label>
            <input class="gp-color-input" id="gp-nav-color" type="color" value="${GP_DEFAULT_NAV_COLOR}" aria-label="Navigatiekleur">
          </div>
          <div class="gp-color-field">
            <label class="gp-lbl" for="gp-page-color">Achtergrondkleur</label>
            <input class="gp-color-input" id="gp-page-color" type="color" value="#f6f7f8" aria-label="Achtergrondkleur">
          </div>
        </div>
        <section class="gp-theme-library" aria-labelledby="gp-theme-library-title">
          <h3 class="gp-theme-library-title" id="gp-theme-library-title">Thema-bibliotheek</h3>
          <div class="gp-theme-grid"></div>
          <div class="gp-theme-share">
            <div class="gp-theme-share-row">
              <button class="gp-rm-btn" id="gp-theme-share" type="button">Mijn thema delen (link kopiëren)</button>
            </div>
            <div class="gp-theme-share-row">
              <input class="gp-input" id="gp-theme-import" type="text" placeholder="Plak hier een themalink van iemand anders" aria-label="Themalink">
              <button class="gp-rm-btn" id="gp-theme-apply" type="button">Toepassen</button>
            </div>
            <div class="gp-hint" id="gp-theme-share-msg" aria-live="polite">Een themalink bevat je navigatiekleur, achtergrondkleur en lettertype.</div>
          </div>
          <div class="gp-hint">Kies een thema of stel zelf kleuren en lettertype in. Klik daarna op Opslaan.</div>
        </section>
        <div class="gp-font-field">
          <label class="gp-lbl" for="gp-font-family">Lettertype van Smartschool</label>
          <select class="gp-font-select" id="gp-font-family">
            <option value="system">Systeemstandaard</option>
            <option value="arial">Arial</option>
            <option value="georgia">Georgia</option>
            <option value="verdana">Verdana</option>
            <option value="trebuchet">Trebuchet MS</option>
            <option value="times">Times New Roman</option>
            <option value="monospace">Courier New</option>
          </select>
          <p class="gp-font-preview" id="gp-font-preview">Voorbeeld: zo ziet tekst eruit op Smartschool.</p>
        </div>

        <section class="gp-tool-settings" aria-labelledby="gp-tool-settings-title">
          <h3 class="gp-nav-settings-title" id="gp-tool-settings-title">Yalsify-menu aanpassen</h3>
          <p class="gp-nav-settings-hint">Zet tools aan of uit en sleep ze in de gewenste volgorde.</p>
          <ol class="gp-tool-order" id="gp-tool-order">
            ${GP_ITEMS.map(
              (item) => `
              <li class="gp-tool-order-row" data-gp-menu-item="${item.tab}" draggable="true">
                <span class="gp-tool-drag" aria-hidden="true" title="Sleep om te verplaatsen">⠿</span>
                <label><input type="checkbox" data-gp-menu-toggle="${item.tab}" checked> ${item.label}</label>
              </li>`
            ).join("")}
          </ol>
          <label class="gp-nav-option"><input id="gp-home-summary-visible" type="checkbox"> Toon de Yalsify-samenvatting op de startpagina</label>
          <h3 class="gp-nav-settings-title" style="margin-top:12px">Onderdelen van de samenvatting</h3>
          <p class="gp-nav-settings-hint">Sleep onderdelen om ze te verplaatsen. Vink uit wat je wilt verbergen.</p>
          <ol class="gp-tool-order" id="gp-home-widget-order">
            ${GP_HOME_WIDGETS.map((widget) => `<li class="gp-tool-order-row" data-gp-home-widget-pref="${widget.id}" draggable="true"><span class="gp-tool-drag" aria-hidden="true" title="Sleep om te verplaatsen">⠿</span><label><input type="checkbox" data-gp-home-widget-toggle="${widget.id}" checked> ${widget.label}</label></li>`).join("")}
          </ol>
        </section>
        <section class="gp-tool-settings" aria-labelledby="gp-shortcut-settings-title">
          <h3 class="gp-nav-settings-title" id="gp-shortcut-settings-title">Sneltoetsen</h3>
          <p class="gp-nav-settings-hint">Klik op een sneltoets en druk daarna je nieuwe combinatie in. Gebruik minstens Ctrl, Alt of Shift. Sla daarna je aanpassingen op.</p>
          <div class="gp-shortcut-list">
            ${Object.entries(GP_SHORTCUT_LABELS)
              .map(
                ([action, label]) =>
                  `<div class="gp-shortcut-row"><span>${label}</span><button type="button" class="gp-shortcut-set" data-gp-shortcut-set="${action}">Instellen</button></div>`
              )
              .join("")}
          </div>
        </section>
        <section class="gp-tool-settings" aria-labelledby="gp-backup-title">
          <h3 class="gp-nav-settings-title" id="gp-backup-title">Back-up en herstel</h3>
          <p class="gp-nav-settings-hint">Bewaar je Yalsify-instellingen als bestand en zet ze op een ander apparaat terug. Chat-aanmeldgegevens worden nooit meegenomen.</p>
          <div class="gp-av-btns">
            <button class="gp-rm-btn" id="gp-backup-export" type="button">Back-up exporteren</button>
            <button class="gp-rm-btn" id="gp-backup-import-btn" type="button">Back-up importeren</button>
            <input id="gp-backup-import" type="file" accept="application/json,.json" hidden>
          </div>
          <div class="gp-hint" id="gp-backup-status" aria-live="polite"></div>
        </section>
        <section class="gp-nav-settings" aria-labelledby="gp-nav-settings-title">
          <h3 class="gp-nav-settings-title" id="gp-nav-settings-title">Navigatie aanpassen</h3>
          <div class="gp-nav-control-group">
            <h4 class="gp-nav-control-title">Yalsify-knop</h4>
            <label class="gp-nav-option gp-nav-rename-option" for="gp-menu-title">Naam van het Yalsify-menu
              <input id="gp-menu-title" type="text" maxlength="40" placeholder="Yalsify" autocomplete="off">
            </label>
            <label class="gp-nav-option gp-nav-rename-option" for="gp-tab-title">Naam van het Smartschool-tabblad
              <input id="gp-tab-title" type="text" maxlength="60" placeholder="Standaardtitel van Smartschool" autocomplete="off">
            </label>
            <div class="gp-nav-select-field">
              <label for="gp-yalsify-position">Plaats in de topbar</label>
              <select id="gp-yalsify-position">
                <option value="start">Begin van de balk</option>
                ${GP_NAV_PREFERENCES.map((item) => `<option value="${item.id}">Na ${item.label}</option>`).join("")}
                <option value="end">Einde van de balk</option>
              </select>
            </div>
          </div>
          <div class="gp-nav-control-group">
            <h4 class="gp-nav-control-title">Tabbladicoon</h4>
            <label class="gp-nav-option"><input id="gp-yalsify-favicon" type="checkbox"> Gebruik het Yalsify-logo als Smartschool-tabbladicoon</label>
            <p class="gp-nav-control-hint">Een eigen favicon heeft voorrang op het Yalsify-logo. PNG, JPG of WebP tot 2 MB; de afbeelding wordt verkleind naar 64 × 64 pixels.</p>
            <div class="gp-favicon-actions">
              <button id="gp-yalsify-favicon-upload" type="button">Eigen favicon uploaden</button>
              <button id="gp-yalsify-favicon-remove" type="button" hidden>Eigen favicon verwijderen</button>
              <img id="gp-yalsify-favicon-preview" alt="" hidden>
              <span class="gp-favicon-status" id="gp-yalsify-favicon-status" role="status" aria-live="polite">Geen eigen favicon</span>
              <input id="gp-yalsify-favicon-file" type="file" accept="image/png,image/jpeg,image/webp" hidden>
            </div>
            <p class="gp-nav-control-hint">Klik op Opslaan om de keuze toe te passen.</p>
          </div>
          <div class="gp-nav-control-group">
            <h4 class="gp-nav-control-title">Namen van topbar-items</h4>
            <p class="gp-nav-control-hint">Deze namen wijzigen alleen de hoofdknoppen; items in uitklapmenu's blijven ongewijzigd.</p>
            <div class="gp-nav-options" aria-label="Namen van navigatie-items">
              ${GP_NAV_PREFERENCES.map(
                (item) => `<label class="gp-nav-option gp-nav-rename-option">${item.label}<input type="text" data-gp-rename-nav="${item.id}" maxlength="40" placeholder="Standaard: ${item.label}" autocomplete="off"></label>`
              ).join("")}
            </div>
          </div>
          <div class="gp-nav-control-group">
            <h4 class="gp-nav-control-title">Zichtbaarheid en weergave</h4>
            <div class="gp-nav-compact" role="group" aria-label="Compacte navigatiepictogrammen">
              ${GP_COMPACT_NAV_ITEMS.map(
                (item) => `
                <div class="gp-nav-icon-row">
                  <label class="gp-nav-icon-option">
                    <input type="checkbox" data-gp-compact-nav="${item.id}">
                    <span class="gp-nav-icon-preview" data-gp-nav-icon-preview="${item.id}" aria-hidden="true">${GP_NAV_ICONS[item.id]}</span>
                    Compact pictogram voor ${item.label}
                  </label>
                  <button class="gp-nav-icon-open" type="button" data-gp-nav-icon-open="${item.id}">Icoon kiezen</button>
                </div>
              `
              ).join("")}
            </div>
            <div class="gp-nav-options">
              ${GP_NAV_PREFERENCES.map(
                (item) => `
                <label class="gp-nav-option">
                  <input type="checkbox" data-gp-hide-nav="${item.id}">
                  Verberg ${item.label}
                </label>
              `
              ).join("")}
            </div>
          </div>
        </section>

        <div class="gp-background">
          <div class="gp-bg-title">
            <label class="gp-lbl" for="gp-bg-file">Achtergrondfoto</label>
            <span class="gp-beta-badge" title="Deze functie is nog in ontwikkeling">BETA</span>
          </div>
          <div class="gp-bg-actions">
            <label class="gp-bg-upload" for="gp-bg-file">Afbeelding kiezen</label>
            <button class="gp-bg-remove" id="gp-bg-remove" type="button">Verwijderen</button>
            <span class="gp-bg-name" id="gp-bg-name">Geen afbeelding gekozen</span>
          </div>
          <input type="file" id="gp-bg-file" accept="image/*">
          <div class="gp-bg-hint">Deze afbeelding wordt als achtergrond op Smartschool gebruikt.</div>
        </div>

        <div style="height:18px"></div>
      </div>

      <!-- ── Calculator tab ── -->
      <div class="gp-panel" id="gp-panel-calc">
        <div class="gt-calc">
          <div class="gt-calc-display">
            <div class="gt-calc-expr" id="gt-expr"></div>
            <div class="gt-calc-val"  id="gt-val">0</div>
          </div>
          <div class="gt-calc-grid" id="gt-calc-grid"></div>
        </div>
      </div>

      <!-- ── Notepad tab ── -->
      <div class="gp-panel" id="gp-panel-note">
        <div class="gt-note-toolbar">
          <button class="gt-note-btn" id="gt-note-clear">Wissen</button>
          <button class="gt-note-btn save" id="gt-note-save">Opslaan</button>
        </div>
        <textarea class="gt-note-area" id="gt-note" placeholder="Schrijf hier je notities…" spellcheck="true"></textarea>
        <div class="gt-note-status" id="gt-note-status"></div>
      </div>

      <!-- Rapport -->
      <div class="gp-panel" id="gp-panel-rapport">
        <div class="gp-rep-bar">
          <label class="gp-rep-field"><span>Naam op het rapport</span><input class="gp-input" id="gp-rep-name" type="text" maxlength="40" placeholder="Optioneel"></label>
          <label class="gp-rep-field"><span>Periode</span><select class="gp-input" id="gp-rep-period"><option value="">Alle periodes</option></select></label>
          <div class="gp-rep-actions">
            <button type="button" class="gt-note-btn" id="gp-rep-refresh">Vernieuwen</button>
            <button type="button" class="gt-note-btn save" id="gp-rep-pdf" disabled>Downloaden als PDF</button>
          </div>
        </div>
        <div class="gp-rep-status" id="gp-rep-status" role="status"></div>
        <div class="gp-rep-pages" id="gp-rep-pages"></div>
      </div>

      <!-- Flashcards -->
      <div class="gp-panel" id="gp-panel-flashcards">
        <section class="gp-flash-create" aria-labelledby="gp-flash-create-title">
          <h3 id="gp-flash-create-title">Nieuwe kaart</h3>
          <label class="gp-lbl" for="gp-flash-deck">Vak of stapel</label>
          <input class="gp-input" id="gp-flash-deck" type="text" maxlength="50" placeholder="Bijvoorbeeld: Biologie">
          <label class="gp-lbl" for="gp-flash-front">Voorkant · vraag of begrip</label>
          <textarea class="gt-note-area gp-flash-text" id="gp-flash-front" maxlength="1000" placeholder="Wat wil je onthouden?"></textarea>
          <label class="gp-lbl" for="gp-flash-back">Achterkant · antwoord</label>
          <textarea class="gt-note-area gp-flash-text" id="gp-flash-back" maxlength="2000" placeholder="Typ het antwoord of de uitleg…"></textarea>
          <button class="gp-flash-primary" id="gp-flash-add" type="button">Kaart toevoegen</button>
          <p class="gp-flash-status" id="gp-flash-status" aria-live="polite"></p>
        </section>
        <section class="gp-flash-study" aria-label="Flashcards oefenen">
          <div class="gp-flash-study-head"><div><strong>Oefenen</strong><span id="gp-flash-count">0 kaarten</span></div><button class="gt-note-btn save" id="gp-flash-start" type="button">Start oefenen</button></div>
          <article class="gp-flash-card" id="gp-flash-card" hidden>
            <span class="gp-flash-deck-label" id="gp-flash-current-deck"></span>
            <div class="gp-flash-face" id="gp-flash-face" aria-live="polite"></div>
            <button class="gt-note-btn" id="gp-flash-reveal" type="button">Toon antwoord</button>
            <div class="gp-flash-rating" id="gp-flash-rating" hidden><button class="gt-note-btn" id="gp-flash-again" type="button">Nog oefenen</button><button class="gt-note-btn save" id="gp-flash-known" type="button">Gekend</button></div>
            <span class="gp-flash-progress" id="gp-flash-progress"></span>
          </article>
          <p class="gp-flash-empty" id="gp-flash-empty">Maak eerst een kaart om te beginnen.</p>
        </section>
        <section class="gp-flash-library"><h3>Mijn kaarten</h3><ul id="gp-flash-list" class="gp-flash-list"></ul></section>
      </div>

      <!-- ── Timer tab ── -->
      <div class="gp-panel" id="gp-panel-timer">
        <div class="gt-timer">
          <div class="gt-timer-label" id="gt-pomo-mode" aria-live="polite">Focusblok · 1/4</div>
          <div class="gt-timer-display" id="gt-pomo-disp">25:00</div>
          <div class="gt-pomo-progress" role="progressbar" aria-label="Voortgang van de Pomodoro-fase" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="gt-pomo-progress-fill"></span></div>
          <div class="gt-pomo-rounds" id="gt-pomo-rounds">0 focusblokken voltooid</div>
          <div class="gt-pomo-controls"><button class="gt-timer-btn start" id="gt-pomo-toggle" type="button">Start</button><button class="gt-timer-btn skip" id="gt-pomo-skip" type="button">Volgende fase</button><button class="gt-timer-btn reset" id="gt-pomo-reset" type="button">Reset</button></div>
          <details class="gt-pomo-settings"><summary>Pomodoro-instellingen</summary><label>Focus (min) <input id="gt-pomo-focus" type="number" min="1" max="180" value="25"></label><label>Korte pauze (min) <input id="gt-pomo-short" type="number" min="1" max="60" value="5"></label><label>Lange pauze (min) <input id="gt-pomo-long" type="number" min="1" max="90" value="15"></label></details>
          <div class="gt-timer-label" id="gt-pomo-status" aria-live="polite"></div>
          <details class="gt-pomo-settings"><summary>Gewone timer</summary>
          <div class="gt-timer-display" id="gt-timer-disp">00:05:00</div>
          <div class="gt-timer-inputs">
            <div class="gt-timer-field">
              <label for="gt-t-h">Uur</label>
              <input class="gt-timer-input" id="gt-t-h" type="number" min="0" max="23" value="0">
            </div>
            <span class="gt-timer-sep">:</span>
            <div class="gt-timer-field">
              <label for="gt-t-m">Min</label>
              <input class="gt-timer-input" id="gt-t-m" type="number" min="0" max="59" value="5">
            </div>
            <span class="gt-timer-sep">:</span>
            <div class="gt-timer-field">
              <label for="gt-t-s">Sec</label>
              <input class="gt-timer-input" id="gt-t-s" type="number" min="0" max="59" value="0">
            </div>
          </div>
          <div class="gt-timer-btns">
            <button class="gt-timer-btn start" id="gt-timer-start">Start</button>
            <button class="gt-timer-btn reset" id="gt-timer-reset">Reset</button>
          </div>
          <div class="gt-timer-label" id="gt-timer-lbl"></div>
          </details>
        </div>
      </div>

      <!-- ── Mini-games ── -->
      <div class="gp-panel" id="gp-panel-games">
        <div class="gp-game-player-current" id="gp-game-player-current" hidden>
          <span id="gp-game-player-current-name"></span>
          <button class="gp-game-btn" id="gp-game-player-edit" type="button">Account wisselen</button>
        </div>
        <section class="gp-records" aria-label="Persoonlijke highscores">
          <h3 class="gp-records-title">Jouw persoonlijke records</h3>
          <div class="gp-records-grid">
            <div class="gp-record"><span class="gp-record-name">Snake</span><strong class="gp-record-score" data-gp-record="snake">Laden…</strong></div>
            <div class="gp-record"><span class="gp-record-name">Flappy Bird</span><strong class="gp-record-score" data-gp-record="flappy-bird">Laden…</strong></div>
            <div class="gp-record"><span class="gp-record-name">Tetris</span><strong class="gp-record-score" data-gp-record="tetris">Laden…</strong></div>
            <div class="gp-record"><span class="gp-record-name">2048</span><strong class="gp-record-score" data-gp-record="2048">Laden…</strong></div>
            <div class="gp-record"><span class="gp-record-name">Memory · minste pogingen</span><strong class="gp-record-score" data-gp-record="memory">Laden…</strong></div>
          </div>
        </section>
        <div class="gp-games-stage" id="gp-games-stage">
        <div class="gp-games-nav" role="tablist" aria-label="Kies een minigame">
          <button class="gp-game-pick active" type="button" data-gp-game="snake" role="tab" aria-selected="true">Snake</button>
          <button class="gp-game-pick" type="button" data-gp-game="flappy-bird" role="tab" aria-selected="false">Flappy Bird</button>
          <button class="gp-game-pick" type="button" data-gp-game="tetris" role="tab" aria-selected="false">Tetris</button>
          <button class="gp-game-pick" type="button" data-gp-game="2048" role="tab" aria-selected="false">2048</button>
          <button class="gp-game-pick" type="button" data-gp-game="memory" role="tab" aria-selected="false">Memory</button>
        </div>
        <section class="gp-game-panel active" data-gp-game-panel="snake" aria-label="Snake">
          <p class="gp-game-help">Gebruik de pijltjestoetsen (of de knoppen op je telefoon). Eet de stippen en raak jezelf niet.</p>
          <canvas class="gp-game-canvas" id="gp-snake-canvas" width="360" height="360" aria-label="Snake speelveld"></canvas>
          <div class="gp-game-status" id="gp-snake-status" aria-live="polite">Score: <span class="gp-game-score">0</span> · Druk op Start</div>
          <div class="gp-game-controls">
            <button class="gp-game-btn" type="button" id="gp-snake-start">Start</button>
            <button class="gp-game-btn" type="button" id="gp-snake-reset">Opnieuw</button>
            <button class="gp-game-btn" type="button" id="gp-snake-settings-toggle" aria-expanded="false" aria-controls="gp-snake-settings">Instellingen</button>
          </div>
          <fieldset class="gp-snake-settings" id="gp-snake-settings" disabled hidden>
            <legend>Snake-instellingen</legend>
            <label>Slang <input type="color" data-snake-setting="snakeColor" value="#62bd7d" aria-label="Slangkleur"></label>
            <label>Eten <input type="color" data-snake-setting="foodColor" value="#ef6a35" aria-label="Kleur van het eten"></label>
            <label>Speelveld <input type="color" data-snake-setting="boardColor" value="#f5f7f8" aria-label="Achtergrondkleur van het speelveld"></label>
            <label class="gp-snake-speed">Snelheid <input type="range" min="1" max="5" step="1" data-snake-setting="speed" value="3" aria-label="Snake-snelheid"><output id="gp-snake-speed-label">Normaal</output></label>
            <label class="gp-snake-grid">Grid <input type="range" min="10" max="30" step="1" data-snake-setting="gridSize" value="18" aria-label="Grootte van het Snake-grid"><output id="gp-snake-grid-label">18 × 18</output></label>
          </fieldset>
          <div class="gp-game-touch" data-touch-game="snake" aria-label="Snake bediening">
            <button type="button" data-dir="up" aria-label="Omhoog">▲</button><button type="button" data-dir="left" aria-label="Links">◀</button><button type="button" data-dir="down" aria-label="Omlaag">▼</button><button type="button" data-dir="right" aria-label="Rechts">▶</button>
          </div>
        </section>
        <section class="gp-game-panel" data-gp-game-panel="flappy-bird" aria-label="Flappy Bird">
          <p class="gp-game-help">Druk op spatie, ↑ of tik om het bolletje door de openingen tussen de streepjes te springen.</p>
          <canvas class="gp-game-canvas gp-flappy-canvas" id="gp-flappy-canvas" width="360" height="360" aria-label="Flappy Bird speelveld" aria-keyshortcuts="Space ArrowUp"></canvas>
          <div class="gp-game-status" id="gp-flappy-status" aria-live="polite">Score: 0 · Druk op Start</div>
          <div class="gp-game-controls">
            <button class="gp-game-btn" type="button" id="gp-flappy-start">Start</button>
            <button class="gp-game-btn gp-flappy-flap" type="button" id="gp-flappy-flap">Flap</button>
            <button class="gp-game-btn" type="button" id="gp-flappy-reset">Opnieuw</button>
            <button class="gp-game-btn" type="button" id="gp-flappy-settings-toggle" aria-expanded="false" aria-controls="gp-flappy-settings">Instellingen</button>
          </div>
          <fieldset class="gp-snake-settings gp-flappy-settings" id="gp-flappy-settings" disabled hidden>
            <legend>Flappy Bird-instellingen</legend>
            <label>Bolletje <input type="color" data-flappy-setting="birdColor" value="#ffcc33" aria-label="Kleur van het bolletje"></label>
            <label>Streepjes <input type="color" data-flappy-setting="pipeColor" value="#62bd7d" aria-label="Kleur van de streepjes"></label>
            <label>Speelveld <input type="color" data-flappy-setting="boardColor" value="#b9e8f5" aria-label="Achtergrondkleur van het speelveld"></label>
            <label class="gp-flappy-speed">Snelheid <input type="range" min="1" max="5" step="1" data-flappy-setting="speed" value="3" aria-label="Flappy Bird-snelheid"><output id="gp-flappy-speed-label">Normaal</output></label>
          </fieldset>
        </section>
        <section class="gp-game-panel" data-gp-game-panel="tetris" aria-label="Tetris">
          <p class="gp-game-help">← → bewegen · ↑ draaien · ↓ sneller · spatie = laten vallen</p>
          <canvas class="gp-game-canvas" id="gp-tetris-canvas" width="240" height="400" aria-label="Tetris speelveld"></canvas>
          <div class="gp-game-status" id="gp-tetris-status" aria-live="polite">Score: <span class="gp-game-score">0</span> · Druk op Start</div>
          <div class="gp-game-controls"><button class="gp-game-btn" type="button" id="gp-tetris-start">Start</button><button class="gp-game-btn" type="button" id="gp-tetris-reset">Opnieuw</button></div>
        </section>
        <section class="gp-game-panel" data-gp-game-panel="2048" aria-label="2048">
          <p class="gp-game-help">Schuif de vakjes met de pijltjestoetsen. Gelijke getallen vormen samen een groter getal.</p>
          <div class="gp-2048-board" id="gp-2048-board" role="grid" aria-label="2048 speelveld"></div>
          <div class="gp-game-status" id="gp-2048-status" aria-live="polite">Score: 0</div>
          <div class="gp-game-controls"><button class="gp-game-btn" type="button" id="gp-2048-reset">Nieuw spel</button></div>
          <div class="gp-game-touch gp-2048-touch" data-touch-game="2048" aria-label="2048 bediening">
            <button type="button" data-dir="up" aria-label="Omhoog">▲</button><button type="button" data-dir="left" aria-label="Links">◀</button><button type="button" data-dir="down" aria-label="Omlaag">▼</button><button type="button" data-dir="right" aria-label="Rechts">▶</button>
          </div>
        </section>
        <section class="gp-game-panel" data-gp-game-panel="memory" aria-label="Memory">
          <p class="gp-game-help">Zoek alle paren. Kies twee kaarten om ze om te draaien.</p>
          <div class="gp-memory-board" id="gp-memory-board" role="grid" aria-label="Memory speelveld"></div>
          <div class="gp-game-status" id="gp-memory-status" aria-live="polite">Pogingen: 0</div>
          <div class="gp-game-controls"><button class="gp-game-btn" type="button" id="gp-memory-reset">Nieuw spel</button></div>
        </section>
        <div class="gp-game-lock" id="gp-game-lock">
          <section class="gp-game-player" role="dialog" aria-modal="true" aria-labelledby="gp-game-player-title">
            <div><h3 class="gp-game-player-label" id="gp-game-player-title">Log in om te spelen</h3><p class="gp-game-player-hint">Met je Google-account komen je scores op het gedeelde scorebord. Liever geen account? Speel dan offline: je score wordt niet bewaard.</p></div>
            <div class="gp-game-player-field gp-game-player-choices"><button id="gp-game-google-login" type="button">Inloggen met Google</button><button id="gp-game-offline" type="button">Offline spelen</button></div>
            <p class="gp-game-player-status" id="gp-game-player-status" role="status" aria-live="polite">Kies hoe je wilt spelen.</p>
          </section>
        </div>
        </div>
        <section class="gp-leaderboard" aria-labelledby="gp-leaderboard-title">
          <header class="gp-leaderboard-head"><h3 id="gp-leaderboard-title">Scorebord</h3><span class="gp-leaderboard-game" id="gp-leaderboard-game">Snake</span></header>
          <ol class="gp-leaderboard-list" id="gp-leaderboard-list"></ol>
        </section>
        <p class="gp-game-owner-check" id="gp-game-owner-check" role="status" aria-live="polite" hidden></p>
        <button class="gp-game-btn gp-game-admin-open" id="gp-game-admin-open" type="button" hidden>Ownerbeheer</button>
        <dialog class="gp-game-admin" id="gp-game-admin" aria-labelledby="gp-game-admin-title" hidden>
          <header class="gp-game-admin-head">
            <h3 id="gp-game-admin-title">Minigames beheren</h3>
            <button class="gp-game-admin-close" id="gp-game-admin-close" type="button" aria-label="Beheer sluiten">&times;</button>
          </header>
          <p>Pas de score van een speler voor <strong id="gp-game-admin-game">Snake</strong> aan. Druk na het invullen van een naam op Enter om de huidige score te laden. Een blokkade geldt voor die spelersnaam in alle minigames.</p>
          <label class="gp-game-admin-player-label" for="gp-game-admin-target-name">Spelersnaam</label>
          <div class="gp-game-admin-field gp-game-admin-score-field">
            <input id="gp-game-admin-target-name" type="text" maxlength="20" placeholder="Spelersnaam" aria-label="Spelersnaam waarvan je de score aanpast">
            <input id="gp-game-admin-score" type="number" min="0" max="1000000000" step="1" aria-label="Nieuwe score">
            <button id="gp-game-admin-score-save" type="button">Score opslaan</button>
          </div>
          <p class="gp-game-admin-status" id="gp-game-admin-status" role="status" aria-live="polite"></p>
          <h4>Speler blokkeren voor alle minigames</h4>
          <div class="gp-game-admin-field">
            <input id="gp-game-admin-ban-name" type="text" maxlength="20" placeholder="Spelersnaam" aria-label="Spelersnaam blokkeren">
            <button id="gp-game-admin-ban" type="button">Blokkeren</button>
          </div>
          <ul class="gp-game-admin-bans" id="gp-game-admin-bans" aria-label="Geblokkeerde spelers"></ul>
        </dialog>
      </div>

      <div class="gp-panel" id="gp-panel-assistant">
        <section class="gp-assistant" aria-label="AI-chat">
          <header class="gp-assistant-header"><strong>AI-chat</strong><button class="gp-assistant-new" id="gp-assistant-new" type="button">Nieuw gesprek</button></header>
          <p class="gp-assistant-note">Je sleutel staat lokaal opgeslagen, niet versleuteld. Berichten gaan naar de gekozen provider; gebruik kan kosten geven.</p>
          <details class="gp-assistant-key" id="gp-assistant-key-settings">
            <summary id="gp-assistant-key-summary">AI-instellingen</summary>
            <div class="gp-assistant-key-body">
              <label for="gp-assistant-provider">AI-provider</label>
              <select id="gp-assistant-provider" aria-label="Kies AI-provider">
                <option value="gemini">Gemini</option>
                <option value="groq">Groq</option>
              </select>
              <a class="gp-assistant-provider-link" id="gp-assistant-provider-link" target="_blank" rel="noopener noreferrer">API-sleutel ophalen</a>
              <label id="gp-assistant-key-label" for="gp-assistant-key">Gemini API-sleutel</label>
              <div class="gp-assistant-key-row">
                <input id="gp-assistant-key" type="password" autocomplete="new-password" placeholder="API-sleutel" spellcheck="false" aria-label="API-sleutel">
                <button id="gp-assistant-key-save" type="button">Opslaan</button>
                <button id="gp-assistant-key-remove" type="button" hidden>Verwijderen</button>
              </div>
              <label for="gp-assistant-model">Model-ID (optioneel)</label>
              <input class="gp-assistant-key-model" id="gp-assistant-model" type="text" placeholder="Automatisch kiezen" autocomplete="off" spellcheck="false">
            </div>
          </details>
          <dialog class="gp-assistant-setup" id="gp-assistant-setup">
            <form id="gp-assistant-setup-form">
              <h2>Welkom bij AI-chat</h2>
              <p>Kies een AI-provider en voeg je API-sleutel toe. Je sleutel wordt lokaal op dit apparaat opgeslagen.</p>
              <label for="gp-assistant-setup-provider">Kies je AI</label>
              <select id="gp-assistant-setup-provider">
                <option value="gemini">Gemini</option>
                <option value="groq">Groq</option>
              </select>
              <a class="gp-assistant-provider-link" id="gp-assistant-setup-link" target="_blank" rel="noopener noreferrer">API-sleutel ophalen</a>
              <label for="gp-assistant-setup-key">API-sleutel</label>
              <input id="gp-assistant-setup-key" type="password" autocomplete="new-password" placeholder="Plak hier je API-sleutel" spellcheck="false" required>
              <p class="gp-assistant-setup-status" id="gp-assistant-setup-status" role="status"></p>
              <div class="gp-assistant-setup-actions">
                <button id="gp-assistant-setup-cancel" type="button">Later</button>
                <button type="submit">Opslaan en starten</button>
              </div>
            </form>
          </dialog>
          <p class="gp-assistant-key-status" id="gp-assistant-key-status" role="status"></p>
          <ol class="gp-assistant-messages" id="gp-assistant-messages" aria-live="polite"></ol>
          <form class="gp-assistant-compose" id="gp-assistant-form">
              <textarea id="gp-assistant-input" maxlength="1600" rows="2" placeholder="Stel je vraag…" aria-label="Bericht aan de AI-chat" required disabled></textarea>
              <button type="submit" id="gp-assistant-send" disabled>Sturen</button>
          </form>
          <p class="gp-assistant-status" id="gp-assistant-status" role="status"></p>
        </section>
      </div>

    </div><!-- /.gp-body -->

    <div class="gp-ft" id="gp-ft">
      <button class="gp-reset" id="gp-reset-btn" type="button">Standaard herstellen</button>
      <button class="gp-cancel" id="gp-cancel">Annuleren</button>
      <button class="gp-save"   id="gp-save-btn">Opslaan</button>
    </div>
  `;
  document.body.appendChild(m);

  // Close buttons
  m.querySelector("#gp-x").addEventListener("click", gpClose);
  m.querySelector("#gp-cancel").addEventListener("click", gpClose);
  m.querySelector("#gp-save-btn").addEventListener("click", gpSave);
  m.querySelector("#gp-reset-btn").addEventListener("click", gpReset);
  const gameAdminDialog = m.querySelector("#gp-game-admin");
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || gameAdminDialog?.open || m.querySelector("#gp-assistant-setup")?.open) return;
    gpClose();
  });

  // Tab switching
  m.querySelectorAll(".gp-tab").forEach((tab) => {
    tab.addEventListener("click", () => gpSelectTab(m, tab.dataset.tab));
  });

  // Profile tab wiring
  m.querySelector("#gp-av-wrap").addEventListener("click", () =>
    m.querySelector("#gp-file").click()
  );
  m.querySelector("#gp-file").addEventListener("change", gpOnFile);
  m.querySelector("#gp-bg-file").addEventListener("change", gpOnBackgroundFile);
  m.querySelector("#gp-yalsify-favicon-upload").addEventListener("click", () =>
    m.querySelector("#gp-yalsify-favicon-file").click()
  );
  m.querySelector("#gp-yalsify-favicon-file").addEventListener("change", gpOnFaviconFile);
  m.querySelector("#gp-yalsify-favicon-remove").addEventListener("click", () => {
    gpDraftFavicon = "";
    gpUpdateFaviconPreview();
  });
  m.querySelector("#gp-bg-remove").addEventListener("click", () => {
    gpDraftBackground = "";
    gpUpdateBackgroundLabel();
  });
  m.querySelector("#gp-rm").addEventListener("click", () => {
    gpDraftPhoto = "";
    gpRefresh();
  });
  m.querySelector("#gp-name").addEventListener("input", gpRefresh);
  m.querySelector("#gp-font-family").addEventListener("change", gpUpdateFontPreview);
  gpWireMenuOrder();
  gpWireHomeWidgetOrder();
  gpWireShortcuts();

  // Tools wiring
  gpBuildCalc(m);
  gpBuildNote(m);
  gpBuildFlashcards(m);
  gpBuildReport(m);
  gpBuildTimer(m);
  gpBuildGames(m);
  gpWireAssistant(m);
  gpWireThemeLibrary(m);
  gpWireNavIconPicker(m);
  gpWireBackup(m);
}

function gpRenderAssistantMessages() {
  const list = document.getElementById("gp-assistant-messages");
  if (!list) return;
  list.replaceChildren();
  if (!gpAssistantMessages.length) {
    const welcome = document.createElement("li");
    welcome.className = "gp-assistant-message";
    welcome.textContent = "Hoi! Waar kan ik je mee helpen?";
    list.appendChild(welcome);
  }
  gpAssistantMessages.forEach((message) => {
    const item = document.createElement("li");
    item.className = `gp-assistant-message${message.role === "user" ? " user" : ""}`;
    item.textContent = message.content;
    list.appendChild(item);
  });
  list.scrollTop = list.scrollHeight;
}

function gpWireAssistant(modal) {
  const form = modal.querySelector("#gp-assistant-form");
  const input = modal.querySelector("#gp-assistant-input");
  const send = modal.querySelector("#gp-assistant-send");
  const status = modal.querySelector("#gp-assistant-status");
  const providerSelect = modal.querySelector("#gp-assistant-provider");
  const modelInput = modal.querySelector("#gp-assistant-model");
  const keyInput = modal.querySelector("#gp-assistant-key");
  const keyLabel = modal.querySelector("#gp-assistant-key-label");
  const keyStatus = modal.querySelector("#gp-assistant-key-status");
  const keySettings = modal.querySelector("#gp-assistant-key-settings");
  const keyRemove = modal.querySelector("#gp-assistant-key-remove");
  const providerLink = modal.querySelector("#gp-assistant-provider-link");
  const setupDialog = modal.querySelector("#gp-assistant-setup");
  const setupForm = modal.querySelector("#gp-assistant-setup-form");
  const setupProvider = modal.querySelector("#gp-assistant-setup-provider");
  const setupKey = modal.querySelector("#gp-assistant-setup-key");
  const setupLink = modal.querySelector("#gp-assistant-setup-link");
  const setupStatus = modal.querySelector("#gp-assistant-setup-status");
  let keyConfigured = false;
  let previousProvider = providerSelect.value;
  const modelOverrides = {};
  const providerDetails = {
    gemini: { name: "Gemini", keyUrl: "https://aistudio.google.com/apikey" },
    groq: { name: "Groq", keyUrl: "https://console.groq.com/keys" },
  };
  const updateProviderLink = (provider, link) => {
    const details = providerDetails[provider];
    link.href = details.keyUrl;
    link.textContent = `Haal je ${details.name}-API-sleutel op`;
  };
  const sendWorkerMessage = (message) =>
    new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ target: "yalsify-chat", ...message }, (result) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (!result || result.error) reject(new Error(result?.error || "Geen antwoord ontvangen."));
        else resolve(result.data);
      });
    });
  const refreshKeyStatus = async () => {
    const provider = providerSelect.value;
    keyConfigured = false;
    input.disabled = true;
    send.disabled = true;
    keyRemove.hidden = true;
    keyLabel.textContent = `${providerSelect.selectedOptions[0].textContent} API-sleutel`;
    updateProviderLink(provider, providerLink);
    try {
      const result = await sendWorkerMessage({ action: "ai-key-status", provider });
      if (providerSelect.value !== provider) return;
      keyConfigured = result.configured === true;
      input.disabled = !keyConfigured;
      send.disabled = !keyConfigured;
      keyRemove.hidden = !result.configured;
      keyStatus.textContent = keyConfigured ? `${providerSelect.selectedOptions[0].textContent}-sleutel opgeslagen op dit apparaat.` : "Sla een sleutel op voor deze provider om te chatten.";
    } catch (error) {
      if (providerSelect.value !== provider) return;
      keyConfigured = false;
      input.disabled = true;
      send.disabled = true;
      keyStatus.textContent = error.message;
    }
  };
  providerSelect.addEventListener("change", () => {
    modelOverrides[previousProvider] = modelInput.value.trim();
    previousProvider = providerSelect.value;
    modelInput.value = modelOverrides[previousProvider] || "";
    keyInput.value = "";
    updateProviderLink(providerSelect.value, providerLink);
    void sendWorkerMessage({ action: "ai-provider-save", provider: providerSelect.value }).catch((error) => {
      keyStatus.textContent = error.message;
    });
    void refreshKeyStatus();
  });
  setupProvider.addEventListener("change", () => updateProviderLink(setupProvider.value, setupLink));
  modal.querySelector("#gp-assistant-setup-cancel").addEventListener("click", () => {
    setupDialog.close();
    setupKey.value = "";
    setupStatus.textContent = "";
  });
  setupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const provider = setupProvider.value;
    const submit = setupForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    setupStatus.textContent = "";
    try {
      await sendWorkerMessage({ action: "ai-key-save", provider, apiKey: setupKey.value });
      providerSelect.value = provider;
      previousProvider = provider;
      keyInput.value = "";
      setupKey.value = "";
      setupDialog.close();
      await refreshKeyStatus();
      keySettings.open = false;
      input.focus();
    } catch (error) {
      setupStatus.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });
  modal.querySelector("#gp-assistant-key-save").addEventListener("click", async () => {
    try {
      await sendWorkerMessage({ action: "ai-key-save", provider: providerSelect.value, apiKey: keyInput.value });
      keyConfigured = true;
      keySettings.open = false;
      input.disabled = false;
      send.disabled = false;
      keyInput.value = "";
      keyStatus.textContent = `${providerSelect.selectedOptions[0].textContent}-sleutel opgeslagen op dit apparaat.`;
      keyRemove.hidden = false;
      keyInput.focus();
    } catch (error) {
      keyStatus.textContent = error.message;
    }
  });
  keyRemove.addEventListener("click", async () => {
    try {
      await sendWorkerMessage({ action: "ai-key-remove", provider: providerSelect.value });
      keyConfigured = false;
      keySettings.open = true;
      input.disabled = true;
      send.disabled = true;
      keyRemove.hidden = true;
      keyStatus.textContent = "Sleutel verwijderd. Sla een sleutel op om te chatten.";
    } catch (error) {
      keyStatus.textContent = error.message;
    }
  });
  const initializeProvider = async () => {
    try {
      const result = await sendWorkerMessage({ action: "ai-provider-get" });
      if (providerDetails[result.provider]) {
        providerSelect.value = result.provider;
        setupProvider.value = result.provider;
        previousProvider = result.provider;
      }
    } catch (error) {
      keyStatus.textContent = error.message;
    }
    updateProviderLink(providerSelect.value, providerLink);
    updateProviderLink(setupProvider.value, setupLink);
    await refreshKeyStatus();
  };
  gpAssistantSetupCheck = async () => {
    await initializeProvider();
    if (!keyConfigured && !setupDialog.open) {
      setupProvider.value = providerSelect.value;
      updateProviderLink(setupProvider.value, setupLink);
      setupDialog.showModal();
      setupKey.focus();
    }
  };
  void initializeProvider();
  modal.querySelector("#gp-assistant-new").addEventListener("click", () => {
    gpAssistantMessages = [];
    status.textContent = "";
    gpRenderAssistantMessages();
    input.focus();
  });
  gpRenderAssistantMessages();
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const content = input.value.trim();
    if (!content || send.disabled || !keyConfigured) return;
    const lastMessage = gpAssistantMessages.at(-1);
    if (lastMessage?.role === "user") lastMessage.content = content;
    else gpAssistantMessages.push({ role: "user", content });
    gpAssistantMessages = gpAssistantMessages.slice(-10);
    if (gpAssistantMessages[0]?.role === "assistant") gpAssistantMessages.shift();
    input.value = "";
    input.disabled = true;
    send.disabled = true;
    providerSelect.disabled = true;
    send.textContent = "…";
    status.textContent = "Even denken…";
    gpRenderAssistantMessages();
    try {
      const response = await sendWorkerMessage({
        action: "ai-chat",
        provider: providerSelect.value,
        model: modelInput.value.trim(),
        messages: gpAssistantMessages,
      });
      if (typeof response?.reply !== "string" || !response.reply.trim()) {
        throw new Error("De AI gaf geen antwoord terug.");
      }
      gpAssistantMessages.push({ role: "assistant", content: response.reply.trim() });
      gpAssistantMessages = gpAssistantMessages.slice(-10);
      if (gpAssistantMessages[0]?.role === "assistant") gpAssistantMessages.shift();
      status.textContent = "";
      gpRenderAssistantMessages();
    } catch (error) {
      status.textContent = error.message || "Bericht versturen is niet gelukt.";
    } finally {
      input.disabled = !keyConfigured;
      send.disabled = !keyConfigured;
      providerSelect.disabled = false;
      send.textContent = "Sturen";
      input.focus();
    }
  });
}

// Open and close the profile panel.
function gpOpen(tab) {
  const m = document.getElementById(GP_MOD_ID);
  const bd = document.getElementById("gg-yalsify-bd");
  if (!m) return;
  clearTimeout(gpCloseTimer);
  gpCloseTimer = null;
  document.dispatchEvent(new Event("gg-gridgrades-close-window"));
  m.classList.remove("gp-out");
  bd.classList.remove("gp-out");
  m.classList.add("gp-open");
  bd.classList.add("gp-open");
  document.body.style.overflow = "hidden";
  gpLoad();
  if (tab) gpSelectTab(m, tab);
}

// Show one panel and highlight its tab. The footer (Annuleren/Opslaan) is only
// relevant on the Profiel tab.
function gpSelectTab(m, tab) {
  if (tab !== "games") gpStopGames();
  m.querySelectorAll(".gp-tab").forEach((t) => {
    const on = t.dataset.tab === tab;
    t.classList.toggle("gp-active", on);
    t.setAttribute("aria-selected", on ? "true" : "false");
  });
  m.querySelectorAll(".gp-panel").forEach((p) => p.classList.remove("gp-show"));
  m.querySelector(`#gp-panel-${tab}`)?.classList.add("gp-show");
  if (tab === "assistant") void gpAssistantSetupCheck?.();
  if (tab === "games" && !gpGameUnlocked()) {
    window.setTimeout(() => m.querySelector("#gp-game-google-login")?.focus(), 0);
  }

  // No tab bar anymore, so the header has to say which tool is open.
  const title = m.querySelector(".gp-hd-title");
  if (title) title.textContent = GP_ITEMS.find((i) => i.tab === tab)?.label || "Yalsify";

  const ft = m.querySelector("#gp-ft");
  if (ft) ft.style.display = tab === "profiel" ? "" : "none";
}

function gpClose() {
  const m = document.getElementById(GP_MOD_ID);
  const bd = document.getElementById("gg-yalsify-bd");
  if (!m || !m.classList.contains("gp-open")) return;
  gpStopGames();
  clearTimeout(gpCloseTimer);
  m.classList.add("gp-out");
  bd.classList.add("gp-out");
  gpCloseTimer = setTimeout(() => {
    m.classList.remove("gp-open", "gp-out");
    bd.classList.remove("gp-open", "gp-out");
    gpCloseTimer = null;
    document.body.style.overflow = document
      .getElementById("gg-gridgrades-chat")
      ?.classList.contains("open")
      ? "hidden"
      : "";
  }, 150);
}

// Load, update and save profile settings.
function gpLoad() {
  chrome.storage.local.get({ [GP_KEY]: null }, (r) => {
    const saved = r[GP_KEY];
    const live = gpReadPage();
    const name = saved?.name ?? live.name ?? "";
    const photo = saved?.photo ?? live.photo ?? "";
    gpDraftBackground = saved?.backgroundImage || "";
    const colors = saved?.colors ?? {};
    const navigation = saved?.navigation || {};
    gpApplyMenuPrefs(saved?.menuPrefs);
    gpApplyHomeWidgetPrefs(saved?.homeWidgetPrefs);
    gpDraftShortcuts = gpNormalizeShortcuts(saved?.shortcuts);
    gpRenderShortcutLabels();
    gpDraftPhoto = photo;
    const nameInput = document.getElementById("gp-name");
    if (nameInput) nameInput.value = name;
    document.getElementById("gp-nav-color").value =
      gpValidColor(colors.navigation) || GP_DEFAULT_NAV_COLOR;
    document.getElementById("gp-page-color").value = gpValidColor(colors.background) || "#f6f7f8";
    const fontSelect = document.getElementById("gp-font-family");
    fontSelect.value = Object.hasOwn(GP_FONT_FAMILIES, saved?.fontFamily)
      ? saved.fontFamily
      : "system";
    const summaryToggle = document.getElementById("gp-home-summary-visible");
    if (summaryToggle) summaryToggle.checked = saved?.homeSummaryVisible === true;
    gpUpdateFontPreview();
    const compactIcons = Array.isArray(navigation.compactIcons)
      ? navigation.compactIcons
      : navigation.compact === true
        ? GP_COMPACT_NAV_ITEMS.map((item) => item.id)
        : [];
    gpDraftNavIcons = Object.fromEntries(
      GP_COMPACT_NAV_ITEMS.map((item) => [
        item.id,
        GP_NAV_ICON_CHOICES.some((choice) => choice.id === navigation.icons?.[item.id])
          ? navigation.icons[item.id]
          : item.id,
      ])
    );
    gpDraftCustomNavIcons = Object.fromEntries(
      GP_COMPACT_NAV_ITEMS.map((item) => [item.id, gpValidNavIconImage(navigation.customIcons?.[item.id])]).filter(
        ([, image]) => image
      )
    );
    gpUpdateNavIconPreviews();
    document.querySelectorAll("[data-gp-compact-nav]").forEach((input) => {
      input.checked = compactIcons.includes(input.dataset.gpCompactNav);
    });
    const hiddenNavigation = Array.isArray(navigation.hidden) ? navigation.hidden : [];
    document.querySelectorAll("[data-gp-hide-nav]").forEach((input) => {
      input.checked = hiddenNavigation.includes(input.dataset.gpHideNav);
    });
    const positionSelect = document.getElementById("gp-yalsify-position");
    if (positionSelect) {
      positionSelect.value = GP_NAV_POSITIONS.includes(navigation.yalsifyPosition)
        ? navigation.yalsifyPosition
        : "ga-naar";
    }
    const menuTitleInput = document.getElementById("gp-menu-title");
    if (menuTitleInput) menuTitleInput.value = gpNormalizeMenuTitle(saved?.menuTitle);
    const tabTitleInput = document.getElementById("gp-tab-title");
    if (tabTitleInput) tabTitleInput.value = gpNormalizeTabTitle(saved?.tabTitle);
    const faviconToggle = document.getElementById("gp-yalsify-favicon");
    if (faviconToggle) faviconToggle.checked = saved?.useYalsifyFavicon === true;
    gpDraftFavicon = gpValidFaviconImage(saved?.faviconImage);
    gpUpdateFaviconPreview();
    gpApplyMenuTitle(saved?.menuTitle);
    document.querySelectorAll("[data-gp-rename-nav]").forEach((input) => {
      input.value = navigation.labels?.[input.dataset.gpRenameNav] || "";
    });
    gpUpdateBackgroundLabel();
    gpRefresh();
  });
}

function gpRefresh() {
  const nameVal =
    (document.getElementById("gp-name")?.value || "").trim() || gpReadPage().name || "Jouw naam";
  const initials =
    nameVal
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";

  // Big avatar
  const wrap = document.getElementById("gp-av-wrap");
  if (wrap) {
    wrap.querySelector(".gp-av-img,.gp-av-init")?.remove();
    if (gpDraftPhoto) {
      const img = document.createElement("img");
      img.className = "gp-av-img";
      img.src = gpDraftPhoto;
      img.alt = "";
      img.onerror = () => {
        img.remove();
        gpDraftPhoto = "";
        gpRefresh();
      };
      wrap.prepend(img);
    } else {
      const div = document.createElement("div");
      div.className = "gp-av-init";
      div.textContent = initials;
      wrap.prepend(div);
    }
  }
  const avName = document.getElementById("gp-av-name");
  if (avName) avName.textContent = nameVal;

  // Preview banner
  const pnam = document.getElementById("gp-prev-name");
  const pav = document.getElementById("gp-prev-av");
  if (pnam) pnam.textContent = nameVal;
  if (pav) {
    pav.innerHTML = "";
    if (gpDraftPhoto) {
      const img = document.createElement("img");
      img.style.cssText =
        "width:40px;height:40px;border-radius:50%;object-fit:cover;flex-shrink:0;";
      img.src = gpDraftPhoto;
      pav.appendChild(img);
    } else {
      pav.style.cssText =
        "width:40px;height:40px;border-radius:50%;background:#ddd;color:#555;display:flex;align-items:center;justify-content:center;font-size:.9rem;font-weight:700;flex-shrink:0;";
      pav.textContent = initials;
    }
  }
}

function gpOnFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    gpDraftPhoto = ev.target.result;
    gpRefresh();
  };
  reader.readAsDataURL(file);
  e.target.value = "";
}

function gpOnBackgroundFile(e) {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    gpToast("Kies een afbeeldingsbestand.");
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => gpToast("De afbeelding kon niet worden gelezen.");
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => gpToast("Deze afbeelding kan niet worden geopend.");
    image.onload = () => {
      const scale = Math.min(1, 1920 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        gpToast("De afbeelding kon niet worden verwerkt.");
        return;
      }
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      gpDraftBackground = canvas.toDataURL("image/jpeg", 0.82);
      gpUpdateBackgroundLabel(file.name);
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function gpUpdateBackgroundLabel(fileName) {
  const label = document.getElementById("gp-bg-name");
  if (label)
    label.textContent = gpDraftBackground
      ? fileName || "Afbeelding gekozen"
      : "Geen afbeelding gekozen";
}

function gpUpdateFontPreview() {
  const preview = document.getElementById("gp-font-preview");
  if (!preview) return;
  preview.style.fontFamily =
    GP_FONT_FAMILIES[document.getElementById("gp-font-family").value] || "";
}
function gpSanitizeBackupProfile(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const safeImage = (input) =>
    typeof input === "string" &&
    input.length < 3000000 &&
    (/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/]+=*$/i.test(input) ||
      Boolean(gpValidNavIconImage(input)))
      ? input
      : "";
  const safeColor = (input) =>
    typeof input === "string" && /^#[0-9a-f]{6}$/i.test(input) ? input : null;
  const navigation =
    value.navigation && typeof value.navigation === "object" ? value.navigation : {};
  const allowedCompact = new Set(GP_COMPACT_NAV_ITEMS.map((item) => item.id));
  const allowedIcons = new Set(GP_NAV_ICON_CHOICES.map((item) => item.id));
  const allowedHidden = new Set(GP_NAV_PREFERENCES.map((item) => item.id));
  const labels = {};
  GP_NAV_PREFERENCES.forEach((item) => {
    const label = value.navigation?.labels?.[item.id];
    if (typeof label === "string" && label.trim()) labels[item.id] = label.trim().slice(0, 40);
  });
  return {
    name: typeof value.name === "string" ? value.name.slice(0, 60) : "",
    menuTitle: gpNormalizeMenuTitle(value.menuTitle),
    tabTitle: gpNormalizeTabTitle(value.tabTitle),
    photo: safeImage(value.photo),
    backgroundImage: safeImage(value.backgroundImage),
    navigation: {
      compact: navigation.compact === true,
      compactIcons: Array.isArray(navigation.compactIcons)
        ? navigation.compactIcons.filter((item) => allowedCompact.has(item))
        : [],
      icons: Object.fromEntries(
        GP_COMPACT_NAV_ITEMS.map((item) => [
          item.id,
          allowedIcons.has(navigation.icons?.[item.id]) ? navigation.icons[item.id] : item.id,
        ])
      ),
      customIcons: Object.fromEntries(
        GP_COMPACT_NAV_ITEMS.map((item) => [item.id, gpValidNavIconImage(navigation.customIcons?.[item.id])]).filter(
          ([, image]) => image
        )
      ),
      hidden: Array.isArray(navigation.hidden)
        ? navigation.hidden.filter((item) => allowedHidden.has(item))
        : [],
      labels,
      yalsifyPosition: GP_NAV_POSITIONS.includes(navigation.yalsifyPosition)
        ? navigation.yalsifyPosition
        : "ga-naar",
    },
    colors: {
      navigation: safeColor(value.colors?.navigation) || GP_DEFAULT_NAV_COLOR,
      background: safeColor(value.colors?.background),
    },
    fontFamily: Object.hasOwn(GP_FONT_FAMILIES, value.fontFamily) ? value.fontFamily : "system",
    useYalsifyFavicon: value.useYalsifyFavicon === true,
    faviconImage: gpValidFaviconImage(value.faviconImage),
    homeSummaryVisible: value.homeSummaryVisible === true,
    homeWidgetPrefs: gpNormalizeHomeWidgetPrefs(value.homeWidgetPrefs),
    menuPrefs: gpNormalizeMenuPrefs(value.menuPrefs),
    shortcuts: gpNormalizeShortcuts(value.shortcuts),
  };
}

function gpWireBackup(modal) {
  const exportButton = modal.querySelector("#gp-backup-export");
  const importButton = modal.querySelector("#gp-backup-import-btn");
  const input = modal.querySelector("#gp-backup-import");
  const status = modal.querySelector("#gp-backup-status");
  const keys = [
    GP_KEY,
    GP_PIN_KEY,
    GT_NOTE_KEY,
    GP_FLASHCARDS_KEY,
    GP_FAVORITES_KEY,
    GP_HOMEWORK_KEY,
    GP_MINIGAME_RECORDS_KEY,
    "yalsifyScorePreview",
  ];
  exportButton?.addEventListener("click", () => {
    chrome.storage.local.get(keys, (result) => {
      if (chrome.runtime.lastError) {
        status.textContent = "Back-up maken is niet gelukt.";
        return;
      }
      const settings = {};
      keys.forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(result, key)) settings[key] = result[key];
      });
      const blob = new Blob(
        [
          JSON.stringify(
            {
              format: "yalsify-settings",
              version: 1,
              exportedAt: new Date().toISOString(),
              settings,
            },
            null,
            2
          ),
        ],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "yalsify-back-up-" + new Date().toISOString().slice(0, 10) + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = "Back-up geëxporteerd. Chat-aanmeldgegevens zijn niet opgenomen.";
    });
  });
  importButton?.addEventListener("click", () => input?.click());
  input?.addEventListener("change", async () => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (file.size > 10000000) {
      status.textContent = "Dit back-upbestand is groter dan 10 MB.";
      return;
    }
    try {
      const backup = JSON.parse(await file.text());
      if (
        backup?.format !== "yalsify-settings" ||
        backup?.version !== 1 ||
        !backup.settings ||
        typeof backup.settings !== "object" ||
        Array.isArray(backup.settings)
      ) {
        throw new Error("Dit is geen ondersteunde Yalsify-back-up.");
      }
      const source = backup.settings;
      const restored = {};
      if (Object.prototype.hasOwnProperty.call(source, GP_KEY)) {
        const profile = gpSanitizeBackupProfile(source[GP_KEY]);
        if (profile) restored[GP_KEY] = profile;
      }
      if (
        Object.prototype.hasOwnProperty.call(source, GP_PIN_KEY) &&
        Array.isArray(source[GP_PIN_KEY])
      ) {
        const allowed = new Set(GP_ITEMS.map((item) => item.tab));
        restored[GP_PIN_KEY] = [...new Set(source[GP_PIN_KEY].filter((tab) => allowed.has(tab)))];
      }
      if (
        Object.prototype.hasOwnProperty.call(source, GT_NOTE_KEY) &&
        typeof source[GT_NOTE_KEY] === "string"
      ) {
        restored[GT_NOTE_KEY] = source[GT_NOTE_KEY].slice(0, 50000);
      }
      if (Object.prototype.hasOwnProperty.call(source, GP_FLASHCARDS_KEY)) {
        restored[GP_FLASHCARDS_KEY] = gpNormalizeFlashcards(source[GP_FLASHCARDS_KEY]);
      }
      if (
        Object.prototype.hasOwnProperty.call(source, GP_FAVORITES_KEY) &&
        Array.isArray(source[GP_FAVORITES_KEY])
      ) {
        restored[GP_FAVORITES_KEY] = [
          ...new Set(source[GP_FAVORITES_KEY].filter((x) => typeof x === "string").slice(0, 100)),
        ];
      }
      if (Object.prototype.hasOwnProperty.call(source, GP_HOMEWORK_KEY))
        restored[GP_HOMEWORK_KEY] = gpNormalizeHomework(source[GP_HOMEWORK_KEY]);
      if (Object.prototype.hasOwnProperty.call(source, GP_MINIGAME_RECORDS_KEY))
        restored[GP_MINIGAME_RECORDS_KEY] = gpNormalizeGameRecords(source[GP_MINIGAME_RECORDS_KEY]);
      if (
        Object.prototype.hasOwnProperty.call(source, "yalsifyScorePreview") &&
        ["actual", "100", "0"].includes(source.yalsifyScorePreview)
      ) {
        restored.yalsifyScorePreview = source.yalsifyScorePreview;
      }
      if (!Object.keys(restored).length)
        throw new Error("Er zijn geen herkenbare instellingen in dit bestand.");
      if (
        !confirm(
          "De instellingen op dit apparaat worden vervangen door de instellingen uit de back-up. Doorgaan?"
        )
      )
        return;
      chrome.storage.local.set(restored, () => {
        if (chrome.runtime.lastError) {
          status.textContent = "Herstellen is niet gelukt.";
          return;
        }
        if (restored[GP_FAVORITES_KEY]) gpSmartschoolFavorites = restored[GP_FAVORITES_KEY];
        status.textContent = "Instellingen hersteld.";
      });
    } catch (error) {
      status.textContent = error?.message || "Het back-upbestand kon niet worden gelezen.";
    }
  });
}
function gpSave() {
  const name = (document.getElementById("gp-name")?.value || "").trim();
  const compactIcons = [...document.querySelectorAll("[data-gp-compact-nav]:checked")].map(
    (input) => input.dataset.gpCompactNav
  );
  const data = {
    name,
    useYalsifyFavicon: document.getElementById("gp-yalsify-favicon")?.checked === true,
    faviconImage: gpDraftFavicon,
    menuTitle: gpNormalizeMenuTitle(document.getElementById("gp-menu-title")?.value),
    tabTitle: gpNormalizeTabTitle(document.getElementById("gp-tab-title")?.value),
    photo: gpDraftPhoto,
    backgroundImage: gpDraftBackground,
    navigation: {
      compactIcons,
      compact: compactIcons.length === GP_COMPACT_NAV_ITEMS.length,
      icons: { ...gpDraftNavIcons },
      customIcons: { ...gpDraftCustomNavIcons },
      hidden: [...document.querySelectorAll("[data-gp-hide-nav]:checked")].map(
        (input) => input.dataset.gpHideNav
      ),
      labels: Object.fromEntries(
        [...document.querySelectorAll("[data-gp-rename-nav]")]
          .map((input) => [input.dataset.gpRenameNav, input.value.trim().slice(0, 40)])
          .filter(([, label]) => label)
      ),
      yalsifyPosition: document.getElementById("gp-yalsify-position")?.value || "ga-naar",
    },
    colors: {
      navigation: document.getElementById("gp-nav-color").value,
      background: document.getElementById("gp-page-color").value,
    },
    fontFamily: document.getElementById("gp-font-family").value,
    homeSummaryVisible: document.getElementById("gp-home-summary-visible")?.checked !== false,
    homeWidgetPrefs: gpReadHomeWidgetPrefsFromForm(),
    menuPrefs: gpReadMenuPrefsFromForm(),
    shortcuts: gpDraftShortcuts,
  };
  chrome.storage.local.set({ [GP_KEY]: data }, () => {
    if (chrome.runtime.lastError) {
      gpToast("Opslaan is niet gelukt. Probeer een kleinere afbeelding.");
      return;
    }
    gpApply(data);
    gpClose();
    gpToast("Profiel opgeslagen");
  });
}

function gpReset() {
  if (!confirm("Alle Yalsify-profielaanpassingen terugzetten naar de standaard?")) return;
  const defaults = {
    name: "",
    menuTitle: "Yalsify",
    tabTitle: "",
    useYalsifyFavicon: false,
    faviconImage: "",
    photo: "",
    backgroundImage: "",
    navigation: {
      compact: false,
      compactIcons: [],
      icons: { start: "start", berichten: "berichten" },
      customIcons: {},
      hidden: [],
    },
    colors: { navigation: GP_DEFAULT_NAV_COLOR, background: null },
    fontFamily: "system",
    homeSummaryVisible: false,
    homeWidgetPrefs: gpDefaultHomeWidgetPrefs(),
    menuPrefs: gpDefaultMenuPrefs(),
    shortcuts: JSON.parse(JSON.stringify(GP_SHORTCUT_DEFAULTS)),
  };
  chrome.storage.local.set({ [GP_KEY]: defaults }, () => {
    if (chrome.runtime.lastError) {
      gpToast("Herstellen naar standaard is niet gelukt.");
      return;
    }
    gpApply(defaults);
    gpDraftNavIcons = { start: "start", berichten: "berichten" };
    gpDraftCustomNavIcons = {};
    gpUpdateNavIconPreviews();

    const root =
      document.querySelector(
        ".smsc-top-bar,.smsc-top,#smsc-top,.smsc-header,header,[role='banner'],.topnav"
      ) || document.body;
    const nameEl = gpFindNameElement(root);

    gpDraftPhoto = "";
    gpDraftBackground = "";
    const nameInput = document.getElementById("gp-name");
    if (nameInput) nameInput.value = nameEl?.textContent.trim() || "";
    const menuTitleInput = document.getElementById("gp-menu-title");
    if (menuTitleInput) menuTitleInput.value = "Yalsify";
    const tabTitleInput = document.getElementById("gp-tab-title");
    if (tabTitleInput) tabTitleInput.value = "";
    const faviconToggle = document.getElementById("gp-yalsify-favicon");
    if (faviconToggle) faviconToggle.checked = false;
    gpDraftFavicon = "";
    gpUpdateFaviconPreview();
    document.getElementById("gp-nav-color").value = GP_DEFAULT_NAV_COLOR;
    document.getElementById("gp-page-color").value = "#f6f7f8";
    document.getElementById("gp-font-family").value = "system";
    const summaryToggle = document.getElementById("gp-home-summary-visible");
    if (summaryToggle) summaryToggle.checked = false;
    gpUpdateFontPreview();
    document.querySelectorAll("[data-gp-compact-nav]").forEach((input) => {
      input.checked = false;
    });
    document.querySelectorAll("[data-gp-hide-nav]").forEach((input) => {
      input.checked = false;
    });
    document.querySelectorAll("[data-gp-rename-nav]").forEach((input) => {
      input.value = "";
    });
    const positionSelect = document.getElementById("gp-yalsify-position");
    if (positionSelect) positionSelect.value = "ga-naar";
    gpUpdateBackgroundLabel();
    gpRefresh();
    gpToast("Yalsify-aanpassingen teruggezet naar standaard");
  });
}

function gpValidFaviconImage(value) {
  return typeof value === "string" &&
    value.length <= 150000 &&
    /^data:image\/png;base64,[a-z0-9+/]+=*$/i.test(value)
    ? value
    : "";
}

function gpUpdateFaviconPreview() {
  const preview = document.getElementById("gp-yalsify-favicon-preview");
  const remove = document.getElementById("gp-yalsify-favicon-remove");
  const status = document.getElementById("gp-yalsify-favicon-status");
  if (preview) {
    preview.hidden = !gpDraftFavicon;
    if (gpDraftFavicon) preview.src = gpDraftFavicon;
    else preview.removeAttribute("src");
  }
  if (remove) remove.hidden = !gpDraftFavicon;
  if (status) status.textContent = gpDraftFavicon ? "Eigen favicon gekozen" : "Geen eigen favicon";
}

function gpOnFaviconFile(event) {
  const input = event.currentTarget;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  if (!/^image\/(?:png|jpeg|webp)$/.test(file.type) || file.size > 2_000_000) {
    gpToast("Kies een PNG-, JPG- of WebP-afbeelding van maximaal 2 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => gpToast("De favicon kon niet worden gelezen.");
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => gpToast("Deze favicon kan niet worden geopend.");
    image.onload = () => {
      if (
        image.naturalWidth < 1 ||
        image.naturalHeight < 1 ||
        image.naturalWidth > 4096 ||
        image.naturalHeight > 4096 ||
        image.naturalWidth * image.naturalHeight > 16_777_216
      ) {
        gpToast("De favicon-afmetingen zijn te groot.");
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const context = canvas.getContext("2d");
      if (!context) {
        gpToast("De favicon kon niet worden verwerkt.");
        return;
      }
      const scale = Math.min(64 / image.naturalWidth, 64 / image.naturalHeight);
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, (64 - width) / 2, (64 - height) / 2, width, height);
      const favicon = gpValidFaviconImage(canvas.toDataURL("image/png"));
      if (!favicon) {
        gpToast("De verwerkte favicon is te groot om op te slaan.");
        return;
      }
      gpDraftFavicon = favicon;
      gpUpdateFaviconPreview();
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function gpApplyFavicon(enabled, faviconImage) {
  const overrideId = "gg-yalsify-favicon-override";
  const customImage = gpValidFaviconImage(faviconImage);
  const iconUrl = customImage || (enabled ? `${chrome.runtime.getURL("icon_48.png")}?v=1` : "");
  const icons = document.querySelectorAll('link[rel~="icon"]');
  if (!iconUrl) {
    gpFaviconObserver?.disconnect();
    gpFaviconObserver = null;
    icons.forEach((icon) => {
      if (icon.id === overrideId) {
        icon.remove();
        return;
      }
      if (!gpOriginalFaviconHrefs.has(icon)) return;
      const originalHref = gpOriginalFaviconHrefs.get(icon);
      if (originalHref === null) icon.removeAttribute("href");
      else icon.setAttribute("href", originalHref);
      gpOriginalFaviconHrefs.delete(icon);
    });
    return;
  }
  if (!document.head) return;

  const applyIcons = () => {
    document.querySelectorAll('link[rel~="icon"]').forEach((icon) => {
      if (icon.id === overrideId) return;
      if (!gpOriginalFaviconHrefs.has(icon))
        gpOriginalFaviconHrefs.set(icon, icon.getAttribute("href"));
      if (icon.getAttribute("href") !== iconUrl) icon.setAttribute("href", iconUrl);
    });
    let override = document.getElementById(overrideId);
    if (!override) {
      const override = document.createElement("link");
      override.id = overrideId;
      override.rel = "icon";
      override.type = "image/png";
      override.sizes = "48x48";
      override.href = iconUrl;
      document.head.appendChild(override);
    } else if (override.getAttribute("href") !== iconUrl) {
      override.href = iconUrl;
    }
  };
  applyIcons();
  if (!gpFaviconObserver) {
    gpFaviconObserver = new MutationObserver(applyIcons);
    gpFaviconObserver.observe(document.head, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["href", "rel"],
    });
  }
}

function gpNormalizeTabTitle(value) {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 60)
    : "";
}

function gpApplyTabTitle(value) {
  const title = gpNormalizeTabTitle(value);
  if (!title) {
    gpTabTitleObserver?.disconnect();
    gpTabTitleObserver = null;
    if (gpOriginalTabTitle !== null) document.title = gpOriginalTabTitle;
    gpOriginalTabTitle = null;
    gpAppliedTabTitle = "";
    return;
  }

  if (gpOriginalTabTitle === null) gpOriginalTabTitle = document.title;
  gpAppliedTabTitle = title;
  if (document.title !== title) document.title = title;
  if (!gpTabTitleObserver && document.head) {
    gpTabTitleObserver = new MutationObserver(() => {
      if (document.title === gpAppliedTabTitle) return;
      gpOriginalTabTitle = document.title;
      document.title = gpAppliedTabTitle;
    });
    gpTabTitleObserver.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
}

function gpApply({
  name,
  menuTitle,
  tabTitle,
  useYalsifyFavicon,
  faviconImage,
  photo,
  backgroundImage,
  colors,
  navigation,
  fontFamily,
  menuPrefs,
  shortcuts,
  homeSummaryVisible,
  homeWidgetPrefs,
}) {
  gpDraftShortcuts = gpNormalizeShortcuts(shortcuts);
  gpRenderShortcutLabels();
  gpApplyMenuPrefs(menuPrefs);
  gpApplyMenuTitle(menuTitle);
  gpApplyTabTitle(tabTitle);
  gpApplyHomeWidgetPrefs(homeWidgetPrefs);
  gpApplyColors(colors);
  gpApplyFavicon(useYalsifyFavicon === true, faviconImage);
  gpApplyBackground(backgroundImage);
  gpApplyNavigation(navigation);
  gpApplyFontFamily(fontFamily);
  gpSetHomeSummaryVisible(homeSummaryVisible !== false);
  gpActivePhoto = typeof photo === "string" ? photo : "";

  const root =
    document.querySelector(
      ".smsc-top-bar,.smsc-top,#smsc-top,.smsc-header,header,[role='banner'],.topnav"
    ) || document.body;
  const nameEl = gpFindNameElement(root);
  if (nameEl) {
    if (!nameEl.dataset.ggOrig) nameEl.dataset.ggOrig = nameEl.textContent.trim();
    const displayName = name || nameEl.dataset.ggOrig;
    if (nameEl.textContent !== displayName) nameEl.textContent = displayName;
  }

  gpApplyProfilePhotos(photo);
}

function gpApplyProfilePhotos(photo) {
  const photoElements = gpFindPhotoElements();
  photoElements.forEach((photoEl) => gpTrackedPhotoElements.add(photoEl));
  for (const photoEl of [...gpTrackedPhotoElements]) {
    if (!photoEl.isConnected) {
      gpTrackedPhotoElements.delete(photoEl);
      continue;
    }
    if (!photoEl.dataset.ggOrig) photoEl.dataset.ggOrig = photoEl.src;
    const nextPhoto = photo || photoEl.dataset.ggOrig;
    if (photoEl.src !== nextPhoto) photoEl.src = nextPhoto;
  }
}

function gpRestoreNavigation() {
  document.querySelectorAll("[data-gg-nav-hidden]").forEach((element) => {
    element.removeAttribute("data-gg-nav-hidden");
  });
  document.querySelectorAll("[data-gg-compact-nav]").forEach((element) => {
    const originalAriaLabel = element.dataset.ggCompactAriaLabel || "";
    if (originalAriaLabel) element.setAttribute("aria-label", originalAriaLabel);
    else element.removeAttribute("aria-label");
    element.removeAttribute("data-gg-compact-nav");
    delete element.dataset.ggCompactAriaLabel;
  });
  document.querySelectorAll(".gg-smartschool-nav-icon").forEach((icon) => icon.remove());
}

function gpNavIconKey(label) {
  const normalized = label.toLocaleLowerCase().trim();
  if (/^(start|startpagina|home)(\s|$)/.test(normalized)) return "start";
  if (/^(berichten|messages|mail|e-mail|inbox)(\s|$)/.test(normalized)) return "berichten";
  return "";
}

function gpNavTargetLabel(element) {
  return (
    element.innerText ||
    element.textContent ||
    element.getAttribute("aria-label") ||
    element.getAttribute("title") ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim();
}

function gpNavPreferenceForLabel(label) {
  const normalized = label.toLocaleLowerCase().trim();
  return GP_NAV_PREFERENCES.find((item) =>
    item.match.some((match) => normalized === match || normalized.startsWith(`${match} `))
  );
}

function gpSetNavLabel(element, label) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.textContent.trim()) continue;
    node.textContent = label;
    return;
  }
  element.appendChild(document.createTextNode(label));
}

function gpNavItemContainer(element, topnav) {
  let node = element;
  while (node.parentElement && node.parentElement !== topnav) node = node.parentElement;
  return node.parentElement === topnav ? node : element;
}

function gpValidNavIconImage(value) {
  const isDataImage = /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(value || "");
  const isCommunityIcon =
    typeof value === "string" &&
    /^https:\/\/ckyesuxrwsavqmqverdb\.supabase\.co\/storage\/v1\/object\/public\/yalsify-chat-emoji\/[0-9a-f-]{36}\.(?:png|jpg|gif|webp)$/i.test(
      value
    );
  return typeof value === "string" && value.length <= 150000 && (isDataImage || isCommunityIcon)
    ? value
    : "";
}

function gpUpdateNavIconPreviews() {
  document.querySelectorAll("[data-gp-nav-icon-preview]").forEach((preview) => {
    const key = preview.dataset.gpNavIconPreview;
    const custom = gpDraftCustomNavIcons[key];
    if (custom) {
      const image = document.createElement("img");
      image.src = custom;
      image.alt = "";
      preview.replaceChildren(image);
    } else {
      const choice = GP_NAV_ICON_CHOICES.find((item) => item.id === gpDraftNavIcons[key]);
      preview.innerHTML = choice?.svg || GP_NAV_ICONS[key];
    }
  });
}

function gpWireNavIconPicker(modal) {
  const backdrop = document.createElement("div");
  backdrop.className = "gp-nav-icon-backdrop";
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <section class="gp-nav-icon-dialog" role="dialog" aria-modal="true" aria-labelledby="gp-nav-icon-title">
      <div class="gp-nav-icon-head">
        <div class="gp-nav-icon-current-wrap"><span class="gp-nav-icon-current" aria-hidden="true"></span><div class="gp-nav-icon-title"><strong id="gp-nav-icon-title">Icoon voor Start</strong><span>Kies uit de bibliotheek</span></div></div>
        <button class="gp-nav-icon-close" type="button" aria-label="Sluiten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      </div>
      <div class="gp-nav-icon-grid"></div>
      <div class="gp-nav-icon-status" role="status" aria-live="polite" hidden></div>
      <div class="gp-nav-icon-actions">
        <button class="gp-nav-icon-community" type="button">Community-iconen</button>
        <label class="gp-nav-icon-upload"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m-4 4 4-4 4 4M5 14v5h14v-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Eigen afbeelding</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>
        <button class="gp-nav-icon-reset" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7v5h5M5.5 11A7 7 0 1 1 6 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Standaard</button>
      </div>
    </section>`;
  modal.appendChild(backdrop);
  const title = backdrop.querySelector("#gp-nav-icon-title");
  const currentPreview = backdrop.querySelector(".gp-nav-icon-current");
  const grid = backdrop.querySelector(".gp-nav-icon-grid");
  const upload = backdrop.querySelector("input[type='file']");
  const communityButton = backdrop.querySelector(".gp-nav-icon-community");
  const communityStatus = backdrop.querySelector(".gp-nav-icon-status");
  let activeKey = "start";
  let communityIcons = [];
  let communityIconsLoaded = false;
  let communityIconsLoading = false;
  let showingCommunityIcons = false;

  const close = () => {
    backdrop.hidden = true;
    activeKey = "start";
  };
  const renderChoices = () => {
    const activeItem = GP_COMPACT_NAV_ITEMS.find((item) => item.id === activeKey);
    title.textContent = `Icoon voor ${activeItem?.label || "navigatie"}`;
    currentPreview.replaceChildren();
    const customImage = gpDraftCustomNavIcons[activeKey];
    if (customImage) {
      const image = document.createElement("img");
      image.src = customImage;
      image.alt = "";
      currentPreview.appendChild(image);
    } else {
      const choice = GP_NAV_ICON_CHOICES.find((item) => item.id === gpDraftNavIcons[activeKey]);
      currentPreview.innerHTML = choice?.svg || GP_NAV_ICONS[activeKey];
    }
    grid.replaceChildren();
    GP_NAV_ICON_CHOICES.forEach((choice) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gp-nav-icon-choice";
      button.setAttribute(
        "aria-pressed",
        String(gpDraftNavIcons[activeKey] === choice.id && !gpDraftCustomNavIcons[activeKey])
      );
      const icon = document.createElement("span");
      icon.className = "gp-nav-icon-choice-mark";
      icon.innerHTML = choice.svg;
      const label = document.createElement("span");
      label.textContent = choice.label;
      button.append(icon, label);
      button.addEventListener("click", () => {
        gpDraftNavIcons[activeKey] = choice.id;
        delete gpDraftCustomNavIcons[activeKey];
        gpUpdateNavIconPreviews();
        renderChoices();
      });
      grid.appendChild(button);
    });
    if (gpDraftCustomNavIcons[activeKey]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gp-nav-icon-choice";
      button.setAttribute("aria-pressed", "true");
      const mark = document.createElement("span");
      mark.className = "gp-nav-icon-choice-mark";
      const image = document.createElement("img");
      image.src = gpDraftCustomNavIcons[activeKey];
      image.alt = "";
      mark.appendChild(image);
      const label = document.createElement("span");
      label.textContent = "Eigen";
      button.append(mark, label);
      button.addEventListener("click", renderChoices);
      grid.appendChild(button);
    }
    communityButton.textContent = showingCommunityIcons ? "Standaardiconen" : "Community-iconen";
    communityStatus.hidden = !showingCommunityIcons;
    if (showingCommunityIcons) {
      grid.replaceChildren();
      communityIcons.forEach((communityIcon) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "gp-nav-icon-choice";
        button.setAttribute(
          "aria-pressed",
          String(gpDraftCustomNavIcons[activeKey] === communityIcon.image_url)
        );
        const mark = document.createElement("span");
        mark.className = "gp-nav-icon-choice-mark";
        const image = document.createElement("img");
        image.src = communityIcon.image_url;
        image.alt = "";
        mark.appendChild(image);
        const label = document.createElement("span");
        label.textContent = communityIcon.name;
        button.append(mark, label);
        button.addEventListener("click", () => {
          gpDraftNavIcons[activeKey] = "custom";
          gpDraftCustomNavIcons[activeKey] = communityIcon.image_url;
          gpUpdateNavIconPreviews();
          renderChoices();
        });
        grid.appendChild(button);
      });
      if (
        !communityIconsLoading &&
        !communityStatus.textContent.startsWith("Community-iconen laden mislukt:")
      ) {
        communityStatus.textContent = communityIconsLoaded
          ? communityIcons.length
            ? ""
            : "Er zijn nog geen community-iconen."
          : "Klik op Community-iconen om de gedeelde iconen te laden.";
      }
    }
  };

  modal.querySelectorAll("[data-gp-nav-icon-open]").forEach((button) => {
    button.addEventListener("click", () => {
      activeKey = button.dataset.gpNavIconOpen;
      renderChoices();
      backdrop.hidden = false;
      backdrop.querySelector(".gp-nav-icon-close").focus();
    });
  });
  backdrop.querySelector(".gp-nav-icon-close").addEventListener("click", close);
  communityButton.addEventListener("click", () => {
    showingCommunityIcons = !showingCommunityIcons;
    if (showingCommunityIcons && !communityIconsLoaded && !communityIconsLoading) {
      communityIconsLoading = true;
      communityStatus.hidden = false;
      communityStatus.textContent = "Community-iconen laden…";
      gpGameLeaderboardRequest("community-icons")
        .then((icons) => {
          communityIcons = Array.isArray(icons)
            ? icons.filter(
                (icon) =>
                  icon &&
                  typeof icon.name === "string" &&
                  typeof icon.image_url === "string" &&
                  gpValidNavIconImage(icon.image_url)
              )
            : [];
          communityIconsLoaded = true;
        })
        .catch((error) => {
          communityStatus.textContent = `Community-iconen laden mislukt: ${error.message}`;
        })
        .finally(() => {
          communityIconsLoading = false;
          renderChoices();
        });
    }
    renderChoices();
  });
  backdrop.querySelector(".gp-nav-icon-reset").addEventListener("click", () => {
    gpDraftNavIcons[activeKey] = activeKey;
    delete gpDraftCustomNavIcons[activeKey];
    gpUpdateNavIconPreviews();
    renderChoices();
  });
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) close();
  });
  backdrop.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  });
  upload.addEventListener("change", () => {
    const file = upload.files?.[0];
    upload.value = "";
    if (!file) return;
    if (!/^image\/(?:png|jpeg|webp|gif)$/.test(file.type) || file.size > 5_000_000) {
      gpToast("Kies een PNG-, JPG-, WebP- of GIF-afbeelding van maximaal 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => gpToast("De afbeelding kon niet worden gelezen.");
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => gpToast("Deze afbeelding kan niet worden geopend.");
      image.onload = () => {
        const scale = Math.min(1, 128 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          gpToast("De afbeelding kan niet worden verwerkt.");
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL("image/png");
        if (!gpValidNavIconImage(data)) {
          gpToast("Deze afbeelding is te groot om als pictogram op te slaan.");
          return;
        }
        gpDraftNavIcons[activeKey] = "custom";
        gpDraftCustomNavIcons[activeKey] = data;
        gpUpdateNavIconPreviews();
        renderChoices();
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function gpApplyNavigation(navigation = gpActiveNavigation) {
  gpActiveNavigation = {
    compactIcons: Array.isArray(navigation?.compactIcons)
      ? navigation.compactIcons.filter((id) => GP_COMPACT_NAV_ITEMS.some((item) => item.id === id))
      : navigation?.compact === true
        ? GP_COMPACT_NAV_ITEMS.map((item) => item.id)
        : [],
    icons: Object.fromEntries(
      GP_COMPACT_NAV_ITEMS.map((item) => [
        item.id,
        GP_NAV_ICON_CHOICES.some((choice) => choice.id === navigation?.icons?.[item.id])
          ? navigation.icons[item.id]
          : item.id,
      ])
    ),
    customIcons: Object.fromEntries(
      GP_COMPACT_NAV_ITEMS.map((item) => [item.id, gpValidNavIconImage(navigation?.customIcons?.[item.id])]).filter(
        ([, image]) => image
      )
    ),
    hidden: Array.isArray(navigation?.hidden)
      ? navigation.hidden.filter((id) => GP_NAV_PREFERENCES.some((item) => item.id === id))
      : [],
    labels: Object.fromEntries(
      GP_NAV_PREFERENCES.map((item) => [
        item.id,
        typeof navigation?.labels?.[item.id] === "string" ? navigation.labels[item.id].trim().slice(0, 40) : "",
      ])
    ),
    yalsifyPosition: GP_NAV_POSITIONS.includes(navigation?.yalsifyPosition)
      ? navigation.yalsifyPosition
      : "ga-naar",
  };
  const topnav = gpFindTopnav();
  if (!topnav) return;

  const navElements = [...topnav.querySelectorAll("a,button,[role='menuitem']")].filter(
    (element) => element.id !== GP_BTN_ID && !element.hasAttribute("data-gg-pinned-tool")
  );
  navElements.forEach((element) => {
    const container = gpNavItemContainer(element, topnav);
    const label = element.dataset.ggNavOriginalLabel || gpNavTargetLabel(element);
    const containerLabel = (
      container.dataset.ggNavOriginalLabel || gpNavTargetLabel(container)
    ).toLocaleLowerCase();
    const preference =
      GP_NAV_PREFERENCES.find((item) => item.id === container.dataset.ggNavItem) ||
      gpNavPreferenceForLabel(containerLabel);
    if (preference) {
      if (!container.dataset.ggNavOriginalLabel) {
        container.dataset.ggNavOriginalLabel = gpNavTargetLabel(container);
      }
      container.dataset.ggNavItem = preference.id;
    }
    const normalizedLabel = label.toLocaleLowerCase();
    const isTopLevelItem =
      containerLabel === normalizedLabel || containerLabel.startsWith(`${normalizedLabel} `);
    const elementPreference = gpNavPreferenceForLabel(normalizedLabel);
    if (isTopLevelItem && elementPreference && preference?.id === elementPreference.id) {
      if (!element.dataset.ggNavOriginalLabel) element.dataset.ggNavOriginalLabel = label;
      const displayLabel = gpActiveNavigation.labels[elementPreference.id];
      const sourceMatch = elementPreference.match.find(
        (match) => normalizedLabel === match || normalizedLabel.startsWith(`${match} `)
      );
      const suffix = sourceMatch ? label.slice(sourceMatch.length) : "";
      gpSetNavLabel(element, displayLabel ? `${displayLabel}${suffix}` : label);
    }
    const iconKey = isTopLevelItem ? gpNavIconKey(label) : "";
    const hiddenPreference = isTopLevelItem ? preference : null;
    const shouldHide = hiddenPreference && gpActiveNavigation.hidden.includes(hiddenPreference.id);

    if (isTopLevelItem) {
      if (shouldHide) {
        if (container.getAttribute("data-gg-nav-hidden") !== hiddenPreference.id) {
          container.setAttribute("data-gg-nav-hidden", hiddenPreference.id);
        }
      } else if (container.hasAttribute("data-gg-nav-hidden")) {
        container.removeAttribute("data-gg-nav-hidden");
      }
    }

    const shouldCompact = Boolean(iconKey && gpActiveNavigation.compactIcons.includes(iconKey));
    if (!shouldCompact) {
      if (!element.hasAttribute("data-gg-compact-nav")) return;
      const originalAriaLabel = element.dataset.ggCompactAriaLabel || "";
      if (originalAriaLabel) element.setAttribute("aria-label", originalAriaLabel);
      else element.removeAttribute("aria-label");
      element.removeAttribute("data-gg-compact-nav");
      delete element.dataset.ggCompactAriaLabel;
      element.querySelector(":scope > .gg-smartschool-nav-icon")?.remove();
      return;
    }
    if (!element.hasAttribute("data-gg-compact-nav")) {
      element.dataset.ggCompactAriaLabel = element.getAttribute("aria-label") || "";
      element.setAttribute("aria-label", label);
      element.setAttribute("data-gg-compact-nav", "true");
    }
    const icon = element.querySelector(":scope > .gg-smartschool-nav-icon") || document.createElement("span");
    icon.className = "gg-smartschool-nav-icon";
    icon.setAttribute("aria-hidden", "true");
    const customImage = gpActiveNavigation.customIcons[iconKey];
    const choiceId = gpActiveNavigation.icons[iconKey];
    const iconValue = customImage ? `custom:${customImage}` : `builtin:${choiceId}`;
    if (gpRenderedNavIconValues.get(icon) !== iconValue) {
      icon.replaceChildren();
      if (customImage) {
        const image = document.createElement("img");
        image.src = customImage;
        image.alt = "";
        icon.appendChild(image);
      } else {
        const choice = GP_NAV_ICON_CHOICES.find((item) => item.id === choiceId);
        icon.innerHTML = choice?.svg || GP_NAV_ICONS[iconKey];
      }
      gpRenderedNavIconValues.set(icon, iconValue);
    }
    if (!icon.parentElement) element.insertBefore(icon, element.firstChild);
  });
  const yalsifyButton = document.getElementById(GP_BTN_ID);
  if (yalsifyButton) {
    gpPlaceYalsifyButton(topnav, yalsifyButton);
    gpRenderPinnedButtons();
  }
}

function gpGetNavigationTextColor(color) {
  const luminance = (value) => {
    const channels = [1, 3, 5].map((index) => parseInt(value.slice(index, index + 2), 16) / 255);
    const [red, green, blue] = channels.map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    );
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const backgroundLuminance = luminance(color);
  const whiteContrast = 1.05 / (backgroundLuminance + 0.05);
  const inkContrast = (backgroundLuminance + 0.05) / (luminance("#263246") + 0.05);
  return whiteContrast >= inkContrast ? "#fff" : "#263246";
}

function gpApplyColors(colors) {
  const styleId = "gg-profile-colors";
  let style = document.getElementById(styleId);
  const navigation = gpValidColor(colors?.navigation);
  const background = gpValidColor(colors?.background);
  if (!navigation && !background) {
    style?.remove();
    return;
  }
  const navigationText = navigation ? gpGetNavigationTextColor(navigation) : "";
  if (!style) {
    style = document.createElement("style");
    style.id = styleId;
    document.head.appendChild(style);
  }
  style.textContent = `
    ${navigation ? `:is(.smsc-top-bar,.smsc-top,#smsc-top,.smsc-header,.topnav,[role="banner"],nav){background-color:${navigation} !important;color:${navigationText} !important;}:is(.smsc-top-bar,.smsc-top,#smsc-top,.smsc-header,.topnav,[role="banner"],nav) :is(a,button){color:${navigationText} !important;}` : ""}
    ${background ? `:is(body,#smscMain,main,.smsc-main,.smsc-content){background-color:${background} !important;}` : ""}
  `;
}

function gpApplyFontFamily(fontFamily) {
  const styleId = "gg-profile-font";
  let style = document.getElementById(styleId);
  const font = GP_FONT_FAMILIES[fontFamily];
  if (!font) {
    style?.remove();
    return;
  }
  if (!style) {
    style = document.createElement("style");
    style.id = styleId;
    document.head.appendChild(style);
  }
  style.textContent = `
    body, body *:not(#${GP_MOD_ID}):not(#${GP_MOD_ID} *):not(#gg-yalsify-bd):not(#gg-yalsify-bd *):not(#${GP_MENU_ID}):not(#${GP_MENU_ID} *):not(#gg-gridgrades-chat):not(#gg-gridgrades-chat *):not(#gg-gridgrades-name):not(#gg-gridgrades-name *):not(#gg-chat-profile):not(#gg-chat-profile *):not(#gp-toast):not(svg):not(svg *):not(.material-icons):not(.material-icons-outlined):not(.material-symbols-outlined):not(.material-symbols-rounded):not(.glyphicon):not([class*="fa-"]):not([class*="icon"]):not([class*="Icon"]) {
      font-family:${font} !important;
    }
  `;
}

function gpApplyBackground(backgroundImage) {
  const styleId = "gg-profile-background";
  let style = document.getElementById(styleId);
  if (
    typeof backgroundImage !== "string" ||
    !/^data:image\/(?:jpeg|png|webp);base64,/i.test(backgroundImage)
  ) {
    style?.remove();
    return;
  }
  if (!style) {
    style = document.createElement("style");
    style.id = styleId;
    document.head.appendChild(style);
  }
  style.textContent = `
    :is(
      #smscMain, main,
      .smsc-main, .smsc-content,
      .smsc-page, .page-content,
      .content-wrapper, .app-content,
      .main-content, .results-area,
      .feedback-area, .messages-page,
      .inbox-page, .berichten-page,
      .mail-page, .content-page
    ) {
      background-image: url("${backgroundImage}") !important;
      background-position:center center !important;
      background-size:cover !important;
      background-repeat:no-repeat !important;
      background-attachment:fixed !important;
      background-color:transparent !important;
      background-blend-mode:normal !important;
    }
    :is(body, html, .sidebar, .leftnav, .menu, .topnav, .smsc-top-bar, .smsc-header) {
      background-image:none !important;
      background-color:transparent !important;
    }
  `;
}

// Show a temporary message.
function gpToast(msg) {
  let t = document.getElementById("gp-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "gp-toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("gp-show");
  setTimeout(() => t.classList.remove("gp-show"), 2400);
}

// Calculator.
let gtCalcExpr = "";
let gtCalcVal = "0";
let gtCalcJustEvaled = false;
let gtCalcAccumulator = null;
let gtCalcOperator = null;
let gtCalcReplaceValue = true;

const GT_CALC_BUTTONS = [
  { label: "AC", cls: "ac", action: "ac" },
  { label: "\u00b1", cls: "op", action: "negate" },
  { label: "%", cls: "op", action: "pct" },
  { label: "\u00f7", cls: "op", action: "op", val: "/" },
  { label: "7", cls: "", action: "num", val: "7" },
  { label: "8", cls: "", action: "num", val: "8" },
  { label: "9", cls: "", action: "num", val: "9" },
  { label: "\u00d7", cls: "op", action: "op", val: "*" },
  { label: "4", cls: "", action: "num", val: "4" },
  { label: "5", cls: "", action: "num", val: "5" },
  { label: "6", cls: "", action: "num", val: "6" },
  { label: "\u2212", cls: "op", action: "op", val: "-" },
  { label: "1", cls: "", action: "num", val: "1" },
  { label: "2", cls: "", action: "num", val: "2" },
  { label: "3", cls: "", action: "num", val: "3" },
  { label: "+", cls: "op", action: "op", val: "+" },
  { label: "0", cls: "span2", action: "num", val: "0" },
  { label: ",", cls: "", action: "dot" },
  { label: "=", cls: "eq", action: "eval" },
];

// ── Rapport: een nette samenvatting van je punten met Yalsify-watermerk, als pdf te downloaden ──
const GP_REPORT_NAME_KEY = "gg_report_name";
const GP_REPORT_W = 1240; // A4 op 150 dpi
const GP_REPORT_H = 1754;
const GP_REPORT_FONT = '"Inter", "Segoe UI", system-ui, -apple-system, Arial, sans-serif';

function gpReportParseScore(text) {
  const m = String(text || "").match(/^\s*([\d.,]+)\s*\/\s*([\d.,]+)\s*$/);
  if (!m) return null;
  const n = parseFloat(m[1].replace(",", "."));
  const d = parseFloat(m[2].replace(",", "."));
  return Number.isFinite(n) && Number.isFinite(d) && d > 0 ? { n, d } : null;
}

async function gpReportLoadRows() {
  const fromStorage = () =>
    new Promise((resolve) => {
      chrome.storage.local.get({ yalsifyGrades: null }, (stored) => {
        const grades = Array.isArray(stored.yalsifyGrades?.grades) ? stored.yalsifyGrades.grades : [];
        resolve(
          grades
            .map((g) => ({ ...gpReportParseScore(g.score), period: g.period || "Onbekend", course: g.course || "Vak", name: g.name || "Toets", date: g.date || "" }))
            .filter((row) => Number.isFinite(row.n))
        );
      });
    });
  if (/(^|\.)smartschool\.be$/i.test(location.hostname) && !gpIsLoginPage()) {
    try {
      const response = await fetch("/results/api/v1/evaluations?itemsOnPage=500", { credentials: "include" });
      if (response.ok) {
        const raw = await response.json();
        if (Array.isArray(raw)) {
          const rows = [];
          raw.forEach((evaluation) => {
            if (evaluation.type !== "normal") return;
            const score = gpReportParseScore(evaluation.graphic?.description);
            if (!score) return;
            (evaluation.courses || []).forEach((course) => {
              rows.push({
                ...score,
                period: evaluation.period?.name || "Onbekend",
                course: course.name || "Vak",
                name: evaluation.name || "Toets",
                date: evaluation.date || "",
              });
            });
          });
          return rows;
        }
      }
    } catch (error) {
      // Terugvallen op de laatst bewaarde punten.
    }
  }
  return fromStorage();
}

function gpReportModel(rows, period) {
  const used = rows.filter((row) => !period || row.period === period);
  const courses = new Map();
  const periods = new Map();
  let totalN = 0;
  let totalD = 0;
  used.forEach((row) => {
    totalN += row.n;
    totalD += row.d;
    if (!courses.has(row.course)) courses.set(row.course, { name: row.course, n: 0, d: 0, tests: [] });
    const course = courses.get(row.course);
    course.n += row.n;
    course.d += row.d;
    course.tests.push(row);
    if (!periods.has(row.period)) periods.set(row.period, { name: row.period, n: 0, d: 0 });
    const p = periods.get(row.period);
    p.n += row.n;
    p.d += row.d;
  });
  const list = [...courses.values()]
    .map((course) => {
      course.tests.sort((a, b) => String(a.date).localeCompare(String(b.date)));
      course.pct = (course.n / course.d) * 100;
      const tests = course.tests;
      course.trend = 0;
      if (tests.length >= 4) {
        const half = Math.floor(tests.length / 2);
        const pct = (part) => (part.reduce((s, t) => s + t.n, 0) / part.reduce((s, t) => s + t.d, 0)) * 100;
        const delta = pct(tests.slice(-half)) - pct(tests.slice(0, tests.length - half));
        course.trend = delta > 3 ? 1 : delta < -3 ? -1 : 0;
      }
      return course;
    })
    .sort((a, b) => a.name.localeCompare(b.name, "nl"));
  return {
    courses: list,
    periods: [...periods.values()].map((p) => ({ ...p, pct: (p.n / p.d) * 100 })),
    pct: totalD > 0 ? (totalN / totalD) * 100 : null,
    tests: used.length,
    period,
  };
}

function gpReportFmtPct(value) {
  return value == null ? "—" : `${value.toFixed(1).replace(".", ",")}%`;
}
function gpReportFmtNum(value) {
  return String(Math.round(value * 10) / 10).replace(".", ",");
}
function gpReportFmtDate(value) {
  const m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : value || "";
}
function gpReportColor(pct) {
  return pct >= 60 ? "#1c7a4a" : pct >= 50 ? "#b7791f" : "#c0392b";
}
function gpReportLabel(pct) {
  return pct >= 60 ? "Goed" : pct >= 50 ? "Voldoende" : "Risico";
}

function gpReportRender(model, studentName) {
  const pages = [];
  const M = 90;
  const CW = GP_REPORT_W - M * 2;
  const today = new Date().toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" });
  let canvas;
  let ctx;
  let y;

  const font = (size, weight = 400) => `${weight} ${size}px ${GP_REPORT_FONT}`;
  const fit = (text, maxWidth) => {
    let value = String(text);
    if (ctx.measureText(value).width <= maxWidth) return value;
    while (value.length > 1 && ctx.measureText(value + "…").width > maxWidth) value = value.slice(0, -1);
    return value + "…";
  };
  const logo = (x, top, size) => {
    ctx.save();
    ctx.fillStyle = "#ff5a1f";
    ctx.beginPath();
    ctx.roundRect(x, top, size, size, size * 0.24);
    ctx.fill();
    ctx.fillStyle = "#fff";
    const cell = size * 0.28;
    const gap = size * 0.08;
    const start = (size - cell * 2 - gap) / 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.roundRect(x + start + (i % 2) * (cell + gap), top + start + Math.floor(i / 2) * (cell + gap), cell, cell, cell * 0.22);
      ctx.fill();
    }
    ctx.restore();
  };
  const watermark = () => {
    ctx.save();
    ctx.translate(GP_REPORT_W / 2, GP_REPORT_H / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255, 90, 31, 0.085)";
    ctx.font = font(250, 800);
    ctx.fillText("YALSIFY", 0, 0);
    ctx.fillStyle = "rgba(255, 90, 31, 0.05)";
    ctx.font = font(54, 700);
    for (let row = -4; row <= 4; row += 1) {
      for (let col = -2; col <= 2; col += 1) {
        if (row === 0 && col === 0) continue;
        ctx.fillText("Yalsify", col * 520 + (row % 2) * 260, row * 300);
      }
    }
    ctx.restore();
  };
  const newPage = () => {
    canvas = document.createElement("canvas");
    canvas.width = GP_REPORT_W;
    canvas.height = GP_REPORT_H;
    ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, GP_REPORT_W, GP_REPORT_H);
    watermark();
    ctx.textBaseline = "alphabetic";
    pages.push(canvas);
    y = M;
  };
  const ensure = (height) => {
    if (y + height > GP_REPORT_H - 140) {
      newPage();
      return true;
    }
    return false;
  };
  const text = (value, x, baseline, size, weight, color, align = "left", maxWidth) => {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(maxWidth ? fit(value, maxWidth) : value, x, baseline);
  };
  const bar = (x, top, width, height, pct, color) => {
    ctx.fillStyle = "rgba(20, 30, 50, 0.09)";
    ctx.beginPath();
    ctx.roundRect(x, top, width, height, height / 2);
    ctx.fill();
    if (pct > 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, top, Math.max(height, (width * Math.min(pct, 100)) / 100), height, height / 2);
      ctx.fill();
    }
  };
  const heading = (title) => {
    ensure(110);
    text(title, M, y + 30, 30, 700, "#16233a");
    ctx.fillStyle = "#ff5a1f";
    ctx.fillRect(M, y + 46, 54, 4);
    y += 80;
  };

  newPage();
  // Kop
  logo(M, y, 64);
  text("Yalsify", M + 82, y + 44, 36, 700, "#16233a");
  text("Puntenrapport", GP_REPORT_W - M, y + 28, 22, 600, "#ff5a1f", "right");
  text(today, GP_REPORT_W - M, y + 58, 20, 400, "#6b7686", "right");
  y += 130;
  text("Puntenrapport", M, y, 58, 800, "#16233a");
  y += 48;
  const sub = [studentName, model.period || "Alle periodes"].filter(Boolean).join("  ·  ");
  text(sub, M, y, 26, 500, "#516074");
  y += 56;

  // Kerncijfers
  const sorted = [...model.courses].sort((a, b) => b.pct - a.pct);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const risk = model.courses.filter((c) => c.pct < 50).length;
  const boxes = [
    ["Gemiddelde", gpReportFmtPct(model.pct), model.pct == null ? "#16233a" : gpReportColor(model.pct)],
    ["Vakken", String(model.courses.length), "#16233a"],
    ["Toetsen", String(model.tests), "#16233a"],
    ["Risico (< 50%)", String(risk), risk ? "#c0392b" : "#1c7a4a"],
  ];
  const bw = (CW - 3 * 20) / 4;
  boxes.forEach(([label, value, color], i) => {
    const x = M + i * (bw + 20);
    ctx.fillStyle = "rgba(244, 246, 250, 0.82)";
    ctx.strokeStyle = "#dde3ec";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, 128, 16);
    ctx.fill();
    ctx.stroke();
    text(label, x + 22, y + 40, 20, 600, "#6b7686");
    text(value, x + 22, y + 98, 48, 800, color);
  });
  y += 160;
  if (best && model.courses.length > 1) {
    text(`Sterkste vak: ${best.name} (${gpReportFmtPct(best.pct)})`, M, y, 22, 500, "#1c7a4a", "left", CW);
    y += 34;
    text(`Zwakste vak: ${worst.name} (${gpReportFmtPct(worst.pct)})`, M, y, 22, 500, worst.pct < 50 ? "#c0392b" : "#b7791f", "left", CW);
    y += 54;
  } else {
    y += 20;
  }

  // Per periode
  if (!model.period && model.periods.length > 1) {
    heading("Gemiddelde per periode");
    model.periods.forEach((p) => {
      ensure(60);
      text(p.name, M, y + 22, 24, 500, "#16233a", "left", 330);
      bar(M + 350, y + 4, 520, 22, p.pct, gpReportColor(p.pct));
      text(gpReportFmtPct(p.pct), M + CW, y + 24, 24, 700, gpReportColor(p.pct), "right");
      y += 56;
    });
    y += 20;
  }

  // Per vak
  const courseHeader = () => {
    ctx.strokeStyle = "#cfd6e1";
    ctx.lineWidth = 2;
    text("VAK", M, y + 20, 17, 700, "#6b7686");
    text("TOETSEN", M + 470, y + 20, 17, 700, "#6b7686", "center");
    text("PUNTEN", M + 580, y + 20, 17, 700, "#6b7686", "center");
    text("GEMIDDELDE", M + 960, y + 20, 17, 700, "#6b7686", "right");
    text("STATUS", M + CW, y + 20, 17, 700, "#6b7686", "right");
    ctx.beginPath();
    ctx.moveTo(M, y + 34);
    ctx.lineTo(M + CW, y + 34);
    ctx.stroke();
    y += 50;
  };
  heading("Resultaten per vak");
  courseHeader();
  if (!model.courses.length) {
    text("Er zijn nog geen punten gevonden.", M, y + 30, 24, 400, "#6b7686");
    y += 60;
  }
  model.courses.forEach((course) => {
    if (ensure(66)) courseHeader();
    const color = gpReportColor(course.pct);
    text(course.name, M, y + 28, 24, 600, "#16233a", "left", 380);
    text(String(course.tests.length), M + 470, y + 28, 22, 400, "#516074", "center");
    text(`${gpReportFmtNum(course.n)}/${gpReportFmtNum(course.d)}`, M + 580, y + 28, 20, 400, "#516074", "center");
    bar(M + 650, y + 12, 130, 14, course.pct, color);
    text(gpReportFmtPct(course.pct), M + 960, y + 28, 24, 700, color, "right");
    const arrow = course.trend > 0 ? "↑ " : course.trend < 0 ? "↓ " : "";
    text(arrow + gpReportLabel(course.pct), M + CW, y + 28, 21, 700, color, "right");
    ctx.strokeStyle = "#e6eaf1";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(M, y + 48);
    ctx.lineTo(M + CW, y + 48);
    ctx.stroke();
    y += 62;
  });
  if (model.courses.some((c) => c.trend)) {
    y += 6;
    text("↑ stijgende trend   ↓ dalende trend (laatste toetsen t.o.v. de eerste)", M, y + 16, 18, 400, "#6b7686");
    y += 40;
  }

  // Alle toetsen
  if (model.courses.length) {
    newPage();
    heading("Alle toetsen");
    model.courses.forEach((course) => {
      ensure(130);
      text(course.name, M, y + 24, 26, 700, "#16233a", "left", CW - 200);
      text(gpReportFmtPct(course.pct), M + CW, y + 24, 24, 700, gpReportColor(course.pct), "right");
      y += 44;
      course.tests.forEach((test) => {
        ensure(46);
        const pct = (test.n / test.d) * 100;
        text(gpReportFmtDate(test.date), M + 10, y + 22, 20, 400, "#6b7686");
        text(test.name, M + 170, y + 22, 21, 400, "#16233a", "left", 560);
        text(`${gpReportFmtNum(test.n)}/${gpReportFmtNum(test.d)}`, M + 900, y + 22, 21, 500, "#516074", "right");
        text(gpReportFmtPct(pct), M + CW, y + 22, 21, 700, gpReportColor(pct), "right");
        ctx.strokeStyle = "#eef1f6";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(M, y + 36);
        ctx.lineTo(M + CW, y + 36);
        ctx.stroke();
        y += 42;
      });
      y += 26;
    });
  }

  // Voetnoot + voettekst op elke pagina
  ensure(80);
  text("Dit rapport is automatisch gemaakt door Yalsify op basis van je Smartschool-resultaten. Het is geen officieel schoolrapport.", M, y + 10, 17, 400, "#6b7686", "left", CW);
  pages.forEach((page, index) => {
    ctx = page.getContext("2d");
    ctx.strokeStyle = "#dde3ec";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, GP_REPORT_H - 100);
    ctx.lineTo(M + CW, GP_REPORT_H - 100);
    ctx.stroke();
    text(`Gemaakt met Yalsify  ·  ${today}`, M, GP_REPORT_H - 62, 19, 500, "#6b7686");
    text(`Pagina ${index + 1} van ${pages.length}`, M + CW, GP_REPORT_H - 62, 19, 500, "#6b7686", "right");
  });
  return pages;
}

// Eenvoudige pdf-schrijver: elke pagina is een jpeg-afbeelding op A4.
function gpReportPdfBlob(canvases) {
  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [];
  let length = 0;
  const push = (data) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  const begin = (id) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
  };
  const jpegs = canvases.map((canvas) => {
    const binary = atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  });
  const W = 595.28;
  const H = 841.89;
  push("%PDF-1.4\n");
  begin(1);
  push("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  begin(2);
  push(`<< /Type /Pages /Count ${canvases.length} /Kids [${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>\nendobj\n`);
  canvases.forEach((canvas, i) => {
    const page = 3 + i * 3;
    const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    begin(page);
    push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${page + 2} 0 R >> >> /Contents ${page + 1} 0 R >>\nendobj\n`);
    begin(page + 1);
    push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
    begin(page + 2);
    push(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegs[i].length} >>\nstream\n`);
    push(jpegs[i]);
    push("\nendstream\nendobj\n");
  });
  const count = 3 + canvases.length * 3;
  const xref = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id += 1) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

function gpBuildReport(modal) {
  if (!document.getElementById("gp-report-style")) {
    const style = document.createElement("style");
    style.id = "gp-report-style";
    style.textContent = `
      #gp-panel-rapport .gp-rep-bar { display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:10px; }
      #gp-panel-rapport .gp-rep-field { display:flex;flex-direction:column;gap:4px;flex:1 1 160px;min-width:140px; }
      #gp-panel-rapport .gp-rep-field span { font-size:.72rem;font-weight:600;opacity:.75; }
      #gp-panel-rapport .gp-rep-actions { display:flex;gap:8px;flex-wrap:wrap; }
      #gp-panel-rapport .gp-rep-status { min-height:18px;margin:2px 0 10px;font-size:.78rem;opacity:.8; }
      #gp-panel-rapport .gp-rep-pages { display:flex;flex-direction:column;gap:14px;align-items:center; }
      #gp-panel-rapport .gp-rep-pages canvas { width:100%;max-width:640px;height:auto;background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:4px;box-shadow:0 2px 10px rgba(0,0,0,.12); }
    `;
    document.head.appendChild(style);
  }
  const nameInput = modal.querySelector("#gp-rep-name");
  const periodSelect = modal.querySelector("#gp-rep-period");
  const status = modal.querySelector("#gp-rep-status");
  const pagesEl = modal.querySelector("#gp-rep-pages");
  const pdfButton = modal.querySelector("#gp-rep-pdf");
  const refreshButton = modal.querySelector("#gp-rep-refresh");
  if (!nameInput || !periodSelect || !pagesEl) return;
  let rows = [];
  let pages = [];
  let loaded = false;

  const draw = () => {
    const model = gpReportModel(rows, periodSelect.value);
    pages = gpReportRender(model, nameInput.value.trim());
    pagesEl.replaceChildren(...pages);
    pdfButton.disabled = !rows.length;
    status.textContent = rows.length
      ? `${model.tests} toetsen in ${model.courses.length} vakken · ${pages.length} ${pages.length === 1 ? "pagina" : "pagina's"}`
      : "Geen punten gevonden. Log in op Smartschool en probeer opnieuw.";
  };
  const load = async () => {
    status.textContent = "Punten worden geladen…";
    refreshButton.disabled = true;
    try {
      rows = await gpReportLoadRows();
      const current = periodSelect.value;
      const periods = [...new Set(rows.map((row) => row.period))];
      periodSelect.replaceChildren(new Option("Alle periodes", ""), ...periods.map((p) => new Option(p, p)));
      if (periods.includes(current)) periodSelect.value = current;
      loaded = true;
      draw();
    } catch (error) {
      status.textContent = "Het rapport kon niet gemaakt worden.";
    } finally {
      refreshButton.disabled = false;
    }
  };

  chrome.storage.local.get({ [GP_REPORT_NAME_KEY]: "" }, (stored) => {
    nameInput.value = stored[GP_REPORT_NAME_KEY] || "";
  });
  nameInput.addEventListener("input", () => {
    chrome.storage.local.set({ [GP_REPORT_NAME_KEY]: nameInput.value.trim().slice(0, 40) });
    if (loaded) draw();
  });
  periodSelect.addEventListener("change", () => loaded && draw());
  refreshButton.addEventListener("click", load);
  pdfButton.addEventListener("click", () => {
    if (!pages.length) return;
    try {
      const blob = gpReportPdfBlob(pages);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Yalsify-rapport-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      status.textContent = "Pdf gedownload.";
    } catch (error) {
      status.textContent = "De pdf kon niet gemaakt worden.";
    }
  });
  // Pas laden zodra het paneel voor het eerst geopend wordt.
  new MutationObserver(() => {
    if (!loaded && modal.querySelector("#gp-panel-rapport")?.classList.contains("gp-show")) load();
  }).observe(modal.querySelector("#gp-panel-rapport"), { attributes: true, attributeFilter: ["class"] });
}

function gpBuildCalc(m) {
  const grid = m.querySelector("#gt-calc-grid");
  m.querySelector("#gt-val").textContent = gtCalcVal.replace(".", ",");
  m.querySelector("#gt-expr").textContent = gtCalcExpr;
  GT_CALC_BUTTONS.forEach((b) => {
    const btn = document.createElement("button");
    btn.className = "gt-calc-btn " + b.cls;
    btn.textContent = b.label;
    btn.type = "button";
    btn.addEventListener("click", () => gpCalcPress(b, m));
    grid.appendChild(btn);
  });
}

function gpCalcPress(b, m) {
  const valEl = m.querySelector("#gt-val");
  const exprEl = m.querySelector("#gt-expr");

  if (b.action === "ac") {
    gtCalcExpr = "";
    gtCalcVal = "0";
    gtCalcJustEvaled = false;
    gtCalcAccumulator = null;
    gtCalcOperator = null;
    gtCalcReplaceValue = true;
    exprEl.textContent = "";
  } else if (b.action === "num") {
    if (gtCalcJustEvaled) {
      gtCalcExpr = "";
      gtCalcAccumulator = null;
      gtCalcOperator = null;
      exprEl.textContent = "";
    }
    if (gtCalcReplaceValue || gtCalcJustEvaled || gtCalcVal === "Fout") {
      gtCalcVal = b.val;
      gtCalcReplaceValue = false;
      gtCalcJustEvaled = false;
      if (!gtCalcOperator) {
        gtCalcExpr = "";
        exprEl.textContent = "";
      }
    } else if (gtCalcVal.replace("-", "").replace(".", "").length < 14) {
      gtCalcVal = gtCalcVal === "0" ? b.val : gtCalcVal + b.val;
    }
  } else if (b.action === "dot") {
    if (gtCalcJustEvaled) {
      gtCalcExpr = "";
      gtCalcAccumulator = null;
      gtCalcOperator = null;
      exprEl.textContent = "";
    }
    if (gtCalcReplaceValue || gtCalcJustEvaled || gtCalcVal === "Fout") {
      gtCalcVal = "0.";
      gtCalcReplaceValue = false;
      gtCalcJustEvaled = false;
      if (!gtCalcOperator) {
        gtCalcExpr = "";
        exprEl.textContent = "";
      }
    } else if (!gtCalcVal.includes(".")) {
      gtCalcVal += ".";
    }
  } else if (b.action === "op") {
    if (gtCalcVal === "Fout") {
      gtCalcVal = "0";
      gtCalcAccumulator = null;
    }
    const currentValue = Number(gtCalcVal);
    if (!Number.isFinite(currentValue)) return;
    if (gtCalcOperator && !gtCalcReplaceValue) {
      const result = gpCalcOperate(gtCalcAccumulator, currentValue, gtCalcOperator);
      if (result === null) {
        gtCalcVal = "Fout";
        gtCalcExpr = "";
        gtCalcAccumulator = null;
        gtCalcOperator = null;
        gtCalcReplaceValue = true;
        exprEl.textContent = "Kan niet delen door nul";
        valEl.textContent = gtCalcVal;
        return;
      }
      gtCalcAccumulator = result;
      gtCalcVal = gpCalcFormat(result);
    } else {
      gtCalcAccumulator = currentValue;
    }
    gtCalcExpr = `${gpCalcFormat(gtCalcAccumulator)} ${b.val}`;
    exprEl.textContent = gtCalcExpr;
    gtCalcOperator = b.val;
    gtCalcReplaceValue = true;
    gtCalcJustEvaled = false;
  } else if (b.action === "negate") {
    if (gtCalcVal !== "0" && gtCalcVal !== "Fout") {
      gtCalcVal = gtCalcVal.startsWith("-") ? gtCalcVal.slice(1) : `-${gtCalcVal}`;
    }
    gtCalcReplaceValue = false;
    gtCalcJustEvaled = false;
  } else if (b.action === "pct") {
    const n = Number(gtCalcVal);
    gtCalcVal = Number.isFinite(n) ? gpCalcFormat(n / 100) : "0";
    gtCalcReplaceValue = false;
    gtCalcJustEvaled = false;
  } else if (b.action === "eval") {
    if (gtCalcOperator && !gtCalcReplaceValue) {
      const right = Number(gtCalcVal);
      const result = gpCalcOperate(gtCalcAccumulator, right, gtCalcOperator);
      if (result === null) {
        gtCalcVal = "Fout";
        exprEl.textContent = "Kan niet delen door nul";
        gtCalcAccumulator = null;
        gtCalcOperator = null;
      } else {
        exprEl.textContent = `${gpCalcFormat(gtCalcAccumulator)} ${gtCalcOperator} ${gpCalcFormat(right)} =`;
        gtCalcVal = gpCalcFormat(result);
        gtCalcAccumulator = result;
        gtCalcOperator = null;
      }
    }
    gtCalcReplaceValue = true;
    gtCalcJustEvaled = true;
  }

  valEl.textContent = gtCalcVal.replace(".", ",");
}

function gpCalcOperate(left, right, operator) {
  if (!Number.isFinite(left) || !Number.isFinite(right)) return null;
  let result;
  if (operator === "+") result = left + right;
  else if (operator === "-") result = left - right;
  else if (operator === "*") result = left * right;
  else if (operator === "/") {
    if (right === 0) return null;
    result = left / right;
  } else return null;
  return Number.isFinite(result) ? Number(result.toPrecision(12)) : null;
}

function gpCalcFormat(value) {
  return String(Number(value.toPrecision(12)));
}

// Flashcards are stored in this browser profile and reviewed one due card at a time.
function gpNormalizeFlashcards(value) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 500)
    .map((card) => ({
      id: typeof card?.id === "string" ? card.id : crypto.randomUUID(),
      deck: typeof card?.deck === "string" ? card.deck.slice(0, 50) : "Algemeen",
      front: typeof card?.front === "string" ? card.front.slice(0, 1000) : "",
      back: typeof card?.back === "string" ? card.back.slice(0, 2000) : "",
      streak: Number.isInteger(card?.streak) && card.streak >= 0 ? Math.min(card.streak, 20) : 0,
      dueAt: Number.isFinite(card?.dueAt) ? card.dueAt : 0,
    }))
    .filter((card) => card.front.trim() && card.back.trim());
}

function gpBuildFlashcards(modal) {
  const deckInput = modal.querySelector("#gp-flash-deck");
  const frontInput = modal.querySelector("#gp-flash-front");
  const backInput = modal.querySelector("#gp-flash-back");
  const status = modal.querySelector("#gp-flash-status");
  const list = modal.querySelector("#gp-flash-list");
  const count = modal.querySelector("#gp-flash-count");
  const cardView = modal.querySelector("#gp-flash-card");
  const face = modal.querySelector("#gp-flash-face");
  const deckLabel = modal.querySelector("#gp-flash-current-deck");
  const empty = modal.querySelector("#gp-flash-empty");
  const rating = modal.querySelector("#gp-flash-rating");
  const progress = modal.querySelector("#gp-flash-progress");
  let cards = [];
  let session = [];
  let sessionIndex = 0;
  let showingAnswer = false;

  const save = (callback) => chrome.storage.local.set({ [GP_FLASHCARDS_KEY]: cards }, callback);
  const render = () => {
    const now = Date.now();
    const due = cards.filter((card) => card.dueAt <= now).length;
    count.textContent = `${cards.length} ${cards.length === 1 ? "kaart" : "kaarten"} · ${due} om te oefenen`;
    list.replaceChildren();
    cards.forEach((card) => {
      const row = document.createElement("li");
      const text = document.createElement("div");
      text.className = "gp-flash-list-text";
      const prompt = document.createElement("strong");
      prompt.textContent = card.front;
      const meta = document.createElement("span");
      meta.textContent = `${card.deck} · ${card.streak} ${card.streak === 1 ? "herhaling" : "herhalingen"}`;
      text.append(prompt, meta);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "gp-flash-delete";
      remove.textContent = "Verwijderen";
      remove.setAttribute("aria-label", `Flashcard verwijderen: ${card.front.slice(0, 60)}`);
      remove.addEventListener("click", () => {
        cards = cards.filter((item) => item.id !== card.id);
        session = session.filter((item) => item.id !== card.id);
        save(render);
        if (sessionIndex >= session.length) endSession("Kaart verwijderd.");
        else showCard();
      });
      row.append(text, remove);
      list.append(row);
    });
    if (!cards.length) {
      const item = document.createElement("li");
      item.className = "gp-flash-empty";
      item.textContent = "Je hebt nog geen kaarten.";
      list.append(item);
    }
  };

  const endSession = (message) => {
    session = [];
    sessionIndex = 0;
    cardView.hidden = true;
    empty.hidden = false;
    empty.textContent =
      message ||
      (cards.length ? "Alles geoefend. Goed bezig!" : "Maak eerst een kaart om te beginnen.");
    render();
  };
  const showCard = () => {
    if (sessionIndex >= session.length) return endSession();
    const card = cards.find((item) => item.id === session[sessionIndex].id);
    if (!card) {
      sessionIndex++;
      return showCard();
    }
    showingAnswer = false;
    cardView.hidden = false;
    empty.hidden = true;
    rating.hidden = true;
    face.textContent = card.front;
    deckLabel.textContent = card.deck;
    progress.textContent = `Kaart ${sessionIndex + 1} van ${session.length}`;
    modal.querySelector("#gp-flash-reveal").hidden = false;
  };

  modal.querySelector("#gp-flash-add").addEventListener("click", () => {
    const front = frontInput.value.trim();
    const back = backInput.value.trim();
    if (!front || !back) {
      status.textContent = "Vul zowel een voorkant als een antwoord in.";
      return;
    }
    if (cards.length >= 500) {
      status.textContent = "Je kunt maximaal 500 kaarten bewaren.";
      return;
    }
    cards.unshift({
      id: crypto.randomUUID(),
      deck: deckInput.value.trim().slice(0, 50) || "Algemeen",
      front,
      back,
      streak: 0,
      dueAt: 0,
    });
    save(() => {
      if (chrome.runtime.lastError) {
        status.textContent = "Opslaan is niet gelukt.";
        return;
      }
      frontInput.value = "";
      backInput.value = "";
      status.textContent = "Kaart opgeslagen.";
      render();
      frontInput.focus();
    });
  });
  modal.querySelector("#gp-flash-start").addEventListener("click", () => {
    session = cards.filter((card) => card.dueAt <= Date.now()).map((card) => ({ id: card.id }));
    for (let i = session.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [session[i], session[j]] = [session[j], session[i]];
    }
    sessionIndex = 0;
    if (!session.length) {
      const next = cards
        .filter((card) => card.dueAt > Date.now())
        .sort((a, b) => a.dueAt - b.dueAt)[0];
      endSession(
        next
          ? `Geen kaarten om nu te oefenen. De volgende komt beschikbaar op ${new Date(next.dueAt).toLocaleString("nl-BE")}.`
          : "Maak eerst een kaart om te beginnen."
      );
      return;
    }
    showCard();
  });
  modal.querySelector("#gp-flash-reveal").addEventListener("click", () => {
    const current = cards.find((item) => item.id === session[sessionIndex]?.id);
    if (!current) return endSession();
    showingAnswer = true;
    face.textContent = current.back;
    rating.hidden = false;
    modal.querySelector("#gp-flash-reveal").hidden = true;
  });
  modal.querySelector("#gp-flash-again").addEventListener("click", () => {
    const current = cards.find((item) => item.id === session[sessionIndex]?.id);
    if (!current || !showingAnswer) return;
    current.streak = 0;
    current.dueAt = Date.now() + 5 * 60 * 1000;
    sessionIndex++;
    save(() => {
      render();
      showCard();
    });
  });
  modal.querySelector("#gp-flash-known").addEventListener("click", () => {
    const current = cards.find((item) => item.id === session[sessionIndex]?.id);
    if (!current || !showingAnswer) return;
    current.streak++;
    const intervals = [1, 3, 7, 14, 30];
    const days = intervals[Math.min(current.streak - 1, intervals.length - 1)];
    current.dueAt = Date.now() + days * 24 * 60 * 60 * 1000;
    sessionIndex++;
    save(() => {
      render();
      showCard();
    });
  });
  chrome.storage.local.get({ [GP_FLASHCARDS_KEY]: [] }, (result) => {
    cards = gpNormalizeFlashcards(result[GP_FLASHCARDS_KEY]);
    render();
    if (cards.length)
      empty.textContent = "Klik op Start oefenen om kaarten te herhalen die aan de beurt zijn.";
  });
}

// Notepad.
function gpBuildNote(m) {
  const area = m.querySelector("#gt-note");
  const status = m.querySelector("#gt-note-status");

  chrome.storage.local.get({ [GT_NOTE_KEY]: "" }, (r) => {
    area.value = r[GT_NOTE_KEY] || "";
  });

  m.querySelector("#gt-note-save").addEventListener("click", () => {
    chrome.storage.local.set({ [GT_NOTE_KEY]: area.value }, () => {
      status.textContent = "Opgeslagen";
      setTimeout(() => {
        status.textContent = "";
      }, 2000);
    });
  });

  m.querySelector("#gt-note-clear").addEventListener("click", () => {
    if (!area.value || confirm("Notities wissen?")) {
      area.value = "";
      chrome.storage.local.set({ [GT_NOTE_KEY]: "" });
      status.textContent = "";
    }
  });

  let gpNoteTimer = null;
  area.addEventListener("input", () => {
    clearTimeout(gpNoteTimer);
    status.textContent = "…";
    gpNoteTimer = setTimeout(() => {
      chrome.storage.local.set({ [GT_NOTE_KEY]: area.value }, () => {
        status.textContent = "Automatisch opgeslagen";
        setTimeout(() => {
          status.textContent = "";
        }, 1500);
      });
    }, 1500);
  });
}

// Countdown timer.
let gpTimerInterval = null;
let gpTimerRemaining = 0;
let gpTimerRunning = false;

function gpBuildTimer(m) {
  const disp = m.querySelector("#gt-timer-disp");
  const startBtn = m.querySelector("#gt-timer-start");
  const resetBtn = m.querySelector("#gt-timer-reset");
  const lbl = m.querySelector("#gt-timer-lbl");

  function gpTimerUpdate() {
    const h = Math.floor(gpTimerRemaining / 3600);
    const min = Math.floor((gpTimerRemaining % 3600) / 60);
    const s = gpTimerRemaining % 60;
    disp.textContent =
      String(h).padStart(2, "0") +
      ":" +
      String(min).padStart(2, "0") +
      ":" +
      String(s).padStart(2, "0");
  }

  function gpTimerReadInputs() {
    const h = parseInt(m.querySelector("#gt-t-h").value) || 0;
    const min = parseInt(m.querySelector("#gt-t-m").value) || 0;
    const s = parseInt(m.querySelector("#gt-t-s").value) || 0;
    return h * 3600 + min * 60 + s;
  }

  startBtn.addEventListener("click", () => {
    if (gpTimerRunning) {
      clearInterval(gpTimerInterval);
      gpTimerInterval = null;
      gpTimerRunning = false;
      startBtn.textContent = "Hervatten";
      startBtn.classList.add("start");
      lbl.textContent = "Gepauzeerd";
      disp.classList.remove("running", "done");
      return;
    }

    if (!gpTimerRemaining) {
      gpTimerRemaining = gpTimerReadInputs();
      if (!gpTimerRemaining) {
        lbl.textContent = "Stel een tijd in.";
        return;
      }
    }

    gpTimerRunning = true;
    startBtn.textContent = "Pauzeren";
    startBtn.classList.add("start");
    disp.classList.add("running");
    disp.classList.remove("done");
    lbl.textContent = "";
    gpTimerUpdate();

    gpTimerInterval = setInterval(() => {
      gpTimerRemaining--;
      gpTimerUpdate();
      if (gpTimerRemaining <= 0) {
        clearInterval(gpTimerInterval);
        gpTimerInterval = null;
        gpTimerRunning = false;
        gpTimerRemaining = 0;
        disp.classList.remove("running");
        disp.classList.add("done");
        startBtn.textContent = "Start";
        lbl.textContent = "Tijd is om!";
      }
    }, 1000);
  });

  resetBtn.addEventListener("click", () => {
    clearInterval(gpTimerInterval);
    gpTimerInterval = null;
    gpTimerRunning = false;
    gpTimerRemaining = 0;
    startBtn.textContent = "Start";
    startBtn.classList.add("start");
    disp.classList.remove("running", "done");
    lbl.textContent = "";
    gpTimerUpdate();
  });
  let pomoInterval = null;
  let pomoRunning = false;
  let pomoBreak = false;
  let pomoCount = 0;
  let pomoRemaining = 25 * 60;
  let pomoPhaseLength = 25 * 60;
  let pomoEndsAt = 0;
  const pomoDisp = m.querySelector("#gt-pomo-disp");
  const pomoMode = m.querySelector("#gt-pomo-mode");
  const pomoStatus = m.querySelector("#gt-pomo-status");
  const pomoToggle = m.querySelector("#gt-pomo-toggle");
  const pomoSkip = m.querySelector("#gt-pomo-skip");
  const pomoReset = m.querySelector("#gt-pomo-reset");
  const pomoRounds = m.querySelector("#gt-pomo-rounds");
  const pomoProgress = m.querySelector(".gt-pomo-progress");
  const pomoProgressFill = m.querySelector("#gt-pomo-progress-fill");
  const pomoSetting = (selector, fallback) => {
    const input = m.querySelector(selector);
    const maximum = Number(input.max) || 180;
    const minutes = Math.max(1, Math.min(maximum, Number(input.value) || fallback));
    input.value = String(minutes);
    return minutes * 60;
  };
  const pomoDuration = () =>
    pomoBreak
      ? pomoCount > 0 && pomoCount % 4 === 0
        ? pomoSetting("#gt-pomo-long", 15)
        : pomoSetting("#gt-pomo-short", 5)
      : pomoSetting("#gt-pomo-focus", 25);
  const pomoPhaseName = () =>
    pomoBreak
      ? pomoCount > 0 && pomoCount % 4 === 0
        ? "Lange pauze"
        : "Korte pauze"
      : `Focusblok · ${(pomoCount % 4) + 1}/4`;
  const pomoRender = () => {
    if (pomoRunning) pomoRemaining = Math.max(0, Math.ceil((pomoEndsAt - Date.now()) / 1000));
    const minutes = Math.floor(pomoRemaining / 60);
    const seconds = pomoRemaining % 60;
    pomoDisp.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    pomoMode.textContent = pomoPhaseName();
    pomoRounds.textContent = `${pomoCount} ${pomoCount === 1 ? "focusblok" : "focusblokken"} voltooid`;
    pomoToggle.textContent = pomoRunning
      ? "Pauzeren"
      : pomoRemaining === 0
        ? "Start volgende fase"
        : "Start";
    const progress = pomoPhaseLength
      ? Math.min(100, Math.max(0, ((pomoPhaseLength - pomoRemaining) / pomoPhaseLength) * 100))
      : 0;
    pomoProgressFill.style.width = `${progress}%`;
    pomoProgress.setAttribute("aria-valuenow", String(Math.round(progress)));
    pomoDisp.classList.toggle("running", pomoRunning);
    pomoDisp.classList.toggle("done", pomoRemaining === 0);
    gpHomePomoControls?.render({
      time: pomoDisp.textContent,
      phase: pomoPhaseName(),
      running: pomoRunning,
      progress,
      rounds: pomoCount,
      done: pomoRemaining === 0,
    });
  };
  const pomoStopInterval = () => {
    if (pomoInterval !== null) clearInterval(pomoInterval);
    pomoInterval = null;
  };
  const pomoNotify = (phase) => {
    try {
      chrome.runtime.sendMessage({ type: "yalsify-pomodoro-complete", phase });
    } catch {}
  };
  const pomoChangePhase = ({ skipped = false } = {}) => {
    pomoStopInterval();
    pomoRunning = false;
    if (pomoBreak) {
      pomoBreak = false;
      pomoRemaining = pomoDuration();
      pomoPhaseLength = pomoRemaining;
      pomoStatus.textContent = skipped
        ? "Pauze beëindigd. Klaar voor een nieuw focusblok?"
        : "Pauze voorbij. Klaar voor een nieuw focusblok?";
    } else {
      pomoCount++;
      pomoBreak = true;
      pomoRemaining = pomoDuration();
      pomoPhaseLength = pomoRemaining;
      pomoStatus.textContent = skipped
        ? "Focusblok overgeslagen. Neem pauze of start verder."
        : "Focusblok afgerond. Tijd voor een pauze.";
    }
    if (!skipped) pomoNotify(pomoBreak ? "focus" : "break");
    pomoRender();
  };
  const pomoTick = () => {
    pomoRender();
    if (pomoRemaining > 0) return;
    pomoChangePhase();
  };
  pomoToggle.addEventListener("click", () => {
    if (pomoRunning) {
      pomoRender();
      pomoStopInterval();
      pomoRunning = false;
      pomoStatus.textContent = "Gepauzeerd";
      pomoRender();
      return;
    }
    if (pomoRemaining <= 0) {
      pomoRemaining = pomoDuration();
      pomoPhaseLength = pomoRemaining;
    }
    pomoEndsAt = Date.now() + pomoRemaining * 1000;
    pomoRunning = true;
    pomoStatus.textContent = "";
    pomoRender();
    pomoInterval = setInterval(pomoTick, 1000);
  });
  pomoSkip.addEventListener("click", () => pomoChangePhase({ skipped: true }));
  pomoReset.addEventListener("click", () => {
    pomoStopInterval();
    pomoRunning = false;
    pomoBreak = false;
    pomoCount = 0;
    pomoRemaining = pomoDuration();
    pomoPhaseLength = pomoRemaining;
    pomoStatus.textContent = "";
    pomoRender();
  });
  ["#gt-pomo-focus", "#gt-pomo-short", "#gt-pomo-long"].forEach((selector) => {
    m.querySelector(selector).addEventListener("change", () => {
      if (!pomoRunning) {
        pomoRemaining = pomoDuration();
        pomoPhaseLength = pomoRemaining;
        pomoStatus.textContent = "Tijd aangepast.";
        pomoRender();
      }
    });
  });
  pomoRender();
  gpHomePomoControls = {
    render: (state) => {
      gpHomePomoSnapshot = state;
      const host = document.getElementById(GP_HOME_POMO_ID);
      const shadow = host?.shadowRoot;
      if (!shadow) return;
      shadow.querySelector(".time").textContent = state.time;
      shadow.querySelector(".phase").textContent = state.phase;
      shadow.querySelector(".rounds").textContent =
        `${state.rounds} ${state.rounds === 1 ? "focusblok" : "focusblokken"} voltooid`;
      shadow.querySelector(".progress span").style.width = `${state.progress}%`;
      shadow
        .querySelector(".progress")
        .setAttribute("aria-valuenow", String(Math.round(state.progress)));
      shadow.querySelector(".toggle").textContent = state.running
        ? "Pauzeren"
        : state.done
          ? "Volgende fase"
          : "Start focusblok";
      shadow.querySelector(".summary-action").textContent = state.running
        ? "Focus pauzeren"
        : "Pomodoro starten";
      shadow.querySelector(".time").classList.toggle("running", state.running);
    },
    toggle: () => pomoToggle.click(),
    reset: () => pomoReset.click(),
    settings: () => gpOpen("timer"),
  };
  gpInstallHomePomodoro();
}

function gpIsHomePage() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  if (/^\/(?:index\.php)?$/i.test(path)) {
    const module = new URLSearchParams(location.search).get("module") || "";
    if (!module || /^(start|home|dashboard|homepage)$/i.test(module)) return true;
  }
  const topnav = gpFindTopnav();
  const start = [...(topnav?.querySelectorAll("a,button,[role='menuitem']") || [])].find(
    (item) => item.textContent.trim().toLocaleLowerCase("nl-NL") === "start"
  );
  if (
    start &&
    (start.matches(".active,[aria-current='page'],[aria-selected='true']") ||
      start.closest(".active,[aria-current='page'],[aria-selected='true']"))
  )
    return true;
  return Boolean(
    document.body?.innerText?.includes("In de kijker") &&
      document.querySelector(
        "[class*='calendar'],[id*='calendar'],[class*='kalender'],[id*='kalender']"
      )
  );
}

function gpIsLoginPage() {
  const path = location.pathname.toLocaleLowerCase("nl-NL");
  if (/\/(login|log-in|aanmelden|signin|sign-in|auth)(\/|$)/.test(path)) return true;
  const password = document.querySelector("input[type='password']");
  return Boolean(
    password &&
      (!gpFindTopnav() || /inloggen|aanmelden|wachtwoord/i.test(document.body?.innerText || ""))
  );
}

function gpFindHomePomodoroTarget() {
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
  const main = [...document.querySelectorAll("main,[role='main']")].find(
    (node) => node !== document.body && node.getClientRects().length > 0
  );
  if (main) return { parent: main, before: main.firstElementChild };

  const candidates = [
    ...document.querySelectorAll(
      ".col-md-6,.col-sm-6,.col-lg-6,[class*='column'],[class*='content']"
    ),
  ]
    .filter((node) => !node.closest(`#${GP_HOME_POMO_ID}`) && node !== document.body)
    .map((node) => ({ node, rect: node.getBoundingClientRect() }))
    .filter(
      ({ rect }) =>
        rect.width >= Math.min(280, viewportWidth * 0.3) &&
        rect.height > 120 &&
        rect.top < window.innerHeight
    )
    .sort(
      (a, b) =>
        Math.abs(a.rect.left + a.rect.width / 2 - viewportWidth / 2) -
          Math.abs(b.rect.left + b.rect.width / 2 - viewportWidth / 2) ||
        a.rect.width - b.rect.width
    );
  const column = candidates[0]?.node;
  if (!column) return null;
  return { parent: column, before: column.firstElementChild };
}

function gpInstallHomePomodoro() {
  if (!gpHomeSummaryVisible || !gpHomePomoControls || !gpIsHomePage()) return;
  let host = document.getElementById(GP_HOME_POMO_ID);
  if (host?.isConnected) {
    gpHomePomoControls.render(gpHomePomoSnapshot);
    return;
  }
  const target = gpFindHomePomodoroTarget();
  if (!target?.parent) return;

  host = document.createElement("div");
  host.id = GP_HOME_POMO_ID;
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { display:block; margin:0 0 12px; color:#263246; font-family:inherit; font-size:14px; line-height:1.45; }
      * { box-sizing:border-box; }
      .card { overflow:hidden; border:1px solid #ded8cb; border-radius:3px; background:#fffdf8; }
      .head { display:flex; align-items:center; gap:10px; padding:13px 20px 5px; }
      .logo { width:25px; height:25px; object-fit:contain; }
      .title { flex:1; min-width:0; color:#263246; font-family:Georgia,"Times New Roman",serif; font-size:19px; font-weight:600; }
      .intro { margin:0; padding:10px 20px 7px; color:#6e6c63; font-size:13px; font-weight:400; }
      .widgets { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; padding:0 20px 17px; }
      .home-widget { min-width:0; }
      .home-widget[data-home-widget="overview"],.home-widget[data-home-widget="grades"] { grid-column:1 / -1; }
      .summary { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:0; padding:8px 11px; border:1px solid #ded8cb; border-radius:3px; background:#fff; font-size:13px; }
      .grade-section { padding:10px 12px; border:1px solid #ded8cb; border-radius:3px; background:#fff; }
      .grade-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:7px; color:var(--blue); font-size:12px; font-weight:650; }
      .grade-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
      .grade-stat { min-width:0; min-height:70px; padding:9px 11px; border:1px solid #e8e2d7; border-radius:3px; background:#fcfaf5; }
      .grade-label { display:block; margin-bottom:4px; color:#6e6c63; font-size:10px; font-weight:600; }
      .grade-value { display:block; overflow:hidden; color:#27323c; font-size:16px; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
      .grade-detail { display:block; margin-top:2px; color:#6e6c63; font-size:11px; }
      .grade-status { margin:6px 0 0; color:#6e6c63; font-size:11px; }
      .summary-help { margin:6px 20px 0; color:#6e6c63; font-size:11px; line-height:1.45; }
      .stat { min-width:0; min-height:68px; padding:10px 12px; border:1px solid #ded8cb; border-radius:3px; background:#fff; }
      .stat-label { display:block; margin-bottom:5px; color:#6e6c63; font-size:10px; font-weight:650; }
      .stat-value { display:block; overflow:hidden; color:#27323c; font-size:17px; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
      .focus-line { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .phase { display:block; margin-top:2px; color:#707982; font-size:11px; }
      .time { font-size:22px; font-weight:600; letter-spacing:.02em; font-variant-numeric:tabular-nums; line-height:1.1; }
      .time.running { color:#22804e; }
      .rounds { margin-top:3px; color:#707982; font-size:11px; }
      .progress { height:4px; margin-top:7px; overflow:hidden; border-radius:9px; background:#edf0f2; }
      .progress span { display:block; height:100%; width:0; border-radius:inherit; background:var(--blue); transition:width .3s linear; }
      button { min-height:30px; padding:0 10px; border:1px solid #cfc8ba; border-radius:3px; background:#fffdf8; color:#263246; font:inherit; font-size:12px; font-weight:600; cursor:pointer; }
      button:hover { background:#f6f3eb; }
      button.toggle,button.summary-action { border-color:var(--blue); background:var(--blue); color:#fff; }
      button.toggle:hover,button.summary-action:hover { background:#294f9e; }
      button:focus-visible { outline:2px solid #245eaa; outline-offset:2px; }
      @media(max-width:560px) { .widgets,.grade-stats { grid-template-columns:1fr; } .summary { align-items:flex-start; flex-direction:column; } }
    </style>
    <section class="card" aria-label="Yalsify samenvatting">
      <header class="head"><img class="logo" src="${chrome.runtime.getURL("icon_48.png")}" alt=""><strong class="title">Jouw overzicht</strong><button class="settings" type="button">Timer instellen</button></header>
      <p class="intro">Handige dingen voor je schooldag, op één plek.</p>
      <div class="widgets" id="gg-home-widgets">
      <div class="home-widget" data-home-widget="overview"><div class="summary"><span class="summary-text">Je Yalsify-overzicht wordt geladen…</span><button class="summary-action" type="button">Pomodoro starten</button></div></div>
      <section class="home-widget grade-section" data-home-widget="grades" aria-label="Puntenoverzicht">
        <div class="grade-head"><span>Puntenoverzicht</span><button class="grade-refresh" type="button">Vernieuwen</button></div>
        <div class="grade-stats">
          <article class="grade-stat"><span class="grade-label">Gemiddelde</span><strong class="grade-value grade-average">—</strong><span class="grade-detail">Alle vakken</span></article>
          <article class="grade-stat"><span class="grade-label">Beste vak</span><strong class="grade-value grade-best">—</strong><span class="grade-detail grade-best-detail"></span></article>
          <article class="grade-stat"><span class="grade-label">Zwakste vak</span><strong class="grade-value grade-worst">—</strong><span class="grade-detail grade-worst-detail"></span></article>
        </div>
        <p class="grade-status" aria-live="polite">Punten worden opgehaald zodra je Yalsify opent.</p>
      </section>
        <article class="home-widget stat" data-home-widget="pomodoro"><span class="stat-label">Pomodoro</span><div class="focus-line"><div><strong class="time">25:00</strong><span class="phase">Focusblok · 1/4</span></div><button class="toggle" type="button">Start</button></div><div class="progress" role="progressbar" aria-label="Voortgang van de Pomodoro-fase" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><span class="rounds">0 focusblokken voltooid</span></article>
        <article class="home-widget stat" data-home-widget="homework"><span class="stat-label">Huiswerk</span><strong class="stat-value homework-count">0 taken</strong></article>
        <article class="home-widget stat" data-home-widget="favorites"><span class="stat-label">Favorieten</span><strong class="stat-value favorites-count">0 pagina's</strong></article>
        <article class="home-widget stat" data-home-widget="mentions"><span class="stat-label">Vermeldingen</span><strong class="stat-value mentions-count">0 nieuwe vermeldingen</strong></article>
      </div>
    </section>
    <p class="summary-help">Pas deze samenvatting aan via Yalsify → Aanpassen.</p>`;
  shadow.querySelector(".toggle").addEventListener("click", () => gpHomePomoControls?.toggle());
  shadow
    .querySelector(".summary-action")
    .addEventListener("click", () => gpHomePomoControls?.toggle());
  shadow.querySelector(".settings").addEventListener("click", () => gpHomePomoControls?.settings());
  shadow.querySelector(".grade-refresh").addEventListener("click", () => gpLoadGradeSummary());
  target.parent.insertBefore(host, target.before || null);
  gpApplyHomeWidgetPrefs();
  gpHomePomoControls.render(gpHomePomoSnapshot);
  gpRefreshHomeSummary();
  gpLoadGradeSummary();
}

function gpSetHomeSummaryVisible(visible) {
  gpHomeSummaryVisible = visible !== false;
  if (!gpHomeSummaryVisible) {
    document.getElementById(GP_HOME_POMO_ID)?.remove();
    return;
  }
  gpInstallHomePomodoro();
}

function gpComputeGradeSummary(raw) {
  const subjects = new Map();
  let totalNumerator = 0;
  let totalDenominator = 0;
  for (const evaluation of Array.isArray(raw) ? raw : []) {
    if (evaluation?.type !== "normal") continue;
    for (const course of evaluation.courses || []) {
      const match = String(evaluation.graphic?.description || "").match(/^([\d,.]+)\/([\d,.]+)$/);
      if (!match || !course?.name) continue;
      const numerator = Number.parseFloat(match[1].replace(",", "."));
      const denominator = Number.parseFloat(match[2].replace(",", "."));
      if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0)
        continue;
      const subject = subjects.get(course.name) || { numerator: 0, denominator: 0 };
      subject.numerator += numerator;
      subject.denominator += denominator;
      subjects.set(course.name, subject);
      totalNumerator += numerator;
      totalDenominator += denominator;
    }
  }
  const courses = [...subjects.entries()]
    .filter(([, value]) => value.denominator > 0)
    .map(([name, value]) => ({ name, percent: (value.numerator / value.denominator) * 100 }))
    .sort((a, b) => b.percent - a.percent || a.name.localeCompare(b.name, "nl"));
  return {
    average: totalDenominator > 0 ? (totalNumerator / totalDenominator) * 100 : null,
    best: courses[0] || null,
    worst: courses[courses.length - 1] || null,
    subjectCount: courses.length,
    passCount: courses.filter((course) => course.percent >= 50).length,
    riskCount: courses.filter((course) => course.percent < 50).length,
    updatedAt: Date.now(),
  };
}

function gpReadLocalGradePayload() {
  try {
    const payload = JSON.parse(localStorage.getItem("yalsifyGrades") || "null");
    if (
      payload?.format === "yalsify-grades" &&
      payload.version === 1 &&
      Array.isArray(payload.grades)
    ) {
      return payload;
    }
  } catch (error) {
    console.error("Yalsify kon lokaal opgeslagen punten niet lezen:", error);
  }
  return null;
}

function gpComputeGradeSummaryFromPayload(payload) {
  if (!Array.isArray(payload?.grades)) return null;
  const evaluations = payload.grades
    .filter((grade) => grade && typeof grade.course === "string" && typeof grade.score === "string")
    .map((grade) => ({
      type: "normal",
      courses: [{ name: grade.course }],
      graphic: { description: grade.score },
    }));
  return gpComputeGradeSummary(evaluations);
}

function gpLoadGradeSummary() {
  const storageKey = `${GP_GRADE_SUMMARY_KEY}:${location.hostname}`;
  const shadow = document.getElementById(GP_HOME_POMO_ID)?.shadowRoot;
  const status = shadow?.querySelector(".grade-status");
  gpRefreshHomeSummary();
  if (gpGradeSummaryLoading) return;
  gpGradeSummaryLoading = true;
  if (status) status.textContent = "Punten ophalen…";

  const extensionRequest = typeof window.yalsifyRequestExtensionGrades === "function"
    ? window.yalsifyRequestExtensionGrades()
    : Promise.resolve(null);
  extensionRequest
    .then((payload) => {
      const grades = payload || gpReadLocalGradePayload();
      if (!grades) {
        gpGradeSummaryLoading = false;
        if (status) status.textContent = "Open Smartschool met de extensie; je punten verschijnen hier automatisch.";
        return;
      }
      const summary = gpComputeGradeSummaryFromPayload(grades);
      if (!summary) {
        gpGradeSummaryLoading = false;
        if (status) status.textContent = "De opgeslagen punten hebben een ongeldig formaat.";
        return;
      }
      chrome.storage.local.set({ [storageKey]: summary }, () => {
        gpGradeSummaryLoading = false;
        if (chrome.runtime.lastError) {
          if (status) status.textContent = "Punten konden niet lokaal worden bewaard.";
          return;
        }
        gpRefreshHomeSummary();
      });
    })
    .catch((error) => {
      gpGradeSummaryLoading = false;
      if (status) status.textContent = error.message || "Punten konden niet worden opgehaald.";
    });
}

function gpRefreshHomeSummary() {
  const shadow = document.getElementById(GP_HOME_POMO_ID)?.shadowRoot;
  if (!shadow) return;
  const gradeKey = `${GP_GRADE_SUMMARY_KEY}:${location.hostname}`;
  chrome.storage.local.get(
    { [GP_HOMEWORK_KEY]: [], [GP_FAVORITES_KEY]: [], [gradeKey]: null },
    (result) => {
      if (!document.getElementById(GP_HOME_POMO_ID)?.isConnected) return;
      const tasks = gpNormalizeHomework(result[GP_HOMEWORK_KEY]);
      const favorites = Array.isArray(result[GP_FAVORITES_KEY])
        ? result[GP_FAVORITES_KEY].filter((item) => typeof item === "string")
        : [];
      const homework = shadow.querySelector(".homework-count");
      const favoriteCount = shadow.querySelector(".favorites-count");
      const mentionCount = shadow.querySelector(".mentions-count");
      const summary = shadow.querySelector(".summary-text");
      const grades = result[gradeKey];
      const average = shadow.querySelector(".grade-average");
      const best = shadow.querySelector(".grade-best");
      const bestDetail = shadow.querySelector(".grade-best-detail");
      const worst = shadow.querySelector(".grade-worst");
      const worstDetail = shadow.querySelector(".grade-worst-detail");
      const gradeStatus = shadow.querySelector(".grade-status");
      if (homework)
        homework.textContent = `${tasks.length} ${tasks.length === 1 ? "taak" : "taken"}`;
      if (favoriteCount)
        favoriteCount.textContent = `${favorites.length} ${favorites.length === 1 ? "pagina" : "pagina's"}`;
      if (mentionCount)
        mentionCount.textContent = `${gpMentionCount} ${gpMentionCount === 1 ? "nieuwe vermelding" : "nieuwe vermeldingen"}`;
      if (grades?.subjectCount > 0 && Number.isFinite(grades.average)) {
        if (average)
          average.textContent = `${grades.average.toLocaleString("nl-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
        if (best) {
          best.textContent = grades.best?.name || "—";
          best.title = grades.best?.name || "";
        }
        if (bestDetail)
          bestDetail.textContent = grades.best
            ? `${grades.best.percent.toLocaleString("nl-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
            : "";
        if (worst) {
          worst.textContent = grades.worst?.name || "—";
          worst.title = grades.worst?.name || "";
        }
        if (worstDetail)
          worstDetail.textContent = grades.worst
            ? `${grades.worst.percent.toLocaleString("nl-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% · ${grades.riskCount} risico`
            : "";
        if (gradeStatus)
          gradeStatus.textContent = `Berekening op basis van ${grades.subjectCount} vakken · ${grades.passCount} voldoende, ${grades.riskCount} onder 50%.`;
      } else if (gradeStatus && grades?.updatedAt) {
        gradeStatus.textContent = "Geen scorepunten gevonden in je Smartschool-resultaten.";
      }
      if (summary)
        summary.textContent = tasks.length
          ? `Je hebt ${tasks.length} ${tasks.length === 1 ? "taak" : "taken"} en ${favorites.length} ${favorites.length === 1 ? "favoriet" : "favorieten"} opgeslagen.`
          : `Je hebt ${favorites.length} ${favorites.length === 1 ? "favoriet" : "favorieten"} opgeslagen. Start een focusblok wanneer je klaar bent.`;
      const action = shadow.querySelector(".summary-action");
      if (action)
        action.textContent = gpHomePomoSnapshot.running ? "Focus pauzeren" : "Pomodoro starten";
    }
  );
}

// Mini-games.
let gpGameIntervals = { snake: null, tetris: null, flappy: null };
let gpActiveGame = "snake";
let gpSnakeState = null;
let gpSnakeSettings = { ...GP_SNAKE_DEFAULT_SETTINGS };
let gpFlappyState = null;
let gpFlappySettings = { ...GP_FLAPPY_DEFAULT_SETTINGS };
let gpTetrisState = null;
let gp2048State = null;
let gpMemoryState = null;
let gpMemoryFlipTimer = null;
const GP_WORD_SNAKE_WORDS = new Set(
  ` 
  aap aardbei aarde aardappel acht actie adem adres avontuur afval afwas agenda akker alarm
  album alleen alles amateur ambulance antwoord appel april arm artikel arts avond baan baard
  baas badkamer bakker balkon bal band bank bar bars basis batterij bed beek been beer begin
  beleid bek beker bel berg bericht bes besef bezoek bibliotheek bloem bloed boek boer boven
  brand brief broer brood brug buik buiten bus cadeau cafe camera camping capaciteit cirkel
  circus coach code college computer concert contact controle dorp draad droom drukker dun duur
  duidelijk eend egel eigen eiland eind eis eten eeuw ervaring familie feest fiets figuur film
  fles fles foto fruit geluid geluk gezicht gezichtshoek gezin glas glimlach goud graan gras
  grens groep groot grond haar haard haas hagel hand handel hart haven hoofd huis hulp idee ijs
  ijsbeer ijzer inhoud insect instrument internet januari jas jeugd jeugdjournaal job jong juf
  jurk kaart kaas kabel kamer kans kapper kast kat keuze kind kip klas klimaat klok knikker
  knie knop koe kooi kop koffie koffer kleur kleding kleuter klimaatboek klant klauw klei klif
  klokboek knoop koek koelkast kom konijn kool koolstof koop koord koplamp korst kosten kraan
  kracht krant krat kring kroon kruid kruis kuil kunst kuur laan laat ladder lade lamp land
  landschap lang langzaam last later leven leerling lezen licht lichaam liefde lijn lijst
  limonade links liter lokaal lucht luis maandag maaltijd maan maat maatschappij maand magazine
  magneet magie markt masker mat matras meer meester meisje melk mens metaal meter methode
  middag middel mier minuut mobiel moeder morgen mot motor muur museum muziek naam naald nacht
  natuur neef nest net neus nieuw nieuws niemand niveau noot noord november nummer november
  ochtend oefening olie oma onder ongeluk ongezond onze oog oom oost opa opening opgave opzet
  oranjerood orde orgel oorzaak oven overpad paard paars paar pagina pak papier paraplu park
  pas pasta patroon pauze peer pen persoon pet piano pil piloot pink plaats plaat plaatje plant
  plein ploeg pluk politie pool poort pot potlood prijs prins probleem product profiel
  programma project provincie punt puzzel raam radio raket rand rang rapport rat reden regen
  regels reis rekening rivier robot rots route rug ruimte ruzie sabbat salade salaris schaal
  schaap schaduw schade schakel schilder school schoen schouder schrijver schuur sein seizoen
  sekse september server servet sieraad sinaasappel situatie sjabloon slaap slot slim sloot
  smaak smeer snoep sok solidariteit soep soort speler spel spiegel spijker sport springstof
  staal stad stal stap stapel station steen stekker stel stem ster stoel stof storm straat
  strand stroom student stuk stuur suiker supermarkt taal tafel tak tand tas team tegel
  telefoon tempo tent terug thuis tijd tijger titel tocht tochtgenoot toekomst tomaat toon
  toren totaal trein trui tuin uitvaart uitleg uur vaas vader val veld venster verlies verhaal
  verkeer verjaardag verrekijker versie vertrek verleden verpleger vers vis vlieg vogel
  vogelhuisje voet voedsel voorstelling vraag vrijdag vriend vriendin vrijheid vuur vuurwerk
  waakzaamheid waarde wagen wak wal water weg wereld wereldoorlog werk wedstrijd west wet wijf
  wiel wind winkel winter wit woord worm wortel wolk woud yoghurt zaak zaal zaad zacht zak zalm
  zang zanger zaterdag zeef zeester zeil zeilboot zekerheid zegel zeilwedstrijd zelfbeeld
  zender zeppelin zee zeven zomer zon zorg zout zuid zuur
  `
    .trim()
    .split(/\s+/)
);
let gpWordSnakeState = null;

function gpGameStatus(id, message) {
  const status = document.getElementById(`gp-${id}-status`);
  if (status) status.textContent = message;
}

function gpBuildGames(m) {
  const snakeCanvas = m.querySelector("#gp-snake-canvas");
  const tetrisCanvas = m.querySelector("#gp-tetris-canvas");
  const flappyCanvas = m.querySelector("#gp-flappy-canvas");
  const snakeCtx = snakeCanvas.getContext("2d");
  const tetrisCtx = tetrisCanvas.getContext("2d");
  const flappyCtx = flappyCanvas.getContext("2d");
  if (!snakeCtx || !tetrisCtx || !flappyCtx) {
    gpToast("De minigames kunnen niet worden geladen in deze browser.");
    return;
  }
  gpLoadGameRecords(m);
  gpLoadGameIdentity(m);
  m.querySelector("#gp-game-google-login").addEventListener("click", () => gpGameGoogleLogin(m));
  m.querySelector("#gp-game-offline").addEventListener("click", () => gpGameStartOffline(m));
  m.querySelector("#gp-game-player-edit").addEventListener("click", () => gpOpenGamePlayerPopup(m));
  m.querySelector("#gp-game-admin-score-save").addEventListener("click", () => gpSaveGameOwnerScore(m));
  const gameAdminDialog = m.querySelector("#gp-game-admin");
  m.querySelector("#gp-game-admin-open").addEventListener("click", () => {
    if (!gpGameOwnerEnabled || gameAdminDialog.open) return;
    gameAdminDialog.showModal();
    m.querySelector("#gp-game-admin-target-name").focus();
  });
  m.querySelector("#gp-game-admin-close").addEventListener("click", () => gameAdminDialog.close());
  gameAdminDialog.addEventListener("click", (event) => {
    if (event.target === gameAdminDialog) gameAdminDialog.close();
  });
  m.querySelector("#gp-game-admin-target-name").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      gpLoadGameOwnerTools(gpActiveGame, m);
    }
  });
  m.querySelector("#gp-game-admin-target-name").addEventListener("input", () => {
    gpGameOwnerScoreTarget = null;
    m.querySelector("#gp-game-admin-score").value = "";
    m.querySelector("#gp-game-admin-score-save").disabled = true;
    m.querySelector("#gp-game-admin-status").textContent =
      "Druk op Enter om de score van deze speler te laden.";
  });
  m.querySelector("#gp-game-admin-score").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      gpSaveGameOwnerScore(m);
    }
  });
  m.querySelector("#gp-game-admin-ban").addEventListener("click", () => gpBanGamePlayer(m));
  m.querySelector("#gp-game-admin-ban-name").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      gpBanGamePlayer(m);
    }
  });
  m.querySelector("#gp-game-admin-bans").addEventListener("click", (event) => {
    const button = event.target.closest("[data-gp-unban-player]");
    if (button) gpUnbanGamePlayer(button.dataset.gpUnbanPlayer, m);
  });

  m.querySelectorAll(".gp-game-pick").forEach((button) => {
    button.addEventListener("click", () => {
      gpStopGames();
      gpActiveGame = button.dataset.gpGame;
      m.querySelectorAll(".gp-game-pick").forEach((pick) => {
        const selected = pick === button;
        pick.classList.toggle("active", selected);
        pick.setAttribute("aria-selected", selected ? "true" : "false");
      });
      m.querySelectorAll(".gp-game-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.dataset.gpGamePanel === gpActiveGame);
      });
      gpLoadGameLeaderboard(gpActiveGame, m);
      if (gpGameOwnerEnabled) gpLoadGameOwnerTools(gpActiveGame, m);
    });
  });

  gpSnakeReset(m, snakeCtx);
  gpLoadSnakeSettings(m, snakeCtx);
  gpFlappyReset(m, flappyCtx);
  gpLoadFlappySettings(m, flappyCtx);
  gpTetrisReset(m, tetrisCtx);
  gp2048Reset(m);
  gpMemoryReset(m);

  m.querySelector("#gp-snake-start").addEventListener("click", () => gpSnakeStart(m, snakeCtx));
  m.querySelector("#gp-snake-reset").addEventListener("click", () => gpSnakeReset(m, snakeCtx));
  m.querySelector("#gp-snake-settings-toggle").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const settings = m.querySelector("#gp-snake-settings");
    const expanded = button.getAttribute("aria-expanded") === "true";
    settings.hidden = expanded;
    button.setAttribute("aria-expanded", expanded ? "false" : "true");
    if (!expanded) settings.querySelector("input")?.focus();
  });
  m.querySelectorAll("[data-snake-setting]").forEach((input) => {
    input.addEventListener("change", () => gpSaveSnakeSettings(m, snakeCtx));
  });
  m.querySelector("#gp-flappy-start").addEventListener("click", () => gpFlappyStart(m, flappyCtx));
  m.querySelector("#gp-flappy-flap").addEventListener("click", () => gpFlappyFlap(m, flappyCtx));
  m.querySelector("#gp-flappy-reset").addEventListener("click", () => gpFlappyReset(m, flappyCtx));
  m.querySelector("#gp-flappy-canvas").addEventListener("pointerdown", (event) => {
    event.preventDefault();
    gpFlappyFlap(m, flappyCtx);
  });
  m.querySelector("#gp-flappy-settings-toggle").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const settings = m.querySelector("#gp-flappy-settings");
    const expanded = button.getAttribute("aria-expanded") === "true";
    settings.hidden = expanded;
    button.setAttribute("aria-expanded", expanded ? "false" : "true");
    if (!expanded) settings.querySelector("input")?.focus();
  });
  m.querySelectorAll("[data-flappy-setting]").forEach((input) => {
    input.addEventListener("change", () => gpSaveFlappySettings(m, flappyCtx));
  });
  m.querySelector("#gp-tetris-start").addEventListener("click", () => gpTetrisStart(m, tetrisCtx));
  m.querySelector("#gp-tetris-reset").addEventListener("click", () => gpTetrisReset(m, tetrisCtx));
  m.querySelector("#gp-2048-reset").addEventListener("click", () => gp2048Reset(m));
  m.querySelector("#gp-memory-reset").addEventListener("click", () => gpMemoryReset(m));
  m.querySelector("#gp-memory-board").addEventListener("click", (event) => {
    const card = event.target.closest("[data-memory-index]");
    if (card) gpMemoryPick(m, Number(card.dataset.memoryIndex));
  });
  m.querySelectorAll("[data-touch-game] button").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.closest('[data-touch-game="snake"]')) gpSnakeDirection(button.dataset.dir);
      else if (button.closest('[data-touch-game="2048"]')) gp2048Move(button.dataset.dir);
    });
  });
  document.addEventListener("keydown", (event) => gpGameKeydown(event, m, snakeCtx, tetrisCtx, flappyCtx));
}

let gpGameRecords = { snake: 0, "flappy-bird": 0, tetris: 0, 2048: 0, memory: null };
let gpGamePlayerName = "";
let gpGameSignedIn = false;
let gpGameOffline = false;
const gpGameUnlocked = () => gpGameSignedIn || gpGameOffline;
let gpGameLeaderboards = { snake: [], "flappy-bird": [], tetris: [], "2048": [], memory: [] };
let gpGameLeaderboardErrors = {};
let gpGameOwnerEnabled = false;
let gpGameOwnerScoreTarget = null;

function gpNormalizeGameRecords(value) {
  const readScore = (key) => {
    const score = Number(value?.[key]);
    return Number.isFinite(score) && score > 0 ? Math.floor(score) : 0;
  };

  const memoryScore = Number(value?.memory);
  return {
    snake: readScore("snake"),
    "flappy-bird": readScore("flappy-bird"),
    tetris: readScore("tetris"),
    2048: readScore("2048"),
    memory: Number.isFinite(memoryScore) && memoryScore > 0 ? Math.floor(memoryScore) : null,
  };
}

function gpLoadGameRecords(modal = document.getElementById(GP_MOD_ID)) {
  chrome.storage.local.get({ [GP_MINIGAME_RECORDS_KEY]: null }, (result) => {
    if (chrome.runtime.lastError) return;

    gpGameRecords = gpNormalizeGameRecords(result[GP_MINIGAME_RECORDS_KEY]);
    gpRenderGameRecords(modal);
  });
}

function gpRenderGameRecords(modal = document.getElementById(GP_MOD_ID)) {
  if (!modal) return;

  Object.entries(gpGameRecords).forEach(([game, score]) => {
    const label = modal.querySelector(`[data-gp-record="${game}"]`);
    if (!label) return;

    if (score === null) {
      label.textContent = "Nog geen record";
      return;
    }

    const unit = game === "memory" ? "pogingen" : "punten";
    label.textContent = `${score} ${unit}`;
  });
}

function gpUpdateGameRecord(game, score) {
  const validGames = new Set(["snake", "flappy-bird", "tetris", "2048", "memory"]);
  const numericScore = Number(score);
  if (!validGames.has(game) || !Number.isFinite(numericScore) || numericScore <= 0) return;

  const newScore = Math.floor(numericScore);
  const previousScore = gpGameRecords[game];
  const isBetterRecord =
    game === "memory"
      ? previousScore === null || newScore < previousScore
      : newScore > previousScore;
  if (!isBetterRecord) return;

  gpGameRecords = { ...gpGameRecords, [game]: newScore };
  chrome.storage.local.set({ [GP_MINIGAME_RECORDS_KEY]: gpGameRecords });
  gpRenderGameRecords();
}

function gpNormalizeGamePlayerName(value) {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 20)
    : "";
}

function gpNormalizeGameLeaderboards(value) {
  const games = ["snake", "flappy-bird", "tetris", "2048", "memory"];
  const leaderboards = {};
  games.forEach((game) => {
    const bestByName = new Map();
    (Array.isArray(value?.[game]) ? value[game] : []).forEach((entry) => {
      const name = gpNormalizeGamePlayerName(entry?.name);
      const score = Number(entry?.score);
      if (!name || !Number.isFinite(score) || score < 0 || (game === "memory" && score === 0)) return;
      const normalized = {
        name,
        score: Math.floor(score),
        playedAt: Number.isFinite(entry?.playedAt) ? entry.playedAt : 0,
        userId: typeof entry?.userId === "string" ? entry.userId : "",
        avatarUrl: typeof entry?.avatarUrl === "string" && /^https:\/\//.test(entry.avatarUrl) ? entry.avatarUrl : "",
      };
      const key = name.toLocaleLowerCase();
      const previous = bestByName.get(key);
      const isBetter = !previous ||
        (game === "memory" ? normalized.score < previous.score : normalized.score > previous.score);
      if (isBetter) bestByName.set(key, normalized);
    });
    leaderboards[game] = [...bestByName.values()]
      .sort((a, b) =>
        (game === "memory" ? a.score - b.score : b.score - a.score) ||
        a.name.localeCompare(b.name, "nl")
      )
      .slice(0, 10);
  });
  return leaderboards;
}

function gpGameLeaderboardRequest(action, values = {}) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ target: "yalsify-chat", action, ...values }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (response?.error) {
        reject(new Error(response.error));
        return;
      }
      resolve(response?.data);
    });
  });
}

function gpGameLeaderboardFailure(game, error) {
  const message = typeof error?.message === "string" ? error.message : "";
  if (game === "flappy-bird" && /geldige minigame|flappy-bird|constraint/i.test(message)) {
    return "Flappy Bird ontbreekt nog in de scoreborddatabase. Voer sql/yalsify-minigame-leaderboards.sql opnieuw uit.";
  }
  return message || "Scorebord niet beschikbaar. Controleer je verbinding.";
}

function gpLoadGameLeaderboard(game = gpActiveGame, modal = document.getElementById(GP_MOD_ID)) {
  if (!Object.hasOwn(gpGameLeaderboards, game)) return;
  gpGameLeaderboardErrors[game] = "Scorebord laden…";
  gpRenderGameLeaderboard(game, modal);
  gpGameLeaderboardRequest("minigame-leaderboard-get", { game })
    .then((entries) => {
      gpGameLeaderboards = gpNormalizeGameLeaderboards({ ...gpGameLeaderboards, [game]: entries });
      gpGameLeaderboardErrors[game] = "";
      gpRenderGameLeaderboard(game, modal);
    })
    .catch((error) => {
      gpGameLeaderboardErrors[game] = gpGameLeaderboardFailure(game, error);
      gpRenderGameLeaderboard(game, modal);
    });
}

async function gpCheckGameOwner(modal = document.getElementById(GP_MOD_ID)) {
  const panel = modal?.querySelector("#gp-game-admin");
  const openButton = modal?.querySelector("#gp-game-admin-open");
  const checkStatus = modal?.querySelector("#gp-game-owner-check");
  if (!panel || !openButton) return;
  panel.hidden = true;
  openButton.hidden = true;
  if (checkStatus) checkStatus.hidden = true;
  try {
    gpGameOwnerEnabled = await gpGameLeaderboardRequest("minigame-owner-status") === true;
    openButton.hidden = !gpGameOwnerEnabled;
    panel.hidden = !gpGameOwnerEnabled;
    if (!gpGameOwnerEnabled) return;
    if (checkStatus) checkStatus.hidden = true;
    await gpLoadGameOwnerTools(gpActiveGame, modal);
  } catch {
    gpGameOwnerEnabled = false;
    if (checkStatus) {
      checkStatus.hidden = false;
      checkStatus.textContent = "Ownerbeheer kon niet worden gecontroleerd. Controleer je verbinding.";
    }
  }
}

async function gpLoadGameOwnerTools(game = gpActiveGame, modal = document.getElementById(GP_MOD_ID)) {
  if (!gpGameOwnerEnabled || !modal) return false;
  const labels = { snake: "Snake", "flappy-bird": "Flappy Bird", tetris: "Tetris", "2048": "2048", memory: "Memory" };
  const status = modal.querySelector("#gp-game-admin-status");
  const gameLabel = modal.querySelector("#gp-game-admin-game");
  const targetNameInput = modal.querySelector("#gp-game-admin-target-name");
  const scoreInput = modal.querySelector("#gp-game-admin-score");
  const scoreSave = modal.querySelector("#gp-game-admin-score-save");
  const bansList = modal.querySelector("#gp-game-admin-bans");
  if (targetNameInput && !targetNameInput.value && gpGamePlayerName)
    targetNameInput.value = gpGamePlayerName;
  const targetName = gpNormalizeGamePlayerName(targetNameInput?.value);
  if (gameLabel) gameLabel.textContent = labels[game] || "Minigame";
  if (scoreInput) scoreInput.min = game === "memory" ? "1" : "0";
  if (scoreSave) scoreSave.disabled = true;
  gpGameOwnerScoreTarget = null;
  if (status) status.textContent = "Beheer laden…";
  try {
    const data = await gpGameLeaderboardRequest("minigame-owner-tools-get", {
      game,
      name: targetName,
    });
    if (
      game !== gpActiveGame ||
      gpNormalizeGamePlayerName(targetNameInput?.value) !== targetName
    ) {
      return false;
    }
    if (scoreInput) {
      scoreInput.value =
        typeof data?.score === "number" && Number.isSafeInteger(data.score)
          ? String(data.score)
          : "";
    }
    gpGameOwnerScoreTarget = targetName ? `${game}:${targetName.toLowerCase()}` : null;
    if (scoreSave) scoreSave.disabled = !targetName;
    if (bansList) {
      bansList.replaceChildren();
      const bans = Array.isArray(data?.bans) ? data.bans : [];
      if (!bans.length) {
        const empty = document.createElement("li");
        empty.className = "gp-leaderboard-empty";
        empty.textContent = "Geen spelers geblokkeerd.";
        bansList.appendChild(empty);
      } else {
        bans.forEach((ban) => {
          const name = gpNormalizeGamePlayerName(ban?.name);
          if (!name) return;
          const row = document.createElement("li");
          row.className = "gp-game-admin-ban";
          const label = document.createElement("span");
          label.textContent = name;
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = "Deblokkeren";
          button.dataset.gpUnbanPlayer = name;
          row.append(label, button);
          bansList.appendChild(row);
        });
      }
    }
    if (status) {
      status.textContent = targetName
        ? `Score van ${targetName} klaar om aan te passen.`
        : "Vul een spelersnaam in om diens score aan te passen.";
    }
    return true;
  } catch (error) {
    if (
      status &&
      game === gpActiveGame &&
      gpNormalizeGamePlayerName(targetNameInput?.value) === targetName
    ) {
      status.textContent = error.message || "Minigamebeheer laden is niet gelukt.";
    }
    return false;
  }
}

async function gpGameRefreshAccount(modal) {
  try {
    const status = await gpGameLeaderboardRequest("status");
    if (status?.signedIn) {
      const fallback = String(status.user?.email || "").split("@")[0];
      gpGamePlayerName = gpNormalizeGamePlayerName(status.nickname || fallback) || "Speler";
      gpGameSignedIn = true;
      gpGameOffline = false;
    } else {
      gpGameSignedIn = false;
      gpGamePlayerName = "";
    }
  } catch {
    gpGameSignedIn = false;
    gpGamePlayerName = "";
  }
  gpUpdateGamePlayerLock(modal);
  gpLoadGameLeaderboard(gpActiveGame, modal);
  gpCheckGameOwner(modal);
}

function gpLoadGameIdentity(modal = document.getElementById(GP_MOD_ID)) {
  void gpGameRefreshAccount(modal);
}

function gpUpdateGamePlayerLock(modal = document.getElementById(GP_MOD_ID)) {
  if (!modal) return;
  const locked = !gpGameUnlocked();
  const lock = modal.querySelector("#gp-game-lock");
  if (lock) lock.hidden = !locked;
  const current = modal.querySelector("#gp-game-player-current");
  if (current) current.hidden = locked;
  const currentName = modal.querySelector("#gp-game-player-current-name");
  if (currentName) {
    currentName.textContent = gpGameSignedIn
      ? `Ingelogd als ${gpGamePlayerName}`
      : "Offline spelen · geen scorebord";
  }
  const status = modal.querySelector("#gp-game-player-status");
  if (status && !locked) status.textContent = "";
}

function gpOpenGamePlayerPopup(modal = document.getElementById(GP_MOD_ID)) {
  if (!modal) return;
  const lock = modal.querySelector("#gp-game-lock");
  const status = modal.querySelector("#gp-game-player-status");
  if (status) status.textContent = "Kies hoe je wilt spelen.";
  if (lock) lock.hidden = false;
  modal.querySelector("#gp-game-google-login")?.focus();
}

async function gpGameGoogleLogin(modal = document.getElementById(GP_MOD_ID)) {
  const status = modal?.querySelector("#gp-game-player-status");
  const button = modal?.querySelector("#gp-game-google-login");
  if (button) button.disabled = true;
  if (status) status.textContent = "Google-venster openen…";
  try {
    await gpGameLeaderboardRequest("google-login");
    await gpGameRefreshAccount(modal);
    if (!gpGameSignedIn && status) status.textContent = "Inloggen is niet gelukt. Probeer het opnieuw.";
    else modal?.querySelector("#gp-snake-start")?.focus();
  } catch (error) {
    if (status) status.textContent = error?.message || "Inloggen met Google is niet gelukt.";
  } finally {
    if (button) button.disabled = false;
  }
}

function gpGameStartOffline(modal = document.getElementById(GP_MOD_ID)) {
  gpGameOffline = true;
  gpGameSignedIn = false;
  gpGamePlayerName = "";
  gpUpdateGamePlayerLock(modal);
  modal?.querySelector("#gp-snake-start")?.focus();
}

async function gpSaveGameOwnerScore(modal = document.getElementById(GP_MOD_ID)) {
  const nameInput = modal?.querySelector("#gp-game-admin-target-name");
  const scoreInput = modal?.querySelector("#gp-game-admin-score");
  const status = modal?.querySelector("#gp-game-admin-status");
  const name = gpNormalizeGamePlayerName(nameInput?.value);
  if (!name) {
    if (status) status.textContent = "Vul de spelersnaam in waarvan je de score wilt aanpassen.";
    nameInput?.focus();
    return;
  }
  if (gpGameOwnerScoreTarget !== `${gpActiveGame}:${name.toLowerCase()}`) {
    if (status) status.textContent = "Druk op Enter om eerst de score van deze speler te laden.";
    nameInput?.focus();
    return;
  }
  if (!scoreInput?.value.trim()) {
    if (status) status.textContent = "Vul een geldige score in.";
    return;
  }
  const score = Number(scoreInput.value);
  if (
    !Number.isSafeInteger(score) ||
    score < 0 ||
    score > 1000000000 ||
    (gpActiveGame === "memory" && score === 0)
  ) {
    if (status) status.textContent = "De score is ongeldig.";
    return;
  }
  if (status) status.textContent = "Score opslaan…";
  try {
    await gpGameLeaderboardRequest("minigame-owner-score-set", {
      game: gpActiveGame,
      name,
      score,
    });
    gpLoadGameLeaderboard(gpActiveGame, modal);
    if (await gpLoadGameOwnerTools(gpActiveGame, modal) && status)
      status.textContent = `De score van ${name} is bijgewerkt.`;
  } catch (error) {
    if (status) status.textContent = error.message || "Je score aanpassen is niet gelukt.";
  }
}

async function gpBanGamePlayer(modal = document.getElementById(GP_MOD_ID)) {
  const input = modal?.querySelector("#gp-game-admin-ban-name");
  const status = modal?.querySelector("#gp-game-admin-status");
  const name = gpNormalizeGamePlayerName(input?.value);
  if (!name) {
    if (status) status.textContent = "Vul de spelersnaam in die je wilt blokkeren.";
    input?.focus();
    return;
  }
  if (status) status.textContent = "Speler blokkeren…";
  try {
    await gpGameLeaderboardRequest("minigame-owner-ban-player", { name });
    if (input) input.value = "";
    gpLoadGameLeaderboard(gpActiveGame, modal);
    if (await gpLoadGameOwnerTools(gpActiveGame, modal) && status)
      status.textContent = `${name} is geblokkeerd voor alle minigames.`;
  } catch (error) {
    if (status) status.textContent = error.message || "Speler blokkeren is niet gelukt.";
  }
}

async function gpUnbanGamePlayer(name, modal = document.getElementById(GP_MOD_ID)) {
  const status = modal?.querySelector("#gp-game-admin-status");
  if (status) status.textContent = "Speler deblokkeren…";
  try {
    await gpGameLeaderboardRequest("minigame-owner-unban-player", { name });
    if (await gpLoadGameOwnerTools(gpActiveGame, modal) && status)
      status.textContent = `${name} is gedeblokkeerd.`;
  } catch (error) {
    if (status) status.textContent = error.message || "Speler deblokkeren is niet gelukt.";
  }
}

function gpRequireGamePlayer(modal = document.getElementById(GP_MOD_ID)) {
  if (gpGameUnlocked()) return true;
  const status = modal?.querySelector("#gp-game-player-status");
  if (status) status.textContent = "Log eerst in met Google of kies offline spelen.";
  gpOpenGamePlayerPopup(modal);
  return false;
}

function gpRenderGameLeaderboard(game = gpActiveGame, modal = document.getElementById(GP_MOD_ID)) {
  if (!modal) return;
  if (game !== gpActiveGame) return;
  const title = modal.querySelector("#gp-leaderboard-game");
  const list = modal.querySelector("#gp-leaderboard-list");
  if (!list) return;
  const labels = { snake: "Snake", "flappy-bird": "Flappy Bird", tetris: "Tetris", "2048": "2048", memory: "Memory" };
  if (title) title.textContent = labels[game] || "Minigame";
  list.replaceChildren();
  if (gpGameLeaderboardErrors[game]) {
    const message = document.createElement("li");
    message.className = "gp-leaderboard-empty";
    message.textContent = gpGameLeaderboardErrors[game];
    list.appendChild(message);
    return;
  }
  const entries = (gpGameLeaderboards[game] || []).slice(0, 10);
  if (!entries.length) {
    const empty = document.createElement("li");
    empty.className = "gp-leaderboard-empty";
    empty.textContent = "Nog geen scores. Speel een ronde om op het scorebord te komen.";
    list.appendChild(empty);
    return;
  }
  entries.forEach((entry, index) => {
    const row = document.createElement("li");
    row.className = "gp-leaderboard-row";
    const rank = document.createElement("span");
    rank.className = "gp-leaderboard-rank";
    rank.textContent = `${index + 1}.`;
    const avatar = gpLeaderboardAvatar(entry);
    const name = document.createElement(entry.userId ? "button" : "span");
    name.className = "gp-leaderboard-name";
    name.textContent = entry.name;
    if (entry.userId) {
      name.type = "button";
      name.title = "Profiel bekijken";
      name.addEventListener("click", () => gpShowLeaderboardProfile(entry, modal));
    }
    const score = document.createElement("strong");
    score.className = "gp-leaderboard-score";
    score.textContent = `${entry.score} ${game === "memory" ? "pogingen" : "punten"}`;
    row.append(rank, avatar, name, score);
    list.appendChild(row);
  });
}

function gpLeaderboardAvatar(entry) {
  const holder = document.createElement("span");
  holder.className = "gp-lb-avatar";
  holder.textContent = (entry.name || "?").slice(0, 2).toUpperCase();
  if (entry.avatarUrl) {
    const img = document.createElement("img");
    img.className = "gp-lb-avatar";
    img.alt = "";
    img.src = entry.avatarUrl;
    img.addEventListener("error", () => img.replaceWith(holder));
    return img;
  }
  return holder;
}

async function gpShowLeaderboardProfile(entry, modal = document.getElementById(GP_MOD_ID)) {
  const panel = modal?.querySelector("#gp-panel-games");
  if (!panel || !entry?.userId) return;
  panel.querySelector(".gp-lb-profile-back")?.remove();
  const back = document.createElement("div");
  back.className = "gp-lb-profile-back";
  const card = document.createElement("div");
  card.className = "gp-lb-profile";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", `Profiel van ${entry.name}`);
  const top = document.createElement("div");
  top.className = "gp-lb-profile-top";
  const title = document.createElement("div");
  const heading = document.createElement("h4");
  heading.textContent = entry.name;
  title.append(heading);
  top.append(gpLeaderboardAvatar(entry), title);
  const body = document.createElement("p");
  card.append(top, body);
  const actions = document.createElement("div");
  actions.className = "gp-lb-profile-actions";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "gp-game-btn";
  close.textContent = "Sluiten";
  actions.append(close);
  card.append(actions);
  back.append(card);
  panel.style.position = panel.style.position || "relative";
  panel.append(back);
  const dismiss = () => back.remove();
  close.addEventListener("click", dismiss);
  back.addEventListener("click", (event) => { if (event.target === back) dismiss(); });
  close.focus();
  if (!gpGameSignedIn) {
    body.textContent = "Log in met Google om profielen te bekijken.";
    return;
  }
  body.textContent = "Profiel laden…";
  try {
    const profile = await gpGameLeaderboardRequest("profile-get", { userId: entry.userId });
    body.textContent = "";
    const status = String(profile?.status || "").trim();
    const bio = String(profile?.bio || "").trim();
    if (profile?.avatar_url && !entry.avatarUrl) top.replaceChild(gpLeaderboardAvatar({ ...entry, avatarUrl: profile.avatar_url }), top.firstChild);
    const badges = document.createElement("div");
    badges.className = "gp-lb-badges";
    if (profile?.is_owner) badges.append(Object.assign(document.createElement("span"), { textContent: "Owner" }));
    if (profile?.is_admin) badges.append(Object.assign(document.createElement("span"), { textContent: "Admin" }));
    if (profile?.is_moderator) badges.append(Object.assign(document.createElement("span"), { textContent: "Mod" }));
    (Array.isArray(profile?.roles) ? profile.roles : []).forEach((role) => {
      badges.append(Object.assign(document.createElement("span"), { textContent: String(role?.badge_label || role?.name || "") }));
    });
    if (badges.childElementCount) title.append(badges);
    body.textContent = [status, bio].filter(Boolean).join("\n\n") || "Dit account heeft nog geen profieltekst.";
  } catch (error) {
    body.textContent = error?.message || "Het profiel kon niet worden geladen.";
  }
}

async function gpSubmitGameScore(game, score) {
  const validGames = new Set(["snake", "flappy-bird", "tetris", "2048", "memory"]);
  const numericScore = Number(score);
  if (!gpGameSignedIn || !gpGamePlayerName || !validGames.has(game) || !Number.isFinite(numericScore) || numericScore < 0)
    return;
  if (game === "memory" && numericScore === 0) return;
  gpGameLeaderboardErrors[game] = "Score versturen…";
  gpRenderGameLeaderboard(game);
  try {
    const entries = await gpGameLeaderboardRequest("minigame-leaderboard-submit", {
      game,
      name: gpGamePlayerName,
      score: Math.floor(numericScore),
    });
    gpGameLeaderboards = gpNormalizeGameLeaderboards({ ...gpGameLeaderboards, [game]: entries });
    gpGameLeaderboardErrors[game] = "";
  } catch (error) {
    gpGameLeaderboardErrors[game] = gpGameLeaderboardFailure(game, error);
  }
  gpRenderGameLeaderboard(game);
}

const GP_THEME_SHARE_PAGE = "https://codevictorini.github.io/yalsifyweb/theme.html";

function gpThemeEncode(theme) {
  const json = JSON.stringify({ v: 1, n: theme.navigation, b: theme.background, f: theme.font });
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return "YTH1-" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function gpThemeDecode(text) {
  const match = String(text || "").match(/YTH1-([A-Za-z0-9_-]+)/);
  if (!match) throw new Error("Dit is geen geldige themalink.");
  const raw = match[1].replace(/-/g, "+").replace(/_/g, "/");
  let data;
  try {
    const binary = atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, "="));
    data = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0))));
  } catch {
    throw new Error("Deze themalink kon niet worden gelezen.");
  }
  const fonts = ["system", ...Object.keys(GP_FONT_FAMILIES)];
  if (
    !data ||
    data.v !== 1 ||
    !/^#[0-9a-f]{6}$/i.test(data.n) ||
    !/^#[0-9a-f]{6}$/i.test(data.b) ||
    !fonts.includes(data.f)
  )
    throw new Error("Deze themalink wordt niet ondersteund.");
  return { navigation: data.n.toLowerCase(), background: data.b.toLowerCase(), font: data.f };
}

function gpWireThemeShare(modal) {
  const message = modal.querySelector("#gp-theme-share-msg");
  const say = (text, error = false) => {
    if (!message) return;
    message.textContent = text;
    message.style.color = error ? "#a52d38" : "";
  };
  modal.querySelector("#gp-theme-share")?.addEventListener("click", async () => {
    const link = `${GP_THEME_SHARE_PAGE}#${gpThemeEncode({
      navigation: modal.querySelector("#gp-nav-color").value,
      background: modal.querySelector("#gp-page-color").value,
      font: modal.querySelector("#gp-font-family").value,
    })}`;
    try {
      await navigator.clipboard.writeText(link);
      say("Themalink gekopieerd. Stuur hem naar een klasgenoot.");
    } catch {
      const input = modal.querySelector("#gp-theme-import");
      input.value = link;
      input.select();
      say("Kopieer de link met Ctrl+C.");
    }
  });
  modal.querySelector("#gp-theme-apply")?.addEventListener("click", () => {
    try {
      const theme = gpThemeDecode(modal.querySelector("#gp-theme-import").value);
      modal.querySelector("#gp-nav-color").value = theme.navigation;
      modal.querySelector("#gp-page-color").value = theme.background;
      modal.querySelector("#gp-font-family").value = theme.font;
      modal.querySelector("#gp-nav-color").dispatchEvent(new Event("input", { bubbles: true }));
      modal.querySelector("#gp-font-family").dispatchEvent(new Event("change", { bubbles: true }));
      gpUpdateFontPreview();
      modal.querySelector("#gp-theme-import").value = "";
      say("Thema toegepast. Klik op Opslaan om het te bewaren.");
    } catch (error) {
      say(error.message, true);
    }
  });
}

function gpWireThemeLibrary(modal) {
  gpWireThemeShare(modal);
  const updateSelection = () => {
    const nav = modal.querySelector("#gp-nav-color")?.value?.toLowerCase();
    const page = modal.querySelector("#gp-page-color")?.value?.toLowerCase();
    const font = modal.querySelector("#gp-font-family")?.value;

    modal.querySelectorAll("[data-gp-theme]").forEach((button) => {
      const theme = GP_THEME_LIBRARY.find((item) => item.id === button.dataset.gpTheme);
      const selected =
        theme && theme.navigation === nav && theme.background === page && theme.font === font;
      button.setAttribute("aria-pressed", String(Boolean(selected)));
    });
  };

  modal.querySelectorAll("[data-gp-theme]").forEach((button) => {
    button.addEventListener("click", () => {
      const theme = GP_THEME_LIBRARY.find((item) => item.id === button.dataset.gpTheme);
      if (!theme) return;

      modal.querySelector("#gp-nav-color").value = theme.navigation;
      modal.querySelector("#gp-page-color").value = theme.background;
      modal.querySelector("#gp-font-family").value = theme.font;
      gpUpdateFontPreview();
      updateSelection();
    });
  });

  ["#gp-nav-color", "#gp-page-color", "#gp-font-family"].forEach((selector) => {
    modal.querySelector(selector)?.addEventListener("input", updateSelection);
  });
  modal.querySelector("#gp-font-family")?.addEventListener("change", updateSelection);
  updateSelection();
  gpGameLeaderboardRequest("profile-themes-get")
    .then((themes) => {
      if (!Array.isArray(themes)) return;
      const validThemes = themes.filter(
        (theme) =>
          theme &&
          typeof theme.id === "string" &&
          /^[a-z0-9-]{1,80}$/.test(theme.id) &&
          typeof theme.name === "string" &&
          theme.name.trim().length > 0 &&
          /^#[0-9a-f]{6}$/i.test(theme.navigation) &&
          /^#[0-9a-f]{6}$/i.test(theme.background) &&
          ["system", "arial", "georgia", "verdana", "trebuchet", "times", "monospace"].includes(theme.font)
      );
      if (!validThemes.length) return;
      GP_THEME_LIBRARY = validThemes;
      const grid = modal.querySelector(".gp-theme-grid");
      grid.replaceChildren();
      validThemes.forEach((theme) => {
        const button = document.createElement("button");
        button.className = "gp-theme-option";
        button.type = "button";
        button.dataset.gpTheme = theme.id;
        button.setAttribute("aria-pressed", "false");
        const preview = document.createElement("span");
        preview.className = "gp-theme-preview";
        preview.setAttribute("aria-hidden", "true");
        const previewNavigation = document.createElement("span");
        previewNavigation.className = "gp-theme-preview-nav";
        previewNavigation.style.backgroundColor = theme.navigation;
        const previewPage = document.createElement("span");
        previewPage.className = "gp-theme-preview-page";
        previewPage.style.backgroundColor = theme.background;
        const sample = document.createElement("span");
        sample.textContent = "Aa";
        sample.style.color = theme.navigation;
        sample.style.fontFamily = GP_FONT_FAMILIES[theme.font] || "inherit";
        previewPage.appendChild(sample);
        preview.append(previewNavigation, previewPage);

        const copy = document.createElement("span");
        copy.className = "gp-theme-copy";
        const label = document.createElement("span");
        label.className = "gp-theme-name";
        label.textContent = theme.name;
        const fontLabel = document.createElement("span");
        fontLabel.className = "gp-theme-font";
        fontLabel.textContent = theme.font === "system" ? "Systeemlettertype" : theme.font;
        copy.append(label, fontLabel);
        button.setAttribute("aria-label", `${theme.name}, lettertype ${fontLabel.textContent}`);
        button.append(preview, copy);
        button.addEventListener("click", () => {
          modal.querySelector("#gp-nav-color").value = theme.navigation;
          modal.querySelector("#gp-page-color").value = theme.background;
          modal.querySelector("#gp-font-family").value = theme.font;
          gpUpdateFontPreview();
          updateSelection();
        });
        grid.appendChild(button);
      });
      updateSelection();
    })
    .catch(() => {});
}

function gpStopGames() {
  for (const game of Object.keys(gpGameIntervals)) {
    clearInterval(gpGameIntervals[game]);
    gpGameIntervals[game] = null;
  }
  if (gpWordSnakeState?.running) {
    gpWordSnakeState.running = false;
    gpWordSnakeSetTurn(
      false,
      `Gepauzeerd · ${gpWordSnakeState.words.length} woorden in de ketting.`
    );
    document.getElementById("gp-word-snake-start").textContent = "Verdergaan";
  }
  if (gpSnakeState?.running) {
    gpSnakeState.running = false;
    document.getElementById("gp-snake-start").textContent = "Verdergaan";
    gpGameStatus("snake", `Gepauzeerd · Score: ${gpSnakeState.score}`);
  }
  if (gpTetrisState?.running) {
    gpTetrisState.running = false;
    document.getElementById("gp-tetris-start").textContent = "Verdergaan";
    gpGameStatus("tetris", `Gepauzeerd · Score: ${gpTetrisState.score}`);
  }
  if (gpFlappyState?.running) {
    gpFlappyState.running = false;
    document.getElementById("gp-flappy-start").textContent = "Verdergaan";
    gpGameStatus("flappy", `Gepauzeerd · Score: ${gpFlappyState.score}`);
  }
}

function gpGameKeydown(event, modal, snakeCtx, tetrisCtx, flappyCtx) {
  if (
    !gpGameUnlocked() ||
    !modal.classList.contains("gp-open") ||
    !modal.querySelector("#gp-panel-games").classList.contains("gp-show")
  )
    return;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
    return;

  if (gpActiveGame === "snake") {
    const dirs = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    if (dirs[event.key]) {
      event.preventDefault();
      gpSnakeDirection(dirs[event.key]);
    }
  } else if (gpActiveGame === "tetris") {
    if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(event.key))
      event.preventDefault();
    if (event.key === "ArrowLeft") gpTetrisMove(modal, tetrisCtx, -1, 0);
    else if (event.key === "ArrowRight") gpTetrisMove(modal, tetrisCtx, 1, 0);
    else if (event.key === "ArrowDown") gpTetrisMove(modal, tetrisCtx, 0, 1);
    else if (event.key === "ArrowUp") gpTetrisRotate(modal, tetrisCtx);
    else if (event.key === " ") gpTetrisHardDrop(modal, tetrisCtx);
  } else if (gpActiveGame === "2048") {
    const directions = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    if (directions[event.key]) {
      event.preventDefault();
      gp2048Move(directions[event.key]);
    }
  } else if (gpActiveGame === "flappy-bird" && ["ArrowUp", " "].includes(event.key)) {
    event.preventDefault();
    gpFlappyFlap(modal, flappyCtx);
  }
}

function gp2048Reset(modal) {
  gp2048State = { board: Array(16).fill(0), score: 0, ended: false };
  gp2048Spawn();
  gp2048Spawn();
  gp2048Render(modal);
}

function gp2048Spawn() {
  if (!gp2048State) return;
  const empty = gp2048State.board
    .map((value, index) => (value === 0 ? index : -1))
    .filter((index) => index >= 0);
  if (!empty.length) return;
  const index = empty[Math.floor(Math.random() * empty.length)];
  gp2048State.board[index] = Math.random() < 0.9 ? 2 : 4;
}

function gp2048Render(modal, message = "") {
  const board = modal.querySelector("#gp-2048-board");
  if (!board || !gp2048State) return;
  gpUpdateGameRecord("2048", gp2048State.score);
  board.replaceChildren(
    ...gp2048State.board.map((value) => {
      const tile = document.createElement("div");
      tile.className = "gp-2048-tile";
      tile.dataset.value = String(value);
      tile.setAttribute("role", "gridcell");
      tile.textContent = value ? String(value) : "·";
      tile.setAttribute("aria-label", value ? String(value) : "Leeg");
      return tile;
    })
  );
  const status = modal.querySelector("#gp-2048-status");
  const hasWon = gp2048State.board.includes(2048);
  if (status)
    status.textContent = `${message || (gp2048State.ended ? "Geen zetten meer" : hasWon ? "2048 bereikt!" : "Score: " + gp2048State.score)}${message || gp2048State.ended || hasWon ? ` · Score: ${gp2048State.score}` : ""}`;
}

function gp2048Move(direction) {
  const state = gp2048State;
  if (!state || state.ended || !gpRequireGamePlayer()) return;
  const modal = document.getElementById(GP_MOD_ID);
  const oldBoard = [...state.board];
  const lines = [];
  for (let line = 0; line < 4; line++) {
    const indexes = [];
    for (let step = 0; step < 4; step++) {
      if (direction === "left") indexes.push(line * 4 + step);
      else if (direction === "right") indexes.push(line * 4 + (3 - step));
      else if (direction === "up") indexes.push(step * 4 + line);
      else indexes.push((3 - step) * 4 + line);
    }
    lines.push(indexes);
  }
  for (const indexes of lines) {
    const values = indexes.map((index) => state.board[index]).filter(Boolean);
    const merged = [];
    for (let i = 0; i < values.length; i++) {
      if (values[i] === values[i + 1]) {
        const value = values[i] * 2;
        merged.push(value);
        state.score += value;
        i++;
      } else merged.push(values[i]);
    }
    while (merged.length < 4) merged.push(0);
    indexes.forEach((index, offset) => {
      state.board[index] = merged[offset];
    });
  }
  if (state.board.every((value, index) => value === oldBoard[index])) return;
  gp2048Spawn();
  state.ended = !gp2048CanMove();
  if (state.ended) {
    gpUpdateGameRecord("2048", state.score);
    gpSubmitGameScore("2048", state.score);
  }
  if (modal) gp2048Render(modal);
}

function gp2048CanMove() {
  const board = gp2048State?.board || [];
  if (board.includes(0)) return true;
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 4; col++) {
      const index = row * 4 + col;
      if (col < 3 && board[index] === board[index + 1]) return true;
      if (row < 3 && board[index] === board[index + 4]) return true;
    }
  return false;
}

const GP_MEMORY_SYMBOLS = ["📘", "✏️", "🎒", "📐", "🔔", "🚌", "🧮", "⭐"];

function gpMemoryReset(modal) {
  window.clearTimeout(gpMemoryFlipTimer);
  const deck = [...GP_MEMORY_SYMBOLS, ...GP_MEMORY_SYMBOLS];
  for (let index = deck.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[swap]] = [deck[swap], deck[index]];
  }
  gpMemoryState = { deck, open: [], matched: new Set(), turns: 0, locked: false, done: false };
  gpMemoryRender(modal);
}

function gpMemoryRender(modal, focusIndex = -1) {
  const board = modal.querySelector("#gp-memory-board");
  if (!board || !gpMemoryState) return;
  board.replaceChildren(
    ...gpMemoryState.deck.map((symbol, index) => {
      const open = gpMemoryState.open.includes(index) || gpMemoryState.matched.has(index);
      const card = document.createElement("button");
      card.type = "button";
      card.className = `gp-memory-card${open ? " is-open" : ""}${gpMemoryState.matched.has(index) ? " is-matched" : ""}`;
      card.dataset.memoryIndex = String(index);
      card.setAttribute("role", "gridcell");
      card.textContent = open ? symbol : "?";
      card.setAttribute(
        "aria-label",
        open ? `Kaart ${index + 1}: ${symbol}` : `Kaart ${index + 1}, verborgen`
      );
      card.disabled = gpMemoryState.matched.has(index) || gpMemoryState.locked;
      return card;
    })
  );
  const status = modal.querySelector("#gp-memory-status");
  if (gpMemoryState.done) {
    gpUpdateGameRecord("memory", gpMemoryState.turns);
    gpSubmitGameScore("memory", gpMemoryState.turns);
  }
  if (status)
    status.textContent = gpMemoryState.done
      ? `Alle paren gevonden in ${gpMemoryState.turns} pogingen.`
      : `Pogingen: ${gpMemoryState.turns} · Paren: ${gpMemoryState.matched.size / 2}/${GP_MEMORY_SYMBOLS.length}`;
  if (focusIndex >= 0)
    board.querySelector(`[data-memory-index="${focusIndex}"]`)?.focus({ preventScroll: true });
}

function gpMemoryPick(modal, index) {
  if (!gpRequireGamePlayer(modal)) return;
  const state = gpMemoryState;
  if (
    !state ||
    state.locked ||
    state.done ||
    state.matched.has(index) ||
    state.open.includes(index)
  )
    return;
  state.open.push(index);
  if (state.open.length === 2) {
    state.turns++;
    const [first, second] = state.open;
    if (state.deck[first] === state.deck[second]) {
      state.matched.add(first);
      state.matched.add(second);
      state.open = [];
      state.done = state.matched.size === state.deck.length;
    } else {
      state.locked = true;
      gpMemoryRender(modal, index);
      gpMemoryFlipTimer = window.setTimeout(() => {
        state.open = [];
        state.locked = false;
        gpMemoryRender(modal, first);
      }, 700);
      return;
    }
  }
  gpMemoryRender(modal, index);
}

function gpNormalizeSnakeSettings(value) {
  const normalizeColor = (key) =>
    typeof value?.[key] === "string" && /^#[\da-f]{6}$/i.test(value[key])
      ? value[key].toLowerCase()
      : GP_SNAKE_DEFAULT_SETTINGS[key];
  const speed = Number(value?.speed);
  const gridSize = Number(value?.gridSize);
  return {
    snakeColor: normalizeColor("snakeColor"),
    foodColor: normalizeColor("foodColor"),
    boardColor: normalizeColor("boardColor"),
    gridSize:
      Number.isInteger(gridSize) && gridSize >= 10 && gridSize <= 30
        ? gridSize
        : GP_SNAKE_DEFAULT_SETTINGS.gridSize,
    speed:
      Number.isInteger(speed) && speed >= 1 && speed <= GP_SNAKE_SPEED_DELAYS.length
        ? speed
        : GP_SNAKE_DEFAULT_SETTINGS.speed,
  };
}

function gpRenderSnakeSettings(modal) {
  if (!modal) return;
  modal.querySelectorAll("[data-snake-setting]").forEach((input) => {
    input.value = gpSnakeSettings[input.dataset.snakeSetting];
  });
  const speedLabel = modal.querySelector("#gp-snake-speed-label");
  const gridLabel = modal.querySelector("#gp-snake-grid-label");
  if (speedLabel) {
    speedLabel.value = ["Langzaam", "Rustig", "Normaal", "Snel", "Heel snel"][
      gpSnakeSettings.speed - 1
    ];
  }
  if (gridLabel) gridLabel.value = `${gpSnakeSettings.gridSize} × ${gpSnakeSettings.gridSize}`;
}

function gpLoadSnakeSettings(modal, ctx) {
  const previousSpeed = gpSnakeSettings.speed;
  const previousGridSize = gpSnakeSettings.gridSize;
  chrome.storage.local.get({ [GP_SNAKE_SETTINGS_KEY]: null }, (result) => {
    if (chrome.runtime.lastError) {
      gpToast("Snake-instellingen konden niet worden geladen.");
    } else {
      gpSnakeSettings = gpNormalizeSnakeSettings(result[GP_SNAKE_SETTINGS_KEY]);
    }
    gpRenderSnakeSettings(modal);
    const settings = modal.querySelector("#gp-snake-settings");
    if (settings) settings.disabled = false;
    if (previousGridSize !== gpSnakeSettings.gridSize) {
      gpSnakeReset(modal, ctx);
      return;
    }
    if (gpSnakeState?.running && previousSpeed !== gpSnakeSettings.speed) {
      gpSnakeSchedule(ctx);
    }
    gpSnakeDraw(ctx);
  });
}

function gpSaveSnakeSettings(modal, ctx) {
  const previousSpeed = gpSnakeSettings.speed;
  const previousGridSize = gpSnakeSettings.gridSize;
  gpSnakeSettings = gpNormalizeSnakeSettings({
    snakeColor: modal.querySelector('[data-snake-setting="snakeColor"]').value,
    foodColor: modal.querySelector('[data-snake-setting="foodColor"]').value,
    boardColor: modal.querySelector('[data-snake-setting="boardColor"]').value,
    speed: Number(modal.querySelector('[data-snake-setting="speed"]').value),
    gridSize: Number(modal.querySelector('[data-snake-setting="gridSize"]').value),
  });
  gpRenderSnakeSettings(modal);
  if (previousGridSize !== gpSnakeSettings.gridSize) gpSnakeReset(modal, ctx);
  else gpSnakeDraw(ctx);
  if (gpSnakeState?.running && previousGridSize === gpSnakeSettings.gridSize && previousSpeed !== gpSnakeSettings.speed) {
    gpSnakeSchedule(ctx);
  }
  chrome.storage.local.set({ [GP_SNAKE_SETTINGS_KEY]: gpSnakeSettings }, () => {
    if (chrome.runtime.lastError) gpToast("Snake-instellingen konden niet worden opgeslagen.");
  });
}

function gpSnakeReset(modal, ctx) {
  clearInterval(gpGameIntervals.snake);
  gpGameIntervals.snake = null;
  const middle = Math.floor(gpSnakeSettings.gridSize / 2);
  gpSnakeState = {
    snake: [
      { x: middle, y: middle },
      { x: middle - 1, y: middle },
      { x: middle - 2, y: middle },
    ],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: null,
    score: 0,
    running: false,
    ended: false,
  };
  gpSnakeState.food = gpSnakeRandomFood(gpSnakeState.snake);
  document.getElementById("gp-snake-start").textContent = "Start";
  gpGameStatus("snake", "Score: 0 · Druk op Start");
  gpSnakeDraw(ctx);
}

function gpSnakeDraw(ctx) {
  const state = gpSnakeState;
  if (!state) return;
  const gridSize = gpSnakeSettings.gridSize;
  const cell = 360 / gridSize;
  ctx.fillStyle = gpSnakeSettings.boardColor;
  ctx.fillRect(0, 0, 360, 360);
  ctx.strokeStyle = "rgba(80, 90, 100, 0.12)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= gridSize; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, 360);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(360, i * cell);
    ctx.stroke();
  }
  if (state.food) {
    ctx.fillStyle = gpSnakeSettings.foodColor;
    ctx.beginPath();
    ctx.arc(state.food.x * cell + cell / 2, state.food.y * cell + cell / 2, Math.max(3, cell * 0.35), 0, Math.PI * 2);
    ctx.fill();
  }
  state.snake.forEach((part, index) => {
    if (index === 0) {
      const channels = gpSnakeSettings.snakeColor
        .slice(1)
        .match(/../g)
        .map((channel) => Math.min(255, parseInt(channel, 16) + 35));
      ctx.fillStyle = `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
    } else {
      ctx.fillStyle = gpSnakeSettings.snakeColor;
    }
    const inset = Math.min(2, cell / 8);
    ctx.beginPath();
    ctx.roundRect(part.x * cell + inset, part.y * cell + inset, cell - inset * 2, cell - inset * 2, Math.min(5, cell / 4));
    ctx.fill();
  });
}

function gpSnakeDirection(dir) {
  if (!gpSnakeState || !gpSnakeState.running) return;
  const next = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  }[dir];
  if (next && next.x !== -gpSnakeState.direction.x && next.y !== -gpSnakeState.direction.y) {
    gpSnakeState.nextDirection = next;
  }
}

function gpSnakeStart(modal, ctx) {
  if (!gpRequireGamePlayer(modal)) return;
  if (gpSnakeState.ended) gpSnakeReset(modal, ctx);
  if (gpSnakeState.running) return;
  gpSnakeState.running = true;
  document.getElementById("gp-snake-start").textContent = "Speelt…";
  gpSnakeSchedule(ctx);
}

function gpSnakeSchedule(ctx) {
  clearInterval(gpGameIntervals.snake);
  gpGameIntervals.snake = setInterval(
    () => gpSnakeTick(ctx),
    GP_SNAKE_SPEED_DELAYS[gpSnakeSettings.speed - 1]
  );
}

function gpSnakeRandomFood(snake) {
  const available = [];
  for (let y = 0; y < gpSnakeSettings.gridSize; y++) {
    for (let x = 0; x < gpSnakeSettings.gridSize; x++) {
      if (!snake.some((part) => part.x === x && part.y === y)) available.push({ x, y });
    }
  }
  return available.length ? available[Math.floor(Math.random() * available.length)] : null;
}

function gpSnakeTick(ctx) {
  const state = gpSnakeState;
  if (!state?.running) return;
  state.direction = state.nextDirection;
  const head = {
    x: state.snake[0].x + state.direction.x,
    y: state.snake[0].y + state.direction.y,
  };
  const ateFood = Boolean(state.food && head.x === state.food.x && head.y === state.food.y);
  const body = ateFood ? state.snake : state.snake.slice(0, -1);
  if (
    head.x < 0 ||
    head.x >= gpSnakeSettings.gridSize ||
    head.y < 0 ||
    head.y >= gpSnakeSettings.gridSize ||
    body.some((part) => part.x === head.x && part.y === head.y)
  ) {
    clearInterval(gpGameIntervals.snake);
    gpGameIntervals.snake = null;
    state.running = false;
    state.ended = true;
    document.getElementById("gp-snake-start").textContent = "Opnieuw";
    gpGameStatus("snake", `Game over · Score: ${state.score}`);
    gpUpdateGameRecord("snake", state.score);
    gpSubmitGameScore("snake", state.score);
    return;
  }
  state.snake.unshift(head);
  if (ateFood) {
    state.score++;
    gpUpdateGameRecord("snake", state.score);
    state.food = gpSnakeRandomFood(state.snake);
    if (!state.food) {
      clearInterval(gpGameIntervals.snake);
      gpGameIntervals.snake = null;
      state.running = false;
      state.ended = true;
      document.getElementById("gp-snake-start").textContent = "Opnieuw";
      gpGameStatus("snake", `Gewonnen · Score: ${state.score}`);
      gpSubmitGameScore("snake", state.score);
      gpSnakeDraw(ctx);
      return;
    }
  } else state.snake.pop();
  gpGameStatus("snake", `Score: ${state.score}`);
  gpSnakeDraw(ctx);
}

function gpNormalizeFlappySettings(value) {
  const normalizeColor = (key) =>
    typeof value?.[key] === "string" && /^#[\da-f]{6}$/i.test(value[key])
      ? value[key].toLowerCase()
      : GP_FLAPPY_DEFAULT_SETTINGS[key];
  const speed = Number(value?.speed);
  return {
    birdColor: normalizeColor("birdColor"),
    pipeColor: normalizeColor("pipeColor"),
    boardColor: normalizeColor("boardColor"),
    speed:
      Number.isInteger(speed) && speed >= 1 && speed <= GP_FLAPPY_SPEEDS.length
        ? speed
        : GP_FLAPPY_DEFAULT_SETTINGS.speed,
  };
}

function gpRenderFlappySettings(modal) {
  if (!modal) return;
  modal.querySelectorAll("[data-flappy-setting]").forEach((input) => {
    input.value = gpFlappySettings[input.dataset.flappySetting];
  });
  const speedLabel = modal.querySelector("#gp-flappy-speed-label");
  if (speedLabel) {
    speedLabel.value = ["Langzaam", "Rustig", "Normaal", "Snel", "Heel snel"][
      gpFlappySettings.speed - 1
    ];
  }
}

function gpLoadFlappySettings(modal, ctx) {
  const previousSpeed = gpFlappySettings.speed;
  chrome.storage.local.get({ [GP_FLAPPY_SETTINGS_KEY]: null }, (result) => {
    if (chrome.runtime.lastError) {
      gpToast("Flappy Bird-instellingen konden niet worden geladen.");
    } else {
      gpFlappySettings = gpNormalizeFlappySettings(result[GP_FLAPPY_SETTINGS_KEY]);
    }
    gpRenderFlappySettings(modal);
    const settings = modal.querySelector("#gp-flappy-settings");
    if (settings) settings.disabled = false;
    if (gpFlappyState?.running && previousSpeed !== gpFlappySettings.speed) {
      gpFlappySchedule(modal, ctx);
    }
    gpFlappyDraw(ctx);
  });
}

function gpSaveFlappySettings(modal, ctx) {
  const previousSpeed = gpFlappySettings.speed;
  gpFlappySettings = gpNormalizeFlappySettings({
    birdColor: modal.querySelector('[data-flappy-setting="birdColor"]').value,
    pipeColor: modal.querySelector('[data-flappy-setting="pipeColor"]').value,
    boardColor: modal.querySelector('[data-flappy-setting="boardColor"]').value,
    speed: Number(modal.querySelector('[data-flappy-setting="speed"]').value),
  });
  gpRenderFlappySettings(modal);
  gpFlappyDraw(ctx);
  if (gpFlappyState?.running && previousSpeed !== gpFlappySettings.speed) {
    gpFlappySchedule(modal, ctx);
  }
  chrome.storage.local.set({ [GP_FLAPPY_SETTINGS_KEY]: gpFlappySettings }, () => {
    if (chrome.runtime.lastError) gpToast("Flappy Bird-instellingen konden niet worden opgeslagen.");
  });
}

function gpFlappyReset(modal, ctx) {
  clearInterval(gpGameIntervals.flappy);
  gpGameIntervals.flappy = null;
  gpFlappyState = {
    birdY: 180,
    velocity: 0,
    pipes: [{ x: 360, gapY: 180, scored: false }],
    score: 0,
    running: false,
    ended: false,
  };
  modal.querySelector("#gp-flappy-start").textContent = "Start";
  gpGameStatus("flappy", "Score: 0 · Druk op Start");
  gpFlappyDraw(ctx);
}

function gpFlappyDraw(ctx) {
  const state = gpFlappyState;
  if (!state) return;
  ctx.fillStyle = gpFlappySettings.boardColor;
  ctx.fillRect(0, 0, 360, 360);
  const ballX = 82;
  const ballRadius = 11;
  const gap = 116;
  const stripeWidth = 10;
  ctx.fillStyle = gpFlappySettings.pipeColor;
  state.pipes.forEach((pipe) => {
    const top = pipe.gapY - gap / 2;
    const bottom = pipe.gapY + gap / 2;
    ctx.fillRect(pipe.x, 0, stripeWidth, top);
    ctx.fillRect(pipe.x, bottom, stripeWidth, 360 - bottom);
  });
  ctx.fillStyle = gpFlappySettings.birdColor;
  ctx.strokeStyle = "rgba(35,45,55,.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ballX, state.birdY, ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!state.running) {
    ctx.fillStyle = "rgba(25,35,45,.68)";
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state.ended ? "Game over · speel opnieuw" : "Druk op Start of Flap", 180, 34);
  }
}

function gpFlappyStart(modal, ctx) {
  if (!gpRequireGamePlayer(modal)) return;
  if (gpFlappyState.ended) gpFlappyReset(modal, ctx);
  if (gpFlappyState.running) return;
  gpFlappyState.running = true;
  gpFlappyState.velocity = -5.2;
  modal.querySelector("#gp-flappy-start").textContent = "Speelt…";
  gpFlappySchedule(modal, ctx);
  gpFlappyDraw(ctx);
}

function gpFlappyFlap(modal, ctx) {
  if (!gpRequireGamePlayer(modal)) return;
  if (gpFlappyState.ended) gpFlappyReset(modal, ctx);
  if (!gpFlappyState.running) {
    gpFlappyStart(modal, ctx);
    return;
  }
  gpFlappyState.velocity = -5.2;
}

function gpFlappySchedule(modal, ctx) {
  clearInterval(gpGameIntervals.flappy);
  gpGameIntervals.flappy = setInterval(
    () => gpFlappyTick(modal, ctx),
    20
  );
}

function gpFlappyTick(modal, ctx) {
  const state = gpFlappyState;
  if (!state?.running) return;
  const ballX = 82;
  const ballRadius = 11;
  const gap = 116;
  const stripeWidth = 10;
  state.velocity = Math.min(7, state.velocity + 0.38);
  state.birdY += state.velocity;
  state.pipes.forEach((pipe) => {
    pipe.x -= GP_FLAPPY_SPEEDS[gpFlappySettings.speed - 1];
    if (!pipe.scored && pipe.x + stripeWidth < ballX) {
      pipe.scored = true;
      state.score++;
      gpUpdateGameRecord("flappy-bird", state.score);
      gpGameStatus("flappy", `Score: ${state.score}`);
    }
  });
  state.pipes = state.pipes.filter((pipe) => pipe.x + stripeWidth > 0);
  const lastPipe = state.pipes[state.pipes.length - 1];
  if (!lastPipe || lastPipe.x < 185) {
    state.pipes.push({ x: lastPipe ? lastPipe.x + 185 : 360, gapY: 98 + Math.random() * 164, scored: false });
  }
  const hitPipe = state.pipes.some((pipe) => {
    const overlapsBall = pipe.x < ballX + ballRadius && pipe.x + stripeWidth > ballX - ballRadius;
    const gapTop = pipe.gapY - gap / 2;
    const gapBottom = pipe.gapY + gap / 2;
    return overlapsBall && (state.birdY - ballRadius < gapTop || state.birdY + ballRadius > gapBottom);
  });
  if (state.birdY - ballRadius < 0 || state.birdY + ballRadius > 360 || hitPipe) {
    clearInterval(gpGameIntervals.flappy);
    gpGameIntervals.flappy = null;
    state.running = false;
    state.ended = true;
    modal.querySelector("#gp-flappy-start").textContent = "Opnieuw";
    gpGameStatus("flappy", `Game over · Score: ${state.score}`);
    gpUpdateGameRecord("flappy-bird", state.score);
    gpSubmitGameScore("flappy-bird", state.score);
  }
  gpFlappyDraw(ctx);
}

function gpWordSnakeRender() {
  const chain = document.getElementById("gp-word-snake-chain");
  if (!chain || !gpWordSnakeState) return;
  chain.replaceChildren(
    ...gpWordSnakeState.words.map((word) => {
      const item = document.createElement("span");
      item.textContent = word;
      return item;
    })
  );
}

function gpWordSnakeSetTurn(active, status) {
  const input = document.getElementById("gp-word-snake-input");
  const submit = document.getElementById("gp-word-snake-submit");
  if (input) input.disabled = !active;
  if (submit) submit.disabled = !active;
  gpGameStatus("word-snake", status);
}

function gpWordSnakeReset() {
  gpWordSnakeState = { words: [], used: new Set(), running: false };
  gpWordSnakeRender();
  gpWordSnakeSetTurn(false, "Druk op Start om te spelen.");
  document.getElementById("gp-word-snake-input").value = "";
  document.getElementById("gp-word-snake-start").textContent = "Start";
}

function gpWordSnakeStart() {
  if (
    gpWordSnakeState?.words.length &&
    !gpWordSnakeState.running &&
    document.getElementById("gp-word-snake-start").textContent === "Verdergaan"
  ) {
    gpWordSnakeState.running = true;
    document.getElementById("gp-word-snake-start").textContent = "Nieuw spel";
    const previous = gpWordSnakeState.words[gpWordSnakeState.words.length - 1];
    gpWordSnakeSetTurn(
      true,
      `Jij bent aan zet · begin met de letter ${previous[previous.length - 1]}.`
    );
    document.getElementById("gp-word-snake-input").focus();
    return;
  }
  gpWordSnakeState = { words: ["school"], used: new Set(["school"]), running: true };
  gpWordSnakeRender();
  document.getElementById("gp-word-snake-start").textContent = "Nieuw spel";
  document.getElementById("gp-word-snake-input").value = "";
  gpWordSnakeSetTurn(true, "Jij bent aan zet · begin met de letter l.");
  document.getElementById("gp-word-snake-input").focus();
}

function gpWordSnakeSubmit() {
  const state = gpWordSnakeState;
  const input = document.getElementById("gp-word-snake-input");
  if (!state?.running || !input) return;
  const word = input.value.trim().toLocaleLowerCase("nl-NL");
  const previous = state.words[state.words.length - 1];
  if (!GP_WORD_SNAKE_WORDS.has(word)) {
    gpWordSnakeSetTurn(true, "Dat woord staat niet in de woordenlijst. Probeer een ander woord.");
    return;
  }
  if (word[0] !== previous[previous.length - 1]) {
    gpWordSnakeSetTurn(
      true,
      `Je woord moet met de letter ${previous[previous.length - 1]} beginnen.`
    );
    return;
  }
  if (state.used.has(word)) {
    gpWordSnakeSetTurn(true, "Dat woord is al gebruikt. Kies een ander woord.");
    return;
  }

  state.words.push(word);
  state.used.add(word);
  gpWordSnakeRender();
  input.value = "";
  const computerChoices = Array.from(GP_WORD_SNAKE_WORDS).filter(
    (candidate) => candidate[0] === word[word.length - 1] && !state.used.has(candidate)
  );
  if (!computerChoices.length) {
    state.running = false;
    gpWordSnakeSetTurn(
      false,
      `Gewonnen! De computer kan geen woord meer bedenken. ${state.words.length} woorden in de ketting.`
    );
    document.getElementById("gp-word-snake-start").textContent = "Opnieuw spelen";
    return;
  }

  const reply = computerChoices[Math.floor(Math.random() * computerChoices.length)];
  state.words.push(reply);
  state.used.add(reply);
  gpWordSnakeRender();
  const playerCanContinue = Array.from(GP_WORD_SNAKE_WORDS).some(
    (candidate) => candidate[0] === reply[reply.length - 1] && !state.used.has(candidate)
  );
  if (!playerCanContinue) {
    state.running = false;
    gpWordSnakeSetTurn(
      false,
      `De computer zegt “${reply}”. Jij hebt geen woord meer. De computer wint.`
    );
    document.getElementById("gp-word-snake-start").textContent = "Opnieuw spelen";
    return;
  }
  gpWordSnakeSetTurn(
    true,
    `De computer zegt “${reply}”. Jij bent aan zet · begin met de letter ${reply[reply.length - 1]}.`
  );
}

const GP_TETRIS_SHAPES = [
  { cells: [[1, 1, 1, 1]], color: "#46a6c8" },
  {
    cells: [
      [1, 1],
      [1, 1],
    ],
    color: "#e5bf3e",
  },
  {
    cells: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    color: "#9b68c7",
  },
  {
    cells: [
      [1, 0, 0],
      [1, 1, 1],
    ],
    color: "#e58a3e",
  },
  {
    cells: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    color: "#4b79cb",
  },
  {
    cells: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    color: "#60b96a",
  },
  {
    cells: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    color: "#db5e61",
  },
];

function gpTetrisReset(modal, ctx) {
  clearInterval(gpGameIntervals.tetris);
  gpGameIntervals.tetris = null;
  gpTetrisState = {
    board: Array.from({ length: 20 }, () => Array(12).fill(null)),
    piece: null,
    score: 0,
    running: false,
    ended: false,
  };
  document.getElementById("gp-tetris-start").textContent = "Start";
  gpTetrisSpawn();
  gpGameStatus("tetris", "Score: 0 · Druk op Start");
  gpTetrisDraw(ctx);
}

function gpTetrisSpawn() {
  const state = gpTetrisState;
  const next = GP_TETRIS_SHAPES[Math.floor(Math.random() * GP_TETRIS_SHAPES.length)];
  state.piece = { cells: next.cells.map((row) => [...row]), color: next.color, x: 4, y: 0 };
  if (!gpTetrisFits(state.piece, 0, 0, state.piece.cells)) {
    state.ended = true;
    state.running = false;
    clearInterval(gpGameIntervals.tetris);
    gpGameIntervals.tetris = null;
    document.getElementById("gp-tetris-start").textContent = "Opnieuw";
    gpGameStatus("tetris", `Game over · Score: ${state.score}`);
    gpUpdateGameRecord("tetris", state.score);
    gpSubmitGameScore("tetris", state.score);
  }
}

function gpTetrisFits(piece, dx, dy, cells) {
  for (let y = 0; y < cells.length; y++) {
    for (let x = 0; x < cells[y].length; x++) {
      if (!cells[y][x]) continue;
      const bx = piece.x + x + dx;
      const by = piece.y + y + dy;
      if (bx < 0 || bx >= 12 || by >= 20 || (by >= 0 && gpTetrisState.board[by][bx])) return false;
    }
  }
  return true;
}

function gpTetrisDraw(ctx) {
  const state = gpTetrisState;
  if (!state) return;
  const size = 20;
  ctx.fillStyle = "#f4f5f7";
  ctx.fillRect(0, 0, 240, 400);
  ctx.strokeStyle = "#e4e6e9";
  ctx.lineWidth = 1;
  for (let y = 0; y <= 20; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * size);
    ctx.lineTo(240, y * size);
    ctx.stroke();
  }
  for (let x = 0; x <= 12; x++) {
    ctx.beginPath();
    ctx.moveTo(x * size, 0);
    ctx.lineTo(x * size, 400);
    ctx.stroke();
  }
  const drawCell = (x, y, color) => {
    if (y < 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  };
  state.board.forEach((row, y) =>
    row.forEach((color, x) => {
      if (color) drawCell(x, y, color);
    })
  );
  if (state.piece) {
    state.piece.cells.forEach((row, y) =>
      row.forEach((filled, x) => {
        if (filled) drawCell(state.piece.x + x, state.piece.y + y, state.piece.color);
      })
    );
  }
}

function gpTetrisStart(modal, ctx) {
  if (!gpRequireGamePlayer(modal)) return;
  if (gpTetrisState.ended) gpTetrisReset(modal, ctx);
  if (gpTetrisState.running) return;
  gpTetrisState.running = true;
  document.getElementById("gp-tetris-start").textContent = "Speelt…";
  gpGameIntervals.tetris = setInterval(() => gpTetrisMove(modal, ctx, 0, 1), 500);
}

function gpTetrisMove(modal, ctx, dx, dy) {
  const state = gpTetrisState;
  if (!state?.running || !state.piece) return;
  if (gpTetrisFits(state.piece, dx, dy, state.piece.cells)) {
    state.piece.x += dx;
    state.piece.y += dy;
    gpTetrisDraw(ctx);
    return;
  }
  if (dy === 0) return;
  state.piece.cells.forEach((row, y) =>
    row.forEach((filled, x) => {
      if (filled && state.piece.y + y >= 0)
        state.board[state.piece.y + y][state.piece.x + x] = state.piece.color;
    })
  );
  const remaining = state.board.filter((row) => row.some((cell) => !cell));
  const cleared = 20 - remaining.length;
  state.board = Array.from({ length: cleared }, () => Array(12).fill(null)).concat(remaining);
  state.score += [0, 100, 300, 500, 800][cleared] || 0;
  gpUpdateGameRecord("tetris", state.score);
  gpGameStatus("tetris", `Score: ${state.score}`);
  gpTetrisSpawn();
  gpTetrisDraw(ctx);
}

function gpTetrisRotate(modal, ctx) {
  const state = gpTetrisState;
  if (!state?.running || !state.piece) return;
  const rotated = state.piece.cells[0].map((_, x) =>
    state.piece.cells.map((row) => row[x]).reverse()
  );
  if (gpTetrisFits(state.piece, 0, 0, rotated)) {
    state.piece.cells = rotated;
    gpTetrisDraw(ctx);
  }
}

function gpTetrisHardDrop(modal, ctx) {
  const state = gpTetrisState;
  if (!state?.running || !state.piece) return;
  while (gpTetrisFits(state.piece, 0, 1, state.piece.cells)) state.piece.y++;
  gpTetrisMove(modal, ctx, 0, 1);
}

function gpBoot() {
  chrome.storage.local.get({ [GP_EXTENSION_ENABLED_KEY]: true }, (result) => {
    gpExtensionEnabled = result[GP_EXTENSION_ENABLED_KEY] !== false;
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[GP_EXTENSION_ENABLED_KEY]) window.location.reload();
    });
    if (gpExtensionEnabled) {
      gpBootEnabled();
      return;
    }
    gpInjectBtn();
    document.addEventListener("click", gpHandleActionClick, true);
    document.addEventListener("click", gpMenuCloseOutside, true);
  });
}

// Set up the profile panel and the rest of the extension UI.
function gpBootEnabled() {
  gpRestoreNavigation();
  gpInjectStyle();
  gpBuild();
  document.getElementById("gg-smartschool-toolbar")?.remove();
  document.addEventListener("keydown", gpHandleGlobalShortcuts, true);
  document.addEventListener("click", gpHandleActionClick, true);
  // Run in capture so Smartschool's own navigation handlers cannot prevent
  // the Yalsify menu from closing when another menu is clicked.
  document.addEventListener("click", gpMenuCloseOutside, true);
  document.addEventListener("click", gpQuickMenuCloseOutside, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      gpMenuClose();
      gpQuickMenuClose();
    }
  });
  gpInjectBtn();
  chrome.storage.local.get({ [GP_PIN_KEY]: [] }, (result) =>
    gpUpdatePinnedTabs(result[GP_PIN_KEY])
  );
  chrome.storage.local.get({ [GP_KEY]: null }, (r) => {
    if (r[GP_KEY]) gpApply(r[GP_KEY]);
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[GP_KEY]?.newValue) gpApply(changes[GP_KEY].newValue);
    if (area === "local" && changes[GP_PIN_KEY]) gpUpdatePinnedTabs(changes[GP_PIN_KEY].newValue);
    if (area === "local" && (changes[GP_HOMEWORK_KEY] || changes[GP_FAVORITES_KEY]))
      gpRefreshHomeSummary();
    if (
      area === "local" &&
      Object.keys(changes).some((key) => key.startsWith(`${GP_GRADE_SUMMARY_KEY}:`))
    )
      gpRefreshHomeSummary();
  });
  if (window.top === window) {
    // Alleen vragen als we zeker ingelogd zijn (topnav aanwezig, geen loginpagina).
    // De melding wordt pas in de service worker verbruikt als deze check slaagt.
    let tries = 0;
    const tryWhatsNew = () => {
      if (gpIsLoginPage()) return;
      if (!gpFindTopnav()) {
        if (++tries < 20) setTimeout(tryWhatsNew, 500);
        return;
      }
      chrome.runtime.sendMessage({ type: "yalsify-open-whats-new-if-pending" }, (response) => {
        if (chrome.runtime.lastError || !response?.update) return;
        gpShowWhatsNew(response.update);
      });
    };
    tryWhatsNew();
  }
}

function gpShowWhatsNew(update) {
  if (gpIsLoginPage() || document.getElementById("gg-yalsify-whats-new")) return;

  const host = document.createElement("div");
  host.id = "gg-yalsify-whats-new";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { all:initial; position:fixed; inset:0; z-index:2147483647; display:block; }
      .backdrop { position:absolute; inset:0; display:grid; place-items:center; padding:16px; background:rgba(0,0,0,.38); font-family:Arial,Helvetica,sans-serif; }
      .dialog { width:min(100%,560px); max-height:min(86vh,680px); display:flex; flex-direction:column; overflow:hidden; color:#333; background:#fff; border:1px solid #c9ced6; border-radius:2px; box-shadow:0 6px 20px rgba(28,39,54,.25); }
      .header { min-height:48px; display:flex; align-items:center; gap:12px; padding:0 12px 0 16px; color:#fff; background:var(--blue); }
      .brand { min-width:0; display:flex; align-items:center; gap:9px; flex:1; font-size:16px; font-weight:600; }
      .brand img { width:25px; height:25px; display:block; }
      .version { flex-shrink:0; color:#fff; font-size:12px; }
      .close { width:32px; height:32px; display:grid; place-items:center; flex-shrink:0; border:1px solid rgba(255,255,255,.65); border-radius:2px; color:#fff; background:transparent; font:22px/1 Arial,sans-serif; cursor:pointer; }
      .close:hover { background:rgba(255,255,255,.15); }
      .body { overflow:auto; padding:20px 24px; }
      h1 { margin:0 0 7px; font-size:21px; line-height:1.3; font-weight:600; }
      .intro { margin:0 0 15px; color:#666; font-size:13px; line-height:1.5; }
      .updates { margin:0; padding:0; list-style:none; }
      .updates li { padding:9px 2px; border-bottom:1px solid #e5e5e5; }
      .mark { width:7px; height:7px; flex:0 0 7px; margin:6px 2px 0 1px; border-radius:50%; background:var(--blue); }
      .updates strong { display:block; margin:0 0 3px; font-size:14px; font-weight:600; }
      .updates .description { display:block; color:#666; font-size:13px; line-height:1.45; }
      .footer { display:flex; justify-content:flex-end; padding:12px 16px; background:#f7f7f7; border-top:1px solid #ddd; }
      .done { min-height:36px; padding:0 16px; border:1px solid #d5d9df; border-radius:2px; color:#333; background:#fff; font:13px Arial,Helvetica,sans-serif; cursor:pointer; }
      .done:hover { background:#f0f0f0; border-color:#aaa; }
      .close:focus-visible,.done:focus-visible { outline:2px solid #174ea6; outline-offset:2px; }
      @media (max-width:520px) { .body { padding:17px; } .header { padding-left:12px; } .version { display:none; } }
    </style>
    <div class="backdrop">
      <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="gg-whats-new-title" tabindex="-1">
        <header class="header">
          <div class="brand"><img src="${chrome.runtime.getURL("icon_48.png")}" alt=""><span>Wat is er nieuw in Yalsify?</span></div>
          <span class="version"></span>
          <button class="close" type="button" aria-label="Sluiten">×</button>
        </header>
        <div class="body">
        <h1 id="gg-whats-new-title">Bijgewerkt voor jou</h1>
        <p class="intro">Alles wat er recent bij is gekomen, per onderdeel.</p>
        <h2>Resultaten</h2>
        <ul class="updates">
          <li><strong>Resultatenvenster naast het menu</strong><span class="description">Het venster sluit aan op de Smartschool-zijbalk, met dezelfde knop als de andere onderdelen.</span></li>
          <li><strong>Trends</strong><span class="description">Stijgers en dalers per vak en voor je totaal, met een grafiek over de tijd.</span></li>
          <li><strong>Periodes</strong><span class="description">Kies de periode in Overzicht zelf, of bekijk alle periodes met dezelfde vakkaartjes. Vergelijk ook twee periodes naast elkaar.</span></li>
          <li><strong>Weken</strong><span class="description">Een overzicht van elke week met de veranderingen. Is er een nieuwe week, dan toont het extensie-icoon een badge met het weeknummer.</span></li>
          <li><strong>Wat als</strong><span class="description">Reken uit welk punt je nog nodig hebt. Staat nu apart in de balk, net als Trends.</span></li>
          <li><strong>Alle punten als raster</strong><span class="description">Beweeg over een vakje om het juiste punt te zien. Exporteren kan als CSV en als JSON.</span></li>
        </ul>
        <h2>Vergelijken en klasgroepen</h2>
        <ul class="updates">
          <li><strong>Klasgroep maken</strong><span class="description">Je ziet ook het klasgemiddelde. De eigenaar maakt een uitnodigingslink; wie die opent, komt in de groep.</span></li>
          <li><strong>Leden beheren</strong><span class="description">De eigenaar kan leden verwijderen en de link vernieuwen. Voor klasgroepen moet het SQL-script eenmalig in Supabase staan.</span></li>
        </ul>
        <h2>Snelmenu en thema</h2>
        <ul class="updates">
          <li><strong>Snelmenu opent alles</strong><span class="description">Zoek in alle pagina's van Smartschool, met een rustiger uiterlijk.</span></li>
          <li><strong>Thema's delen via link</strong><span class="description">Stuur je kleuren door als link of code, anderen passen ze met een klik toe.</span></li>
        </ul>
        <h2>Chat en website</h2>
        <ul class="updates">
          <li><strong>Inloggen in de chat</strong><span class="description">Het inlogvenster van de chat loopt nu via de extensie, zonder foutmelding over de pagina.</span></li>
          <li><strong>Website leest je punten</strong><span class="description">De nieuwe Yalsify-website haalt je punten rechtstreeks uit de extensie.</span></li>
        </ul>
        </div>
        <footer class="footer"><button class="done" type="button">Sluiten</button></footer>
      </section>
    </div>`;

  const version = shadow.querySelector(".version");
  version.textContent = update?.version
    ? `Versie ${update.version}${update.previousVersion ? ` · bijgewerkt vanaf ${update.previousVersion}` : ""}`
    : "Yalsify is bijgewerkt.";

  let onKeydown;
  const close = () => {
    host.remove();
    document.removeEventListener("keydown", onKeydown, true);
  };
  shadow.querySelector(".close").addEventListener("click", close);
  shadow.querySelector(".done").addEventListener("click", close);
  shadow.querySelector(".backdrop").addEventListener("click", (event) => {
    if (event.target === shadow.querySelector(".backdrop")) close();
  });
  onKeydown = (event) => {
    if (event.key === "Escape") {
      close();
      document.removeEventListener("keydown", onKeydown, true);
    }
  };
  document.addEventListener("keydown", onKeydown, true);
  document.body.appendChild(host);
  shadow.querySelector(".dialog").focus();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", gpBoot);
else gpBoot();

new MutationObserver(() => {
  if (gpExtensionEnabled === null) return;
  if (!gpExtensionEnabled) {
    gpInjectBtn();
    return;
  }
  gpInjectBtn();
  gpRenderPinnedButtons();
  gpApplyNavigation();
  gpEmphasizeProfileEntry();
  if (gpActivePhoto) gpApplyProfilePhotos(gpActivePhoto);
  gpInstallHomePomodoro();
}).observe(document.body, { childList: true, subtree: true });
document.addEventListener("click", () => requestAnimationFrame(() => {
  if (!gpExtensionEnabled) return;
  gpEmphasizeProfileEntry();
  if (gpActivePhoto) gpApplyProfilePhotos(gpActivePhoto);
}), true);
