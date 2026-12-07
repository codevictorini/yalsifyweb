"use strict";

 (async () => {
  const extensionEnabled = await new Promise((resolve) => {
    chrome.storage.local.get({ yalsify_extension_enabled: true }, (result) => {
      resolve(result.yalsify_extension_enabled !== false);
    });
  });
  if (!extensionEnabled) return;

  const CHAT_SETTINGS_KEY = "yalsify_chat_settings";
  const CHAT_THEME_KEY = "yalsify_chat_theme";
  const CHAT_ROOM = "algemeen";
  const MOD_ROOM = "mod";
  const CHAT_MODAL_ID = "gg-gridgrades-chat";
  const COUNTING_MODAL_ID = "gg-gridgrades-counting";
  const GUESS_NUMBER_MODAL_ID = "gg-gridgrades-guess-number";
  const WORD_SNAKE_MODAL_ID = "gg-gridgrades-word-snake";
  const NAME_MODAL_ID = "gg-gridgrades-name";
  const PROFILE_FONT_FAMILIES = {
    system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    arial: "Arial, Helvetica, sans-serif",
    georgia: 'Georgia, "Times New Roman", serif',
    verdana: "Verdana, Geneva, sans-serif",
    trebuchet: '"Trebuchet MS", sans-serif',
    monospace: '"Courier New", monospace',
  };
  let pollTimer = null;
  let typingTimer = null;
  let lastTypingSent = 0;
  let typingUnavailable = false;
  let countingPollTimer = null;
  let countingRefreshBusy = false;
  let guessNumberPollTimer = null;
  let guessNumberRefreshBusy = false;
  let wordSnakePollTimer = null;
  let wordSnakeRefreshBusy = false;
  let presenceTimer = null;
  let presenceRoom = "";
  let presenceListRequest = 0;
  const presenceConnectionId =
    globalThis.crypto?.randomUUID?.() ||
    "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
      const random = Math.floor(Math.random() * 16);
      return (character === "x" ? random : (random & 0x3) | 0x8).toString(16);
    });
  let joined = false;
  let busy = false;
  let connected = false;
  let nickname = "";
  let nameRequiredForAccount = false;
  let isAdmin = false;
  let isModerator = false;
  let canModerate = false;
  let canManageBans = false;
  let canManageUsers = false;
  let canAccessModChat = false;
  let canAssignRoles = false;
  let canManageBlockedWords = false;
  let canManageChatRules = false;
  let canManageRooms = false;
  let canManageEmojis = false;
  let canUploadBanner = false;
  let canPinMessages = false;
  let currentUserId = "";
  let accountNickname = "";
  let canChangeNickname = true;
  let canSetStatus = true;
  let canSetAvatar = true;
  let selectedAvatarPreviewUrl = "";
  let isBanned = false;
  let isOwner = false;
  let currentRoom = CHAT_ROOM;
  let countingSubmitting = false;
  let guessNumberSubmitting = false;
  let wordSnakeSubmitting = false;
  let logsRequested = false;
  let chatTheme = "light";
  let chatAccent = "";
  let showSendButton = true;
  let hideRulesForMe = false;
  let hideRoleBadge = false;
  let showVerifiedBadge = false;
  let currentAvatarUrl = "";
  let chatRules = "";
  let muteReason = "";
  let muteExpiresAt = "";
  let banReason = "";
  let rulesReadyTimer = null;
  let rulesShownAt = 0;
  let rulesCountdownEndsAt = 0;
  let activeMute = false;
  let mentionOptions = [];
  let mentionBadgeTimer = null;
  let lastUnreadMentionCount = null;
  let composeEmojiSelection = null;
  let profileModal = null;
  let replyTarget = null;
  let currentMessages = [];
  let rulesAcceptedForOpening = false;
  const UNICODE_EMOJI = Array.isArray(globalThis.YALSIFY_UNICODE_EMOJI)
    ? globalThis.YALSIFY_UNICODE_EMOJI.map(([emoji, name, group]) => ({
        emoji,
        name: emoji === "😭" ? "sob" : name,
        group,
      }))
    : [];
  const EMOJI_BY_NAME = new Map(UNICODE_EMOJI.map(({ emoji, name }) => [name, emoji]));
  const EMOJI_SHORTCUTS = {
    "+1": "👍",
    "-1": "👎",
    blush: "😊",
    clap: "👏",
    cry: "😢",
    fire: "🔥",
    grinning: "😁",
    grin: "😁",
    heart: "❤️",
    heart_eyes: "😍",
    joy: "😂",
    laughing: "😆",
    rofl: "🤣",
    loudly_crying_face: "😭",
    sad: "😢",
    scream: "😱",
    smile: "😄",
    smiley: "😃",
    sob: "😭",
    sunglasses: "😎",
    thinking: "🤔",
    thumbsup: "👍",
    thumbsdown: "👎",
    thumbs_up: "👍",
    thumbs_down: "👎",
    tada: "🎉",
    thinking_face: "🤔",
    wave: "👋",
    wink: "😉",
    yum: "😋",
  };
  Object.entries(EMOJI_SHORTCUTS).forEach(([name, emoji]) => EMOJI_BY_NAME.set(name, emoji));
  const UNICODE_EMOJI_SET = new Set(UNICODE_EMOJI.map(({ emoji }) => emoji));
  const UNICODE_EMOJI_NAMES = new Set(UNICODE_EMOJI.map(({ name }) => name));
  const EMOJI_SUGGESTION_OPTIONS = [
    ...UNICODE_EMOJI.map(({ name, emoji, group }) => ({
      emoji,
      name,
      search: `${name} ${group}`.toLocaleLowerCase(),
      display: `:${name}:`,
      value: emoji,
    })),
    ...Array.from(EMOJI_SHORTCUTS, ([name, emoji]) => ({
      emoji,
      name,
      search: name.toLocaleLowerCase(),
      display: `:${name}:`,
      value: emoji,
    })).filter((item) => !UNICODE_EMOJI_NAMES.has(item.name)),
  ];
  const COMMON_EMOJI_NAMES = [
    "fire",
    "joy",
    "heart",
    "thumbsup",
    "thumbsdown",
    "grinning",
    "smile",
    "laughing",
    "sob",
    "thinking",
    "tada",
    "eyes",
    "clap",
    "wave",
    "rocket",
    "100",
    "party_popper",
    "sparkles",
    "skull",
    "pray",
    "heart_eyes",
    "wink",
  ];
  let badgeOptions = [];
  let selectedBadgeRole = "";
  let ownerUsers = [];
  let ownerThemes = [];
  let ownerThemesReturnToChat = false;
  let customEmojis = [];
  let customEmojiLoadedAt = 0;
  let chatRooms = [{ room_id: CHAT_ROOM, name: "Algemeen" }];
  let preferenceSaveQueue = Promise.resolve();
  let nameApprovalTimer = null;
  let waitingForNameApproval = false;
  let requestedChatView = "chat";

  async function openOwnerThemes(returnToChat = false) {
    if (!isOwner) return;
    ownerThemesReturnToChat = returnToChat;
    document.getElementById("gg-chat-owner-themes-back").textContent = returnToChat
      ? "Terug naar chat"
      : "Terug naar Chatbeheer";
    document.getElementById("gg-chat-main").hidden = true;
    document.getElementById("gg-chat-owner-panel").hidden = true;
    document.getElementById("gg-chat-owner-mutes-panel").hidden = true;
    document.getElementById("gg-chat-roles-panel").hidden = true;
    document.getElementById("gg-chat-owner-themes-panel").hidden = false;
    document.querySelector(`#${CHAT_MODAL_ID} .gg-chat-title`).textContent = "Thema-bibliotheek";
    resetOwnerThemeForm();
    await loadOwnerThemes();
  }

  function closeOwnerThemes() {
    document.getElementById("gg-chat-owner-themes-panel").hidden = true;
    if (ownerThemesReturnToChat) {
      document.getElementById("gg-chat-main").hidden = false;
      document.querySelector(`#${CHAT_MODAL_ID} .gg-chat-title`).textContent = "Chat";
      ownerThemesReturnToChat = false;
    } else {
      document.getElementById("gg-chat-owner-panel").hidden = false;
      document.querySelector(`#${CHAT_MODAL_ID} .gg-chat-title`).textContent = "Chatbeheer";
    }
  }

  async function loadOwnerThemes() {
    const status = document.getElementById("gg-chat-theme-status");
    const list = document.getElementById("gg-chat-theme-list");
    status.textContent = "Thema’s laden…";
    list.replaceChildren();
    try {
      ownerThemes = await chatCall("owner-profile-themes-list");
      if (!Array.isArray(ownerThemes)) throw new Error("De server gaf geen geldige thema’s terug.");
      status.textContent = ownerThemes.length ? "" : "Er zijn nog geen thema’s.";
      ownerThemes.forEach((theme) => {
        const row = document.createElement("div");
        row.className = "gg-chat-theme-row";
        const info = document.createElement("div");
        const name = document.createElement("span");
        name.className = "gg-chat-theme-name";
        name.textContent = theme.name;
        const visibility = document.createElement("small");
        visibility.className = "gg-chat-theme-state";
        visibility.textContent = theme.is_visible ? "Zichtbaar voor iedereen" : "Verborgen";
        name.appendChild(visibility);
        const swatches = document.createElement("div");
        swatches.className = "gg-chat-theme-swatches";
        [theme.navigation, theme.background].forEach((color) => {
          const swatch = document.createElement("span");
          swatch.className = "gg-chat-theme-swatch";
          if (/^#[0-9a-f]{6}$/i.test(color)) swatch.style.backgroundColor = color;
          swatches.appendChild(swatch);
        });
        info.append(name, swatches);
        const actions = document.createElement("div");
        actions.className = "gg-chat-theme-actions";
        [
          ["edit", "Aanpassen"],
          ["visibility", theme.is_visible ? "Verbergen voor iedereen" : "Publiceren voor iedereen"],
          ["delete", "Verwijderen"],
        ].forEach(([action, label]) => {
          const button = document.createElement("button");
          button.className = "gg-chat-mod";
          button.type = "button";
          button.dataset.themeAction = action;
          button.dataset.themeId = theme.id;
          button.textContent = label;
          actions.appendChild(button);
        });
        row.append(info, actions);
        list.appendChild(row);
      });
    } catch (error) {
      status.textContent = `Thema’s laden mislukt: ${error.message}`;
    }
  }

  function resetOwnerThemeForm() {
    const form = document.getElementById("gg-chat-owner-theme-form");
    if (!form) return;
    form.reset();
    document.getElementById("gg-chat-theme-id").value = "";
    document.getElementById("gg-chat-theme-visible").checked = true;
    document.getElementById("gg-chat-theme-status").textContent = "";
  }

  async function submitOwnerTheme(event) {
    event.preventDefault();
    if (!isOwner) return;
    const status = document.getElementById("gg-chat-theme-status");
    const button = document.getElementById("gg-chat-theme-save");
    button.disabled = true;
    status.textContent = "Thema opslaan…";
    try {
      await chatCall("owner-profile-themes-save", {
        id: document.getElementById("gg-chat-theme-id").value,
        name: document.getElementById("gg-chat-theme-name").value,
        navigation: document.getElementById("gg-chat-theme-navigation").value,
        background: document.getElementById("gg-chat-theme-background").value,
        font: document.getElementById("gg-chat-theme-font").value,
        isVisible: document.getElementById("gg-chat-theme-visible").checked,
      });
      resetOwnerThemeForm();
      await loadOwnerThemes();
      status.textContent = "Thema opgeslagen.";
    } catch (error) {
      status.textContent = `Thema opslaan mislukt: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  }

  async function handleOwnerThemeAction(event) {
    const button = event.target.closest("[data-theme-action]");
    if (!button || !isOwner) return;
    const theme = ownerThemes.find((item) => item.id === button.dataset.themeId);
    if (!theme) return;
    if (button.dataset.themeAction === "edit") {
      document.getElementById("gg-chat-theme-id").value = theme.id;
      document.getElementById("gg-chat-theme-name").value = theme.name;
      document.getElementById("gg-chat-theme-navigation").value = theme.navigation;
      document.getElementById("gg-chat-theme-background").value = theme.background;
      document.getElementById("gg-chat-theme-font").value = theme.font;
      document.getElementById("gg-chat-theme-visible").checked = theme.is_visible;
      document.getElementById("gg-chat-theme-name").focus();
      return;
    }
    const status = document.getElementById("gg-chat-theme-status");
    if (button.dataset.themeAction === "visibility") {
      try {
        await chatCall("owner-profile-themes-save", {
          id: theme.id,
          name: theme.name,
          navigation: theme.navigation,
          background: theme.background,
          font: theme.font,
          isVisible: !theme.is_visible,
        });
        await loadOwnerThemes();
      } catch (error) {
        status.textContent = `Thema aanpassen mislukt: ${error.message}`;
      }
      return;
    }
    if (button.dataset.themeAction === "delete" && confirm(`Thema "${theme.name}" verwijderen?`)) {
      status.textContent = "Thema verwijderen…";
      try {
        await chatCall("owner-profile-themes-delete", { id: theme.id });
        await loadOwnerThemes();
        status.textContent = "Thema verwijderd.";
      } catch (error) {
        status.textContent = `Thema verwijderen mislukt: ${error.message}`;
      }
    }
  }

  function buildChat() {
    if (document.getElementById(CHAT_MODAL_ID)) return;

    const style = document.createElement("style");
    style.id = `${CHAT_MODAL_ID}-style`;
    style.textContent = `
      #${CHAT_MODAL_ID} {
        --chat-ink:#202938;--chat-muted:#697586;--chat-line:#e9e2d7;--chat-surface:#fbf8f4;
        --chat-subtle:#f4efe8;--chat-accent:#ff520e;--chat-accent-hover:#e04500;
        position:fixed;inset:0;z-index:100001;display:none;align-items:center;justify-content:center;
        padding:16px;background:rgba(24,32,45,.48);
        font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:var(--chat-ink);
      }

      #${CHAT_MODAL_ID}[data-theme="dark"] {
        --chat-ink:#edf1f7;--chat-muted:#a3adbc;--chat-line:#36404e;--chat-surface:#202833;
        --chat-subtle:#171e27;--chat-accent:#ff7a3d;--chat-accent-hover:#ff9461;
      }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-card { border-color:#37414f;box-shadow:0 24px 70px rgba(0,0,0,.48); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-head { border-color:var(--chat-line); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-close { border-color:var(--chat-line);background:var(--chat-surface);color:var(--chat-muted); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-close:hover { border-color:#4a5667;background:#2a3441;color:var(--chat-ink); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-input,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-owner-row select { border-color:#3b4655;background:#1a222c;color:var(--chat-ink); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-input::placeholder { color:#8995a5; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-messages,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-word-alert-list,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-logs { border-color:var(--chat-line);background:var(--chat-subtle); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-messages { background:var(--chat-surface); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-msg { border-color:#394453;background:#222b36;box-shadow:none; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-content,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-log-content { color:#d2d9e3; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-time,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-owner-account small { color:#a0abba; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-mod { border-color:#414c5b;background:#252f3b;color:#d4dbe5; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-mod:hover { border-color:#536174;background:#303b49; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-userbar { border-color:var(--chat-line);background:#1a222c;color:var(--chat-muted); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-admin-tools { border-color:var(--chat-line); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-word-alert,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-log { border-color:var(--chat-line); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-word-alert small,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-log-meta { color:var(--chat-muted); }
      #${CHAT_MODAL_ID}[data-theme="dark"] #gg-chat-gate:not([hidden]) { color:var(--chat-muted); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-status.error { color:#ff9b9b; }
      #${CHAT_MODAL_ID}.open { display:flex; }
      #${CHAT_MODAL_ID}.fullscreen { padding:0; }
      #${NAME_MODAL_ID} {
        --chat-accent:#ff520e;--chat-accent-hover:#e04500;
        position:fixed;inset:0;z-index:100002;display:none;align-items:center;justify-content:center;
        padding:16px;background:rgba(24,32,45,.58);
        font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#202938;
      }
      #${NAME_MODAL_ID}.open { display:flex; }
      #${NAME_MODAL_ID} * { box-sizing:border-box; }
      #${NAME_MODAL_ID} [hidden] { display:none !important; }
      .gg-chat-name-card {
        width:min(410px,100%);padding:24px;border:1px solid #e1e6ed;border-radius:12px;
        background:#fff;box-shadow:0 18px 55px rgba(16,24,40,.24);
      }
      .gg-chat-name-card h2 { margin:0 0 8px;font-size:1.2rem; }
      .gg-chat-name-card p { margin:0 0 16px;color:#697586;font-size:.9rem;line-height:1.45; }
      .gg-chat-name-card .gg-chat-input { width:100%;margin-bottom:12px; }
      .gg-chat-name-card .gg-chat-button {
        display:block;width:100%;min-height:38px;margin-top:2px;
        border:1px solid #ff520e;border-radius:5px;background:#ff520e;color:#fff;
        font:inherit;font-size:.84rem;font-weight:600;cursor:pointer;
      }
      .gg-chat-name-card .gg-chat-button:hover:not(:disabled) { border-color:#e04500;background:#e04500; }
      #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-name-card { padding:0;overflow:hidden;background:#fbf8f4; }
      .gg-chat-rules-top { display:flex;align-items:center;gap:16px;padding:22px 28px;background:#2b2f36;color:#f4efe9; }
      .gg-chat-rules-top svg { width:62px;height:auto;flex:none;filter:drop-shadow(0 4px 0 rgba(0,0,0,.25)); }
      .gg-chat-name-card .gg-chat-rules-top h2 { margin:0;color:#fff;font-size:1.5rem;font-weight:800;letter-spacing:-.02em; }
      .gg-chat-name-card .gg-chat-rules-top p { margin:2px 0 0;color:#c9c3ba;font-size:.88rem; }
      .gg-chat-rules-list { flex:1;min-height:0;max-height:min(46vh,420px);overflow:auto;margin:0;padding:8px 28px 4px;list-style:none; }
      .gg-chat-rules-list li { display:flex;align-items:flex-start;gap:14px;padding:13px 0;border-bottom:1px solid #e9e2d7;color:#22252b;font-size:.95rem;line-height:1.45;overflow-wrap:anywhere; }
      .gg-chat-rules-list li:last-child { border-bottom:0; }
      .gg-chat-rules-list li b { flex:none;display:grid;width:27px;height:27px;place-items:center;border-radius:50%;background:#ff520e;color:#fff;font-size:.8rem; }
      .gg-chat-rules-list li span { padding-top:3px; }
      .gg-chat-rules-foot { display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:16px 28px 22px; }
      #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-rules-foot #gg-chat-rules-accept { width:auto;flex:none; }
      .gg-chat-rules-foot .gg-chat-rules-countdown { margin:0 !important;flex:1 1 180px;color:#8b8479 !important;font-size:.8rem !important;text-align:left !important; }
      #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-rules-foot #gg-chat-rules-accept { align-self:auto;border-color:#ff520e;background:#ff520e;opacity:1; }
      #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-rules-foot #gg-chat-rules-accept:hover:not(:disabled) { border-color:#e04500;background:#e04500; }
      #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-rules-foot #gg-chat-rules-accept:disabled { border-color:#e4ddd2;background:#e4ddd2;color:#9d958a;opacity:1; }
      .gg-chat-rules-copy { min-height:130px;max-height:min(48vh,430px);overflow:auto;margin:12px 0;padding:16px;border:1px solid #e2e7ed;border-radius:8px;background:#f7f8fa;color:#354154;font-size:.88rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere; }
      .gg-chat-name-card textarea { width:100%;min-height:130px;resize:vertical;padding:9px;border:1px solid #d7dde6;border-radius:5px;font:inherit;font-size:.82rem;line-height:1.45; }
      .gg-chat-name-card .gg-chat-rules-countdown { min-height:1.2em;margin:8px 0;color:#697586;text-align:center;font-size:.8rem; }
      .gg-chat-name-card .gg-chat-button:disabled { cursor:wait;opacity:.58; }
      #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-name-card { width:min(600px,calc(100vw - 32px));max-height:min(82vh,700px);display:flex;flex-direction:column; }
      #${NAME_MODAL_ID}[data-step="rules"] #gg-chat-rules-step { display:flex;min-height:0;flex-direction:column; }
      #${NAME_MODAL_ID}[data-step="rules"] #gg-chat-rules-step > p { margin-bottom:8px; }
      #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-rules-copy { flex:1; }
      #${NAME_MODAL_ID}[data-step="rules"] #gg-chat-rules-accept { align-self:flex-end;min-width:190px;min-height:40px;border-radius:7px; }
      #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-rules-countdown { text-align:left; }
      #gg-chat-profile { position:fixed;inset:0;z-index:100003;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(24,32,45,.5);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#202938; }
      #gg-chat-profile.open { display:flex; }
      #gg-chat-profile * { box-sizing:border-box; }
      #gg-chat-profile [hidden] { display:none !important; }

      /* ── Kaart ── */
      .gg-chat-profile-card {
        position:relative;
        width:min(460px,100%);max-height:calc(100vh - 32px);overflow:auto;
        border-radius:12px;background:var(--profile-background,#fff);color:var(--profile-text,#202938);
        box-shadow:0 18px 48px rgba(0,0,0,.2);
        font-family:var(--profile-font,system-ui,sans-serif);
        border:1px solid var(--profile-section-border,rgba(17,24,39,.12));
      }
      .gg-chat-profile-card * { font-family:var(--profile-font,system-ui,sans-serif); }

      /* ── Banner ── */
      .gg-chat-profile-banner {
        width:100%;height:124px;object-fit:cover;display:block;
        border-radius:12px 12px 0 0;
      }
      .gg-chat-profile-banner-placeholder {
        width:100%;height:124px;border-radius:12px 12px 0 0;
        background:linear-gradient(135deg,var(--profile-color,#ff520e) 0%,var(--profile-background,#6b8fd6) 100%);
      }

      /* ── Avatar overlappend op banner ── */
      .gg-chat-profile-inner {
        padding:0 22px 22px;
      }
      .gg-chat-profile-content {
        display:grid;gap:18px;
      }
      .gg-chat-profile-identity {
        display:flex;align-items:center;gap:16px;
        min-width:0;margin-top:-36px;padding-right:42px;
      }
      .gg-chat-profile-identity-copy {
        display:grid;gap:5px;min-width:0;padding-top:36px;
      }
      .gg-chat-profile-avatar {
        display:flex;align-items:center;justify-content:center;
        width:80px;height:80px;flex-shrink:0;
        border-radius:50%;border:4px solid var(--profile-background,#fff);
        background:var(--avatar-color,#4267a8);
        color:#fff;font-size:1.3rem;font-weight:700;line-height:1;
        text-align:center;object-fit:cover;
        box-shadow:0 1px 4px rgba(0,0,0,.16);
      }

      /* ── Sluitknop (rechtsboven in de kaart) ── */
      #gg-chat-profile .gg-chat-profile-close {
        position:absolute;top:12px;right:12px;z-index:1;
        width:32px;height:32px;border:1px solid rgba(255,255,255,.55);border-radius:50%;
        background:rgba(17,24,39,.58);color:#fff;
        font-size:18px;line-height:1;cursor:pointer;
        display:grid;place-items:center;
        backdrop-filter:blur(4px);
      }
      #gg-chat-profile .gg-chat-profile-close:hover { background:rgba(17,24,39,.78); }

      /* ── Naam & status ── */
      .gg-chat-profile-name {
        overflow:hidden;margin:0;color:var(--profile-text,#202938);font-size:1.15rem;font-weight:700;
        letter-spacing:-.025em;line-height:1.2;text-overflow:ellipsis;
      }
      .gg-chat-profile-status {
        min-height:1em;color:var(--profile-muted,#5f6875);font-size:.82rem;line-height:1.4;
      }
      .gg-chat-profile-bio { margin:6px 0 0;color:var(--profile-muted,#5f6875);font-size:.8rem;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere; }

      /* ── Rollen-sectie ── */
      .gg-chat-profile-section {
        padding:13px 15px;
        border:1px solid var(--profile-section-border,rgba(17,24,39,.12));border-radius:8px;
        background:var(--profile-section-background,rgba(255,255,255,.55));
      }
      .gg-chat-profile-section h3 {
        margin:0 0 10px;color:var(--profile-muted,#616b78);font-size:.7rem;font-weight:650;
        letter-spacing:.045em;text-transform:uppercase;
      }
      .gg-chat-profile-roles { display:flex;flex-wrap:wrap;gap:7px; }
      .gg-chat-profile-role {
        padding:4px 10px;border-radius:5px;
        background:var(--profile-role-background,rgba(255,255,255,.7));color:var(--profile-text,#374151);
        font-size:.74rem;font-weight:600;
        border:1px solid var(--profile-section-border,rgba(17,24,39,.12));
      }

      /* ── Acties (Profiel aanpassen knop e.d.) ── */
      .gg-chat-profile-save {
        display:inline-flex;align-items:center;gap:6px;
        justify-content:center;min-height:36px;padding:8px 15px;
        border:none;border-radius:6px;
        background:var(--profile-color,#ff520e);color:var(--profile-action-text,#fff);
        font:inherit;font-size:.78rem;font-weight:600;cursor:pointer;
        transition:opacity .15s;
      }
      .gg-chat-profile-save:hover { opacity:.88; }
      #gg-chat-profile .gg-chat-profile-content > .gg-chat-profile-save { justify-self:start;min-height:32px;padding:6px 12px;font-size:.75rem;line-height:1.2; }
      .gg-chat-profile-save:disabled,.gg-chat-profile-edit button:disabled { cursor:wait;opacity:.5; }

      /* ── Bewerkformulier ── */
      .gg-chat-profile-card.is-editing { width:min(560px,100%); }
      .gg-chat-profile-card.is-editing .gg-chat-profile-section {
        padding:20px;border-color:#e1e5eb;border-radius:14px;background:#fff;
      }
      .gg-chat-profile-card.is-editing .gg-chat-profile-section h3 {
        margin:0;color:#202938;font-size:1.2rem;font-weight:700;letter-spacing:-.025em;text-transform:none;
      }
      .gg-chat-profile-edit-intro { margin:-8px 0 2px;color:#667085;font-size:.82rem;line-height:1.5; }
      .gg-chat-profile-edit { display:grid;gap:14px; }
      .gg-chat-profile-edit-fields { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px; }
      .gg-chat-profile-edit-fields > label:first-child,
      .gg-chat-profile-edit-fields > .gg-chat-profile-status-notice { grid-column:1/-1; }
      .gg-chat-profile-edit-fields > .gg-chat-profile-bio-field { grid-column:1/-1; }
      .gg-chat-profile-edit label { display:grid;gap:6px;color:#344054;font-size:.78rem;font-weight:600; }
      .gg-chat-profile-edit label small { color:#667085;font-size:.7rem;font-weight:400;line-height:1.4; }
      .gg-chat-profile-edit textarea[name="bio"] { min-height:88px;padding:9px;border:1px solid #d0d5dd;border-radius:6px;background:#fff;color:#202938;font:inherit;font-weight:400;resize:vertical; }
      .gg-chat-profile-setting-heading { display:flex;align-items:center;gap:7px;margin:0;color:#344054;font-size:.82rem;font-weight:650; }
      .gg-chat-profile-setting-icon {
        display:grid;width:24px;height:24px;flex:none;place-items:center;
        border:1px solid #ffd9c4;border-radius:7px;background:#fff1e8;color:#ff520e;
      }
      .gg-chat-profile-setting-icon svg { display:block;width:14px;height:14px; }
      .gg-chat-profile-edit input[type="text"],
      .gg-chat-profile-edit textarea {
        width:100%;min-height:42px;padding:9px 11px;
        border:1px solid #d0d5dd;border-radius:9px;
        background:#fff;color:#101828;font:inherit;font-size:.86rem;
        outline:none;
        transition:border-color .15s,box-shadow .15s;
      }
      .gg-chat-profile-edit input[type="text"]:focus,
      .gg-chat-profile-edit textarea:focus,
      .gg-chat-profile-edit select:focus {
        border-color:#ff7a3d;box-shadow:0 0 0 3px rgba(255,82,14,.13);
      }
      .gg-chat-profile-edit textarea { min-height:66px;resize:vertical; }
      .gg-chat-profile-edit input[type="color"] {
        width:100%;height:42px;padding:5px;
        border:1px solid #d0d5dd;border-radius:9px;background:#fff;cursor:pointer;
      }
      .gg-chat-profile-edit select {
        width:100%;min-height:42px;padding:8px 10px;
        border:1px solid #d0d5dd;border-radius:9px;
        background:#fff;color:#101828;font:inherit;font-size:.84rem;
        outline:none;
      }
      .gg-chat-profile-edit-appearance,
      .gg-chat-profile-photo {
        display:grid;gap:10px;padding:14px;
        border:1px solid #e4e7ec;border-radius:12px;background:#f8fafc;
      }
      .gg-chat-profile-edit-appearance h4 { color:#344054; }
      .gg-chat-profile-edit-appearance > p { margin:-5px 0 2px;color:#667085;font-size:.72rem;line-height:1.45; }
      .gg-chat-profile-photo strong,
      .gg-chat-profile-banner-section strong { color:#344054;font-size:.82rem; }
      .gg-chat-profile-photo input[type="file"],
      .gg-chat-profile-banner-section input[type="file"] {
        max-width:100%;color:#475467;font:inherit;font-size:.76rem;
      }
      .gg-chat-profile-photo input[type="file"]::file-selector-button,
      .gg-chat-profile-banner-section input[type="file"]::file-selector-button {
        margin-right:9px;padding:7px 10px;border:1px solid #d0d5dd;border-radius:7px;
        background:#fff;color:#344054;font:inherit;font-weight:600;cursor:pointer;
      }
      .gg-chat-profile-photo-preview { width:60px;height:60px;border-radius:50%;object-fit:cover;border:2px solid #fff;box-shadow:0 1px 4px rgba(16,24,40,.16); }
      .gg-chat-profile-photo-preview.gg-chat-avatar-fallback { display:grid;place-items:center;font-size:.9rem; }
      .gg-chat-profile-status-notice { margin:0;color:#667085;font-size:.74rem;line-height:1.45; }
      .gg-chat-profile-role-list { display:grid;gap:5px;max-height:130px;overflow:auto; }
      .gg-chat-profile-role-list label { display:flex;align-items:center;gap:7px;color:var(--profile-text,#374151);font-size:.76rem; }
      .gg-chat-profile-message { min-height:1em;color:#667085;font-size:.74rem;line-height:1.4; }
      .gg-chat-profile-card.is-editing { background:#fff;color:#202938; }
      .gg-chat-profile-card.is-editing .gg-chat-profile-section h3,
      .gg-chat-profile-card.is-editing .gg-chat-profile-edit label,
      .gg-chat-profile-card.is-editing .gg-chat-profile-photo strong,
      .gg-chat-profile-card.is-editing .gg-chat-profile-banner-section strong {
        color:#374151;
      }
      .gg-chat-profile-card.is-editing .gg-chat-profile-setting-heading { color:#344054; }
      .gg-chat-profile-card.is-editing .gg-chat-profile-edit .gg-chat-profile-save {
        min-height:42px;padding:9px 16px;border-radius:9px;
        background:#ff520e;color:#fff;font-size:.84rem;font-weight:650;
      }
      .gg-chat-profile-card.is-editing .gg-chat-profile-edit .gg-chat-mod {
        min-height:40px;padding:8px 12px;border:1px solid #d0d5dd;border-radius:9px;
        background:#fff;color:#344054;font-size:.78rem;font-weight:600;
      }
      .gg-chat-profile-card.is-editing .gg-chat-profile-edit .gg-chat-mod:hover {
        border-color:#ffbf9f;background:#fff6ef;color:#e04500;
      }
      .gg-chat-profile-edit-actions {
        position:sticky;bottom:0;z-index:2;display:flex;justify-content:flex-end;gap:8px;
        margin:0 -20px -20px;padding:12px 20px 14px;border-top:1px solid #eaecf0;
        background:rgba(255,255,255,.96);backdrop-filter:blur(8px);
      }
      .gg-chat-profile-edit-actions .gg-chat-profile-message {
        min-width:0;flex:1;margin-right:auto;align-self:center;overflow-wrap:anywhere;
      }
      .gg-chat-profile-trigger { padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:inherit;cursor:pointer; }
      .gg-chat-profile-trigger:hover { text-decoration:underline;text-decoration-color:#9ca3af;text-underline-offset:2px; }

      /* ── Banner-upload sectie ── */
      .gg-chat-profile-banner-section {
        display:grid;gap:10px;padding:14px;
        border:1px solid #e4e7ec;border-radius:12px;background:#f8fafc;
      }
      .gg-chat-profile-banner-preview { width:100%;height:92px;object-fit:cover;border-radius:9px;display:block; }
      .gg-chat-profile-banner-actions { display:grid;gap:8px;align-items:start; }
      .gg-chat-profile-banner-note { margin:-6px 0 0;color:#667085;font-size:.74rem;line-height:1.45; }

      @media(max-width:480px) {
        #gg-chat-profile { padding:8px; }
        .gg-chat-profile-card { max-height:calc(100vh - 16px); }
        .gg-chat-profile-inner { padding-right:16px;padding-left:16px; }
        .gg-chat-profile-banner,.gg-chat-profile-banner-placeholder { height:108px; }
        .gg-chat-profile-identity { gap:12px; }
        .gg-chat-profile-avatar { width:68px;height:68px; }
        .gg-chat-profile-identity-copy { padding-top:30px; }
        .gg-chat-profile-edit-fields { grid-template-columns:1fr; }
        .gg-chat-profile-edit-fields > label:first-child,
        .gg-chat-profile-edit-fields > .gg-chat-profile-status-notice { grid-column:auto; }
        .gg-chat-profile-card.is-editing .gg-chat-profile-section { padding:16px; }
        .gg-chat-profile-edit-actions { margin:0 -16px -16px;padding:10px 16px 12px; }
      }
      .gg-chat-avatar-trigger { flex:none;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer; }
      .gg-chat-avatar-trigger .gg-chat-avatar { display:block; }
      .gg-chat-block-screen { position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px;background:#2b2f36;color:#f4efe9;text-align:center;overflow:auto;font-family:inherit; }
      .gg-chat-block-screen[hidden] { display:none; }
      .gg-chat-block-rossi { width:clamp(120px,20vw,190px);height:auto;filter:drop-shadow(0 6px 0 rgba(0,0,0,.25)); }
      .gg-chat-block-screen h3 { margin:6px 0 0;font-size:clamp(1.8rem,5vw,3rem);font-weight:800;color:#fff; }
      .gg-chat-block-screen p { margin:0;font-size:clamp(.95rem,2vw,1.2rem);line-height:1.5;max-width:560px;color:#d6d0c8; }
      .gg-chat-block-timer { display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:6px 26px;margin:14px 0 6px; }
      .gg-chat-block-unit { display:flex;align-items:baseline;gap:7px; }
      .gg-chat-block-unit strong { font-variant-numeric:tabular-nums;font-size:clamp(2.4rem,9vw,5rem);line-height:1;font-weight:800;color:#ff7a2e; }
      .gg-chat-block-unit span { font-size:clamp(.9rem,2vw,1.2rem);color:#d6d0c8; }
      .gg-chat-block-reason { margin-top:8px !important;padding-left:12px;border-left:3px solid #ff520e;text-align:left;color:#f4efe9 !important; }
      .gg-chat-block-reason[hidden] { display:none; }
      .gg-chat-block-screen .gg-chat-button { margin-top:18px; }
      .gg-chat-auth .gg-chat-auth-provider { background:var(--chat-surface) !important;border-color:var(--chat-line) !important;color:var(--chat-ink) !important; }
      .gg-chat-auth .gg-chat-auth-provider:hover:not(:disabled) { background:var(--chat-subtle) !important;border-color:#cbd3df !important; }
      .gg-chat-auth .gg-chat-auth-provider--github { background:#24292f !important;border-color:#24292f !important;color:#fff !important; }
      .gg-chat-auth .gg-chat-auth-provider--github:hover:not(:disabled) { background:#3b424a !important;border-color:#3b424a !important; }
      .gg-chat-auth .gg-chat-auth-provider--discord { background:#5865f2 !important;border-color:#5865f2 !important;color:#fff !important; }
      .gg-chat-auth .gg-chat-auth-provider--discord:hover:not(:disabled) { background:#4752c4 !important;border-color:#4752c4 !important; }
      .gg-chat-close { padding:0 !important;font-size:0 !important; }
      .gg-chat-close svg { display:block;pointer-events:none; }
      .gg-chat-block-close { position:absolute;top:16px;right:16px;border-color:#4a5160 !important;background:#353a44 !important;color:#f4efe9 !important; }
      .gg-chat-restriction { padding:10px 12px;border:1px solid #e5b8b8;border-radius:6px;background:#fff5f5;color:#8a2730;font-size:.8rem;line-height:1.45;white-space:pre-wrap; }
      #${CHAT_MODAL_ID} * { box-sizing:border-box; }
      .gg-chat-card {
        width:min(980px,100%);height:min(840px,calc(100vh - 24px));max-height:94vh;
        min-height:min(500px,calc(100vh - 32px));display:flex;flex-direction:column;overflow:hidden;
        border:1px solid var(--chat-line);border-radius:14px;background:var(--chat-surface);
        color:var(--chat-ink);box-shadow:0 18px 55px rgba(16,24,40,.24);
      }
      #${CHAT_MODAL_ID}.fullscreen .gg-chat-card { width:100%;height:100%;max-height:none;min-height:0;border:0;border-radius:0; }
      .gg-chat-head { display:flex;align-items:center;gap:9px;flex:none;padding:13px 17px;border-bottom:1px solid var(--chat-line); }
      .gg-chat-presence { position:relative;display:inline-flex;flex:none;align-items:center;gap:6px;margin-right:auto;padding:4px 7px;border:1px solid var(--chat-line);border-radius:5px;background:var(--chat-subtle);color:var(--chat-muted);font:inherit;font-size:.69rem;font-weight:600;text-align:left;line-height:normal;white-space:nowrap;cursor:help; }
      .gg-chat-presence-icon { display:block;width:14px;height:14px;flex:none; }
      .gg-chat-presence-tooltip { position:absolute;top:calc(100% + 7px);left:0;z-index:10;display:none;width:max-content;min-width:190px;max-width:min(320px,calc(100vw - 40px));max-height:240px;overflow:auto;padding:10px 12px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-surface);color:var(--chat-ink);box-shadow:0 8px 24px rgba(16,24,40,.18);white-space:normal; }
      .gg-chat-presence:hover .gg-chat-presence-tooltip,.gg-chat-presence:focus .gg-chat-presence-tooltip { display:block; }
      .gg-chat-presence-tooltip strong { display:block;margin-bottom:6px;font-size:.75rem; }
      .gg-chat-presence-tooltip-status { display:block;color:var(--chat-muted);font-size:.75rem; }
      .gg-chat-presence-tooltip-list { display:grid;gap:4px;font-size:.78rem; }
      .gg-chat-title { flex:1;font-size:.96rem;font-weight:600;color:var(--chat-ink); }
      #${CHAT_MODAL_ID}[data-view="chat"] .gg-chat-title { display:none; }
      #${CHAT_MODAL_ID}[data-view="chat"] .gg-chat-head { justify-content:flex-end; }
      .gg-chat-theme { display:grid;width:31px;height:31px;place-items:center;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-muted);cursor:pointer; }
      .gg-chat-theme:hover { border-color:#cbd3df;background:var(--chat-subtle);color:var(--chat-ink); }
      .gg-chat-theme svg { width:16px;height:16px; }
      .gg-chat-theme-setting { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 11px;border:1px solid var(--chat-line);border-radius:8px;background:var(--chat-subtle); }
      .gg-chat-theme-setting-copy { display:grid;gap:3px; }
      .gg-chat-theme-setting-copy strong { color:var(--chat-ink);font-size:.76rem;font-weight:600; }
      .gg-chat-theme-setting-status { color:var(--chat-muted);font-size:.7rem; }
      .gg-chat-room-setting { display:grid;gap:6px; }
      .gg-chat-room-setting > strong { color:var(--chat-ink);font-size:.76rem;font-weight:600; }
      .gg-chat-theme-setting .gg-chat-theme { position:relative;width:44px;height:26px;margin:0;padding:0;border-radius:999px;background:#d6dbe4;transition:background .15s,border-color .15s; }
      .gg-chat-theme-setting .gg-chat-theme:hover { border-color:#b6c0cf;background:#c9d1de; }
      .gg-chat-theme-setting .gg-chat-theme svg { display:none; }
      .gg-chat-theme-setting .gg-chat-theme::after { position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);content:"";transition:transform .15s; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-theme-setting .gg-chat-theme { border-color:var(--chat-accent);background:var(--chat-accent); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-theme-setting .gg-chat-theme::after { transform:translateX(18px); }
      .gg-chat-topbar-menu { position:relative;width:140px;flex:0 0 140px; }
      .gg-chat-topbar-menu-toggle { display:inline-flex;width:100%;min-width:0;align-items:center;gap:7px;min-height:40px;padding:0 12px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-muted);font:inherit;font-size:.72rem;white-space:nowrap;list-style:none;user-select:none;cursor:pointer; }
      .gg-chat-topbar-menu-toggle:hover,.gg-chat-topbar-menu[open] > .gg-chat-topbar-menu-toggle { border-color:#cbd3df;background:var(--chat-subtle);color:var(--chat-ink); }
      .gg-chat-topbar-menu-toggle::-webkit-details-marker { display:none; }
      .gg-chat-topbar-menu-toggle::after { display:block;width:5px;height:5px;flex:none;margin-left:auto;border-right:1px solid currentColor;border-bottom:1px solid currentColor;content:"";transform:rotate(45deg) translateY(-2px); }
      .gg-chat-topbar-menu-icon { display:block;width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round; }
      .gg-chat-topbar-menu-panel { position:absolute;top:calc(100% + 8px);right:0;z-index:20;display:grid;gap:5px;width:max-content;min-width:190px;max-width:calc(100vw - 32px);max-height:min(65vh,480px);overflow:auto;padding:8px;border:1px solid var(--chat-line);border-radius:9px;background:var(--chat-surface);box-shadow:0 10px 28px rgba(16,24,40,.18); }
      .gg-chat-topbar-menu:not([open]) > .gg-chat-topbar-menu-panel { display:none; }
      .gg-chat-topbar-menu-panel .gg-chat-mod { width:100%;min-height:36px;text-align:left; }
      .gg-chat-room-topbar { display:flex;width:100%;min-width:0;height:40px;align-items:center;gap:7px;padding:0 10px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-muted); }
      .gg-chat-room-topbar:focus-within { border-color:var(--chat-accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--chat-accent) 15%,transparent); }
      .gg-chat-room-topbar svg { display:block;width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round; }
      .gg-chat-room-topbar select { width:1px;min-width:0;max-width:100%;flex:1 1 0;height:36px;padding:0 4px;border:0;background:transparent;color:var(--chat-ink);font:inherit;font-size:.72rem;outline:0; }
      .gg-chat-room-topbar select:focus { outline:0; }
      .gg-chat-settings-panel .gg-chat-mod { width:100%;min-height:36px;text-align:left; }
      .gg-chat-settings-toggle { display:grid;width:34px;height:34px;place-items:center;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-surface);color:var(--chat-muted);cursor:pointer;transition:background .15s,border-color .15s,color .15s; }
      .gg-chat-settings-toggle:hover,.gg-chat-settings-toggle[aria-expanded="true"] { border-color:#cbd3df;background:var(--chat-subtle);color:var(--chat-ink); }
      .gg-chat-settings-toggle svg { display:block;width:19px;height:19px; }
      .gg-chat-settings-panel { position:absolute;top:calc(100% + 6px);right:17px;z-index:3;display:grid;width:min(290px,calc(100vw - 48px));max-height:75vh;overflow:auto;gap:12px;padding:14px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-surface);color:var(--chat-ink);box-shadow:0 8px 24px rgba(16,24,40,.18); }
      .gg-chat-settings-panel[hidden] { display:none !important; }
      .gg-chat-head { position:relative; }
      .gg-chat-settings-panel > strong { font-size:.84rem;font-weight:600; }
      .gg-chat-preference { display:grid;gap:5px;color:var(--chat-muted);font-size:.72rem; }
      .gg-chat-preference input[type="text"] { width:100%;height:34px;padding:0 9px;border:1px solid #d7dde6;border-radius:5px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.8rem; }
      .gg-chat-preference input[type="file"] { max-width:100%;font-size:.7rem; }
      .gg-chat-preference input[type="text"]:disabled { opacity:.7;cursor:not-allowed; }
      .gg-chat-preference input[type="color"] { width:100%;height:34px;padding:3px;border:1px solid var(--chat-line);border-radius:5px;background:var(--chat-surface);cursor:pointer; }
      .gg-chat-preference-check { display:flex;align-items:center;gap:8px;color:var(--chat-ink);font-size:.76rem;cursor:pointer; }
      .gg-chat-preference-check input { accent-color:var(--chat-accent); }
      .gg-chat-fullscreen { display:grid;width:31px;height:31px;place-items:center;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-muted);cursor:pointer; }
      .gg-chat-fullscreen:hover { border-color:#cbd3df;background:var(--chat-subtle);color:var(--chat-ink); }
      .gg-chat-fullscreen svg { width:16px;height:16px; }
      .gg-chat-close { display:grid;width:31px;height:31px;place-items:center;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-muted);font-size:20px;line-height:1;cursor:pointer; }
      .gg-chat-close:hover { background:var(--chat-subtle);border-color:#cbd3df;color:var(--chat-ink); }
      .gg-chat-body { display:flex;flex:1;min-height:0;flex-direction:column;gap:7px;overflow:auto;padding:10px 12px; }
      .gg-chat-auth { display:grid;flex:1;align-content:center;justify-items:center;gap:14px; }
      .gg-chat-auth-card { display:grid;grid-template-columns:1fr 1fr;width:min(780px,100%);overflow:hidden;border:1px solid var(--chat-line);border-radius:16px;background:var(--chat-surface);box-shadow:0 10px 32px rgba(16,24,40,.12); }
      .gg-chat-auth-side { display:flex;flex-direction:column;justify-content:center;gap:6px;padding:clamp(22px,5vw,44px);background:#2b2f36;color:#f4efe9; }
      .gg-chat-auth-rossi { width:clamp(90px,14vw,130px);height:auto;margin-bottom:14px;filter:drop-shadow(0 5px 0 rgba(0,0,0,.25)); }
      .gg-chat-auth-side strong { font-size:1.5rem;font-weight:800;letter-spacing:-.02em; }
      .gg-chat-auth-side span { color:#c9c3ba;font-size:.88rem; }
      .gg-chat-auth-main { display:grid;align-content:center;gap:16px;padding:clamp(22px,5vw,44px);text-align:left; }
      @media (max-width:620px) { .gg-chat-auth-card { grid-template-columns:1fr; } .gg-chat-auth-side { flex-direction:row;align-items:center;flex-wrap:wrap;gap:4px 14px; } .gg-chat-auth-rossi { width:64px;margin:0; } .gg-chat-auth-side span { flex-basis:100%; } }
      .gg-chat-auth-intro { display:grid;gap:7px; }
      .gg-chat-auth-intro h2 { margin:0;color:var(--chat-ink);font-size:1.35rem;font-weight:700;letter-spacing:-.025em; }
      .gg-chat-auth-intro p { margin:0;color:var(--chat-muted);font-size:.84rem;line-height:1.5; }
      .gg-chat-auth-provider-list { display:grid;gap:9px; }
      .gg-chat-auth-provider { display:flex;min-height:46px;align-items:center;justify-content:center;gap:10px;border-color:var(--chat-line);background:var(--chat-surface);color:var(--chat-ink);font-size:.84rem;font-weight:600; }
      .gg-chat-auth-provider:hover:not(:disabled) { border-color:#cbd3df;background:var(--chat-subtle); }
      .gg-chat-auth-provider svg { width:19px;height:19px;flex:none; }
      .gg-chat-auth-provider--github { border-color:#24292f;background:#24292f;color:#fff; }
      .gg-chat-auth-provider--github:hover:not(:disabled) { border-color:#3b424a;background:#3b424a; }
      .gg-chat-auth-provider--discord { border-color:#5865f2;background:#5865f2;color:#fff; }
      .gg-chat-auth-provider--discord:hover:not(:disabled) { border-color:#4752c4;background:#4752c4; }
      .gg-chat-auth-note { margin:0;color:var(--chat-muted);font-size:.7rem;line-height:1.45; }
      .gg-chat-auth label,.gg-chat-nickname-label { display:block;margin-bottom:4px;color:var(--chat-muted);font-size:.72rem; }
      .gg-chat-input { width:100%;height:35px;padding:0 10px;border:1px solid #d7dde6;border-radius:5px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.81rem;outline:none; }
      .gg-chat-input::placeholder { color:#98a2b1; }
      .gg-chat-input:focus { border-color:var(--chat-accent); }
      .gg-chat-buttons { display:flex;grid-column:1/-1;gap:8px; }
      .gg-chat-button { min-height:34px;padding:0 12px;border:1px solid var(--chat-accent);border-radius:5px;background:var(--chat-accent);color:#fff;font:inherit;font-size:.76rem;font-weight:550;cursor:pointer; }
      .gg-chat-button:hover:not(:disabled) { border-color:var(--chat-accent-hover);background:var(--chat-accent-hover); }
      .gg-chat-button:focus-visible,.gg-chat-close:focus-visible,.gg-chat-theme:focus-visible,.gg-chat-fullscreen:focus-visible,.gg-chat-settings-toggle:focus-visible,.gg-chat-mod:focus-visible { outline:3px solid rgba(255,82,14,.25);outline-offset:2px; }
      .gg-chat-button:disabled { cursor:wait;opacity:.58; }
      .gg-chat-message-status { min-height:1em;color:var(--chat-muted);font-size:.76rem; }
      .gg-chat-command-help { display:grid;gap:12px;max-height:min(42vh,360px);overflow:auto;padding:12px;border:1px solid var(--chat-line);border-radius:9px;background:var(--chat-surface); }
      .gg-chat-command-help[hidden] { display:none; }
      .gg-chat-command-help-head { display:flex;align-items:center;justify-content:space-between;gap:10px; }
      .gg-chat-command-help-head strong { font-size:.86rem; }
      .gg-chat-command-help-head button { flex:none;border:0;background:transparent;color:var(--chat-muted);font:inherit;font-size:1.2rem;cursor:pointer; }
      .gg-chat-command-help-group { display:grid;gap:6px; }
      .gg-chat-command-help-group h3 { margin:0;color:var(--chat-muted);font-size:.7rem;font-weight:650;text-transform:uppercase;letter-spacing:.04em; }
      .gg-chat-command-help-list { display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:6px; }
      .gg-chat-command-help-item { display:grid;gap:3px;min-width:0;padding:8px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-subtle);text-align:left;cursor:pointer; }
      .gg-chat-command-help-item:hover,.gg-chat-command-help-item:focus-visible { border-color:var(--chat-accent);outline:0; }
      .gg-chat-command-help-item code { color:var(--chat-accent);font:600 .72rem ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere; }
      .gg-chat-command-help-item span { color:var(--chat-muted);font-size:.68rem; }
      .gg-chat-command-help-note { margin:0;color:var(--chat-muted);font-size:.68rem; }
      #gg-chat-auth-status:not(:empty) { padding:0; }
      #gg-chat-auth-status.error { color:#a52d38; }
      #gg-chat-gate:not([hidden]) { color:#666;font-size:.76rem; }
      .gg-chat-userbar { display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-subtle);color:var(--chat-muted);font-size:.75rem; }
      #gg-chat-area,#gg-chat-main { display:flex;flex:1;min-height:0;flex-direction:column; }
      #gg-chat-main { gap:12px; }
      #${COUNTING_MODAL_ID} {
        --chat-ink:#202938;--chat-muted:#697586;--chat-line:#e9e2d7;--chat-surface:#fbf8f4;
        --chat-subtle:#f4efe8;--chat-accent:#ff520e;--chat-accent-hover:#e04500;
        position:fixed;inset:0;z-index:100003;display:none;align-items:center;justify-content:center;
        padding:16px;background:rgba(24,32,45,.58);
        font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:var(--chat-ink);
      }
      #${COUNTING_MODAL_ID}.open { display:flex; }
      #${COUNTING_MODAL_ID}[data-theme="dark"] {
        --chat-ink:#edf1f7;--chat-muted:#a3adbc;--chat-line:#36404e;--chat-surface:#202833;
        --chat-subtle:#171e27;--chat-accent:#ff7a3d;--chat-accent-hover:#ff9461;
      }
      #${COUNTING_MODAL_ID} .gg-chat-card { width:min(760px,100%);height:min(720px,calc(100vh - 32px)); }
      #${COUNTING_MODAL_ID} .gg-chat-body { min-height:0; }
      #${COUNTING_MODAL_ID} .gg-counting-score { display:grid;justify-items:center;gap:2px;padding:8px 12px;border:1px solid var(--chat-line);border-radius:9px;background:var(--chat-subtle); }
      #${COUNTING_MODAL_ID} .gg-counting-score-label { color:var(--chat-muted);font-size:.65rem;font-weight:600; }
      #${COUNTING_MODAL_ID} .gg-counting-score-value { color:var(--chat-ink);font-size:1.35rem;font-weight:750;font-variant-numeric:tabular-nums;line-height:1; }
      #${COUNTING_MODAL_ID} .gg-counting-status { min-height:1em;color:var(--chat-muted);font-size:.72rem; }
      #${COUNTING_MODAL_ID} .gg-counting-status.error { color:#a52d38; }
      #${COUNTING_MODAL_ID} .gg-counting-input-row { display:flex;align-items:center;gap:8px; }
      #${COUNTING_MODAL_ID} .gg-counting-input-row .gg-chat-input { min-width:0;flex:1; }
      #${COUNTING_MODAL_ID} .gg-counting-reactions { display:flex;gap:4px;margin-top:7px; }
      #${COUNTING_MODAL_ID} .gg-counting-reaction { display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border:1px solid var(--chat-line);border-radius:12px;background:var(--chat-subtle);font-size:.75rem; }
      #${COUNTING_MODAL_ID}[data-theme="dark"] .gg-chat-card { border-color:#37414f;background:var(--chat-surface);box-shadow:0 24px 70px rgba(0,0,0,.48); }
      #${COUNTING_MODAL_ID}[data-theme="dark"] .gg-chat-head { border-color:var(--chat-line); }
      #${COUNTING_MODAL_ID}[data-theme="dark"] .gg-chat-messages { border-color:var(--chat-line);background:var(--chat-subtle); }
      #${COUNTING_MODAL_ID}[data-theme="dark"] .gg-chat-msg { border-color:#394453;background:#222b36;box-shadow:none; }
      #${COUNTING_MODAL_ID}[data-theme="dark"] .gg-chat-content { color:#d2d9e3; }
      #${COUNTING_MODAL_ID} .gg-chat-message-controls { flex:0 0 auto;flex-direction:row;gap:2px; }
      #${COUNTING_MODAL_ID} .gg-chat-icon-action { width:29px;height:29px;border-radius:6px; }
      #${COUNTING_MODAL_ID} .gg-chat-report-action:hover,
      #${COUNTING_MODAL_ID} .gg-chat-report-action:focus-visible { border-color:#e6c4c4;background:#fbf1f1;color:#a52d38; }
      #${COUNTING_MODAL_ID} .gg-chat-report-action:disabled { cursor:default;opacity:.58; }
      #${COUNTING_MODAL_ID} .gg-chat-report-status { display:block;margin-top:5px;color:var(--chat-muted);font-size:.7rem; }
      #${COUNTING_MODAL_ID} .gg-chat-report-status.error { color:#a52d38; }
      #${COUNTING_MODAL_ID}[data-theme="dark"] .gg-chat-report-status.error { color:#ff9b9b; }
      #${COUNTING_MODAL_ID}[data-theme="dark"] .gg-chat-report-action:hover,
      #${COUNTING_MODAL_ID}[data-theme="dark"] .gg-chat-report-action:focus-visible { border-color:#633a40;background:#302428;color:#ff999f; }
      #${GUESS_NUMBER_MODAL_ID} {
        --chat-ink:#202938;--chat-muted:#697586;--chat-line:#e9e2d7;--chat-surface:#fbf8f4;
        --chat-subtle:#f4efe8;--chat-accent:#ff520e;--chat-accent-hover:#e04500;
        position:fixed;inset:0;z-index:100003;display:none;align-items:center;justify-content:center;
        padding:16px;background:rgba(24,32,45,.58);
        font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:var(--chat-ink);
      }
      #${GUESS_NUMBER_MODAL_ID}.open { display:flex; }
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] {
        --chat-ink:#edf1f7;--chat-muted:#a3adbc;--chat-line:#36404e;--chat-surface:#202833;
        --chat-subtle:#171e27;--chat-accent:#ff7a3d;--chat-accent-hover:#ff9461;
      }
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-card { width:min(760px,100%);height:min(720px,calc(100vh - 32px)); }
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-body { min-height:0; }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-score { display:grid;justify-items:center;gap:2px;padding:8px 12px;border:1px solid var(--chat-line);border-radius:9px;background:var(--chat-subtle); }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-score-label { color:var(--chat-muted);font-size:.65rem;font-weight:600; }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-score-value { color:var(--chat-ink);font-size:1.35rem;font-weight:750;font-variant-numeric:tabular-nums;line-height:1; }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-status { min-height:1em;color:var(--chat-muted);font-size:.72rem; }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-status.error { color:#a52d38; }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-input-row { display:flex;align-items:center;gap:8px; }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-input-row .gg-chat-input { min-width:0;flex:1; }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-reactions { display:flex;gap:4px;margin-top:7px; }
      #${GUESS_NUMBER_MODAL_ID} .gg-counting-reaction { display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border:1px solid var(--chat-line);border-radius:12px;background:var(--chat-subtle);font-size:.75rem; }
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] .gg-chat-card { border-color:#37414f;background:var(--chat-surface);box-shadow:0 24px 70px rgba(0,0,0,.48); }
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] .gg-chat-head { border-color:var(--chat-line); }
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] .gg-chat-messages { border-color:var(--chat-line);background:var(--chat-subtle); }
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] .gg-chat-msg { border-color:#394453;background:#222b36;box-shadow:none; }
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] .gg-chat-content { color:#d2d9e3; }
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-message-controls { flex:0 0 auto;flex-direction:row;gap:2px; }
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-icon-action { width:29px;height:29px;border-radius:6px; }
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-report-action:hover,
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-report-action:focus-visible { border-color:#e6c4c4;background:#fbf1f1;color:#a52d38; }
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-report-action:disabled { cursor:default;opacity:.58; }
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-report-status { display:block;margin-top:5px;color:var(--chat-muted);font-size:.7rem; }
      #${GUESS_NUMBER_MODAL_ID} .gg-chat-report-status.error { color:#a52d38; }
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] .gg-chat-report-status.error { color:#ff9b9b; }
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] .gg-chat-report-action:hover,
      #${GUESS_NUMBER_MODAL_ID}[data-theme="dark"] .gg-chat-report-action:focus-visible { border-color:#633a40;background:#302428;color:#ff999f; }
      #${WORD_SNAKE_MODAL_ID} {
        --chat-ink:#202938;--chat-muted:#697586;--chat-line:#e9e2d7;--chat-surface:#fbf8f4;
        --chat-subtle:#f4efe8;--chat-accent:#ff520e;--chat-accent-hover:#e04500;
        position:fixed;inset:0;z-index:100004;display:none;align-items:center;justify-content:center;
        padding:16px;background:rgba(24,32,45,.58);
        font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:var(--chat-ink);
      }
      #${WORD_SNAKE_MODAL_ID}.open { display:flex; }
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] {
        --chat-ink:#edf1f7;--chat-muted:#a3adbc;--chat-line:#36404e;--chat-surface:#202833;
        --chat-subtle:#171e27;--chat-accent:#ff7a3d;--chat-accent-hover:#ff9461;
      }
      #${WORD_SNAKE_MODAL_ID} .gg-chat-card { width:min(760px,100%);height:min(720px,calc(100vh - 32px)); }
      #${WORD_SNAKE_MODAL_ID} .gg-chat-body { min-height:0; }
      #${WORD_SNAKE_MODAL_ID} .gg-counting-score { display:grid;justify-items:center;gap:2px;padding:8px 12px;border:1px solid var(--chat-line);border-radius:9px;background:var(--chat-subtle); }
      #${WORD_SNAKE_MODAL_ID} .gg-counting-score-label { color:var(--chat-muted);font-size:.65rem;font-weight:600; }
      #${WORD_SNAKE_MODAL_ID} .gg-counting-score-value { color:var(--chat-ink);font-size:1.15rem;font-weight:750;line-height:1; }
      #${WORD_SNAKE_MODAL_ID} .gg-counting-status { min-height:1em;color:var(--chat-muted);font-size:.72rem; }
      #${WORD_SNAKE_MODAL_ID} .gg-counting-status.error { color:#a52d38; }
      #${WORD_SNAKE_MODAL_ID} .gg-counting-input-row { display:flex;align-items:center;gap:8px; }
      #${WORD_SNAKE_MODAL_ID} .gg-counting-input-row .gg-chat-input { min-width:0;flex:1; }
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] .gg-chat-card { border-color:#37414f;background:var(--chat-surface);box-shadow:0 24px 70px rgba(0,0,0,.48); }
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] .gg-chat-head { border-color:var(--chat-line); }
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] .gg-chat-messages { border-color:var(--chat-line);background:var(--chat-subtle); }
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] .gg-chat-msg { border-color:#394453;background:#222b36;box-shadow:none; }
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] .gg-chat-content { color:#d2d9e3; }
      #${WORD_SNAKE_MODAL_ID} .gg-chat-message-controls { flex:0 0 auto;flex-direction:row;gap:2px; }
      #${WORD_SNAKE_MODAL_ID} .gg-chat-icon-action { width:29px;height:29px;border-radius:6px; }
      #${WORD_SNAKE_MODAL_ID} .gg-chat-report-action:hover,
      #${WORD_SNAKE_MODAL_ID} .gg-chat-report-action:focus-visible { border-color:#e6c4c4;background:#fbf1f1;color:#a52d38; }
      #${WORD_SNAKE_MODAL_ID} .gg-chat-report-action:disabled { cursor:default;opacity:.58; }
      #${WORD_SNAKE_MODAL_ID} .gg-chat-report-status { display:block;margin-top:5px;color:var(--chat-muted);font-size:.7rem; }
      #${WORD_SNAKE_MODAL_ID} .gg-chat-report-status.error { color:#a52d38; }
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] .gg-chat-report-status.error { color:#ff9b9b; }
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] .gg-chat-report-action:hover,
      #${WORD_SNAKE_MODAL_ID}[data-theme="dark"] .gg-chat-report-action:focus-visible { border-color:#633a40;background:#302428;color:#ff999f; }
      @media(max-width:500px) {
        #${COUNTING_MODAL_ID} { padding:8px; }
        #${COUNTING_MODAL_ID} .gg-chat-card { width:100%;height:calc(100vh - 16px);border-radius:7px; }
        #${GUESS_NUMBER_MODAL_ID} { padding:8px; }
        #${GUESS_NUMBER_MODAL_ID} .gg-chat-card { width:100%;height:calc(100vh - 16px);border-radius:7px; }
        #${WORD_SNAKE_MODAL_ID} { padding:8px; }
        #${WORD_SNAKE_MODAL_ID} .gg-chat-card { width:100%;height:calc(100vh - 16px);border-radius:7px; }
      }
      .gg-chat-settings { display:flex;align-items:end;flex-wrap:wrap;gap:8px;padding:10px 12px;border:1px solid var(--chat-line);border-radius:10px;background:var(--chat-subtle); }
      .gg-chat-room { width:190px; }
      .gg-chat-settings .gg-chat-mod { min-height:34px;padding:0 10px;border-radius:7px;font-size:.72rem; }
      .gg-chat-settings .gg-chat-room .gg-chat-nickname-label { margin-bottom:5px;font-weight:600; }
      .gg-chat-settings .gg-chat-input { height:34px;border-radius:7px; }
      .gg-chat-message-toolbar { display:flex;align-items:center;gap:9px;min-width:0;padding:2px 1px; }
      .gg-chat-message-search { flex:1;min-width:0;height:36px;padding:0 11px;border:1px solid var(--chat-line);border-radius:8px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.78rem;outline:none; }
      .gg-chat-message-search:focus { border-color:var(--chat-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--chat-accent) 16%,transparent); }
      .gg-chat-message-count { flex:none;color:var(--chat-muted);font-size:.72rem;white-space:nowrap; }
      .gg-chat-jump-latest { flex:none;min-height:32px;padding:0 10px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-surface);color:var(--chat-accent);font:inherit;font-size:.73rem;font-weight:600;cursor:pointer; }
      .gg-chat-jump-latest:hover { border-color:var(--chat-accent);background:var(--chat-subtle); }
      .gg-chat-jump-latest[hidden] { display:none !important; }
      .gg-chat-messages { flex:1;min-height:220px;overflow:auto;padding:10px 12px;border:1px solid var(--chat-line);border-radius:10px;background:var(--chat-subtle);scrollbar-color:#c4ccd8 transparent;scrollbar-width:thin; }
      .gg-chat-msg-row { display:flex;align-items:center;gap:7px;margin:0 0 8px; }
      .gg-chat-msg-row:last-child { margin-bottom:0; }
      .gg-chat-msg { display:flex;min-width:0;flex:1;align-items:flex-start;gap:10px;padding:11px 13px;border:1px solid var(--chat-line);border-radius:10px;background:var(--chat-surface);overflow-wrap:anywhere; }
      #${CHAT_MODAL_ID} .gg-chat-messages { padding:8px 14px;border:1px solid var(--chat-line);border-radius:10px;background:var(--chat-surface); }
      #${CHAT_MODAL_ID} .gg-chat-msg-row { align-items:flex-start;gap:8px;margin:0;padding:10px 4px;border-bottom:1px solid var(--chat-line); }
      #${CHAT_MODAL_ID} .gg-chat-msg-row:last-child { border-bottom:0; }
      #${CHAT_MODAL_ID} .gg-chat-msg-row:hover { border-radius:6px;background:var(--chat-subtle); }
      #${CHAT_MODAL_ID} .gg-chat-msg { gap:10px;padding:3px 0;border:0;border-radius:0;background:transparent; }
      #${CHAT_MODAL_ID} .gg-chat-msg-row:hover .gg-chat-msg { border-color:transparent; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-msg { border-color:transparent;background:transparent; }
      #${CHAT_MODAL_ID} .gg-chat-msg-pinned { border-inline-start:3px solid var(--chat-accent);padding-inline-start:8px; }
      #${CHAT_MODAL_ID} .gg-chat-avatar { width:34px;height:34px; }
      #${CHAT_MODAL_ID} .gg-chat-msg-head { flex-wrap:wrap;gap:5px 8px;margin-bottom:5px; }
      #${CHAT_MODAL_ID} .gg-chat-msg-name { font-size:.8rem;font-weight:650; }
      #${CHAT_MODAL_ID} .gg-chat-time { font-size:.68rem;font-variant-numeric:tabular-nums; }
      #${CHAT_MODAL_ID} .gg-chat-content { font-size:.85rem;line-height:1.6; }
      #${CHAT_MODAL_ID} .gg-chat-message-controls { flex:0 0 auto;flex-direction:row;gap:2px;padding-top:1px; }
      #${CHAT_MODAL_ID} .gg-chat-icon-action { width:29px;height:29px;border-radius:6px; }
      #${CHAT_MODAL_ID} .gg-chat-message-actions { align-items:center;gap:1px;margin-left:0;padding:2px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-subtle); }
      #${CHAT_MODAL_ID} .gg-chat-message-actions .gg-chat-mod-icon { width:27px;min-height:27px;border:0;border-radius:5px;background:transparent;color:var(--chat-muted); }
      #${CHAT_MODAL_ID} .gg-chat-message-actions .gg-chat-mod-icon svg { width:15px;height:15px; }
      #${CHAT_MODAL_ID} .gg-chat-message-actions .gg-chat-mod-icon-ban svg { width:14px;height:14px; }
      #${CHAT_MODAL_ID} .gg-chat-message-actions .gg-chat-mod-icon:hover,
      #${CHAT_MODAL_ID} .gg-chat-message-actions .gg-chat-mod-icon:focus-visible { border-color:transparent;background:var(--chat-surface);color:var(--chat-ink); }
      #${CHAT_MODAL_ID} .gg-chat-message-actions .gg-chat-mod-icon-ban:hover,
      #${CHAT_MODAL_ID} .gg-chat-message-actions .gg-chat-mod-icon-delete:hover { background:#fbf1f1;color:#a52d38; }
      #${CHAT_MODAL_ID} .gg-chat-message-controls > .gg-chat-message-actions + .gg-chat-icon-action { margin-left:3px; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions { border-color:var(--chat-line);background:var(--chat-subtle); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions .gg-chat-mod-icon { color:var(--chat-muted); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions .gg-chat-mod-icon:hover,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions .gg-chat-mod-icon:focus-visible { background:#303a47;color:var(--chat-ink); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions .gg-chat-mod-icon-ban:hover,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions .gg-chat-mod-icon-delete:hover { background:#302428;color:#ff999f; }
      #${CHAT_MODAL_ID} .gg-chat-report-action:hover,
      #${CHAT_MODAL_ID} .gg-chat-report-action:focus-visible { border-color:#e6c4c4;background:#fbf1f1;color:#a52d38; }
      #${CHAT_MODAL_ID} .gg-chat-report-action:disabled { cursor:default;opacity:.58; }
      #${CHAT_MODAL_ID} .gg-chat-report-status { display:block;margin-top:5px;color:var(--chat-muted);font-size:.7rem; }
      #${CHAT_MODAL_ID} .gg-chat-report-status.error { color:#a52d38; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-report-status.error { color:#ff9b9b; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-report-action:hover,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-report-action:focus-visible { border-color:#633a40;background:#302428;color:#ff999f; }
      .gg-chat-msg-pinned { border-inline-start:3px solid var(--chat-accent); }
      .gg-chat-pinned { display:grid;gap:6px;padding:8px 10px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-subtle); }
      .gg-chat-pinned[hidden] { display:none !important; }
      .gg-chat-blocked-msg .gg-chat-msg { border-left:3px solid #c0392b;background:rgba(192,57,43,.07); }
      .gg-chat-blocked-tag { margin-left:6px;padding:1px 6px;border-radius:4px;background:#c0392b;color:#fff;font-size:.62rem;font-weight:650; }
      .gg-chat-blocked-line { display:flex;align-items:baseline;gap:10px;flex-wrap:wrap; }
      .gg-chat-blocked-line .gg-chat-content { opacity:.8; }
      .gg-chat-allow-blocked { border:0;background:transparent;color:var(--chat-accent,#1a73e8);font:inherit;font-size:.74rem;font-weight:650;cursor:pointer; }
      .gg-chat-allow-blocked:hover { text-decoration:underline; }
      .gg-chat-allow-blocked:disabled { opacity:.6;cursor:default; }
      .gg-chat-pinned-item { display:flex;align-items:center;gap:8px;min-width:0;font-size:.72rem;color:var(--chat-muted); }
      .gg-chat-pinned-content { min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--chat-ink); }
      .gg-chat-pinned-remove { flex:none;padding:3px 7px;border:1px solid var(--chat-line);border-radius:4px;background:var(--chat-surface);color:var(--chat-muted);font:inherit;font-size:.67rem;cursor:pointer; }
      .gg-chat-pinned-remove:hover { color:var(--chat-ink); }
      .gg-chat-msg-row:hover .gg-chat-msg { border-color:#cbd3df; }
      .gg-chat-msg-body { min-width:0;flex:1; }
      .gg-chat-reply-quote { margin:0 0 5px;padding:5px 8px;border-left:3px solid var(--chat-accent);border-radius:3px;background:var(--chat-subtle);color:var(--chat-muted);font-size:.7rem; }
      .gg-chat-reply-quote strong { display:block;margin-bottom:2px;color:var(--chat-ink); }
      .gg-chat-reaction-list { display:flex;flex-wrap:wrap;gap:4px;margin-top:7px; }
      .gg-chat-reaction { display:inline-flex;min-width:38px;min-height:28px;align-items:center;justify-content:center;gap:5px;padding:2px 7px;border:1px solid #d7dde7;border-radius:4px;background:#f7f8fa;color:var(--chat-ink);font:inherit;font-size:.76rem;cursor:pointer; }
      .gg-chat-reaction-emoji { font-size:.95rem;line-height:1; }
      .gg-chat-reaction-count { min-width:1ch;color:#525e6d;font-size:.72rem;font-weight:600;line-height:1; }
      .gg-chat-reaction:hover { border-color:#aeb9c9;background:#eef1f5; }
      .gg-chat-reaction[aria-pressed="true"] { border-color:#6a89c6;background:#e9effa;color:#244b8c; }
      .gg-chat-reaction[aria-pressed="true"] .gg-chat-reaction-count { color:#244b8c; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-reaction { border-color:#465263;background:#252e39;color:#e7ebf1; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-reaction-count { color:#c0c9d5; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-reaction:hover { border-color:#75849a;background:#303a47; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-reaction[aria-pressed="true"] { border-color:#829ee8;background:#303e55;color:#c2d0ff; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-reaction[aria-pressed="true"] .gg-chat-reaction-count { color:#c2d0ff; }
      .gg-chat-message-controls { position:relative;display:flex;flex:0 0 30px;flex-direction:column;gap:3px; }
      .gg-chat-icon-action { display:grid;width:28px;height:28px;place-items:center;padding:0;border:1px solid transparent;border-radius:4px;background:transparent;color:var(--chat-muted);font-family:inherit;font-size:16px;font-weight:500;line-height:1;cursor:pointer; }
      .gg-chat-icon-action svg { width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round; }
      .gg-chat-icon-action:hover,.gg-chat-icon-action:focus-visible { border-color:var(--chat-line);background:var(--chat-subtle);color:var(--chat-ink);outline:0; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-icon-action { color:#aab3c0; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-icon-action:hover { border-color:#465263;background:#252e39;color:#e7ebf1; }
      .gg-chat-reaction-picker { position:absolute;z-index:4;right:0;bottom:calc(100% + 5px);display:block;width:min(310px,calc(100vw - 48px));max-height:min(320px,50vh);overflow:auto;padding:6px;border:1px solid var(--chat-line);border-radius:5px;background:var(--chat-surface); }
      .gg-chat-reaction-picker[hidden] { display:none; }
      .gg-chat-reply-pending { display:flex;grid-column:1/-1;align-items:center;gap:8px;min-width:0;padding:5px 8px;border-left:3px solid var(--chat-accent);border-radius:4px;background:var(--chat-subtle);font-size:.72rem; }
      .gg-chat-reply-pending span { min-width:0;flex:1;overflow:hidden;color:var(--chat-muted);text-overflow:ellipsis;white-space:nowrap; }
      .gg-chat-reply-pending button { border:0;background:transparent;color:var(--chat-muted);font:inherit;cursor:pointer; }
      .gg-chat-msg-head { display:flex;align-items:center;gap:7px;margin-bottom:3px; }
      .gg-chat-msg-name { font-size:.77rem;font-weight:600;color:var(--chat-ink); }
      .gg-chat-verified { display:inline-grid;width:19px;height:19px;place-items:center;border-radius:50%;background:#4389f5;color:#fff;font-size:12px;line-height:1; }
      .gg-chat-avatar { width:38px;height:38px;flex:none;border-radius:50%;object-fit:cover;background:var(--chat-subtle); }
      .gg-chat-avatar-fallback { display:flex !important;align-items:center !important;justify-content:center !important;padding:0 !important;border:0;border-radius:50%;background:linear-gradient(145deg,color-mix(in srgb,var(--avatar-color,#4267a8) 72%,#fff),var(--avatar-color,#4267a8));box-shadow:inset 0 0 0 1px rgba(20,35,60,.14);color:#fff;font-size:.75rem;font-weight:700;letter-spacing:.025em;line-height:1 !important;text-align:center;text-shadow:0 1px 1px rgba(0,0,0,.14); }
      .gg-chat-profile-photo { display:grid;gap:7px;padding:9px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-subtle); }
      .gg-chat-name-save { justify-self:start; }
      .gg-chat-admin { padding:3px 8px;border-radius:6px;background:#344256;color:#fff;font-size:.7rem;font-weight:650;letter-spacing:.035em; }
      .gg-chat-role { padding:3px 8px;border-radius:6px;color:#fff;font-size:.7rem;font-weight:650;letter-spacing:.035em; }
      .gg-chat-role-moderator { background:#267454; }
      .gg-chat-role-owner { background:#9a651c; }
      .gg-chat-time { color:#8791a0;font-size:.69rem; }
      .gg-chat-message-actions { display:flex;flex-wrap:wrap;gap:3px;margin-left:auto; }
      .gg-chat-mod { min-height:26px;padding:0 8px;border:1px solid var(--chat-line);border-radius:4px;background:var(--chat-surface);color:var(--chat-muted);font:inherit;font-size:.68rem;cursor:pointer; }
      .gg-chat-mod:hover { border-color:var(--chat-accent);background:var(--chat-subtle);color:var(--chat-accent); }
      .gg-chat-message-actions .gg-chat-mod-icon { display:grid;width:24px;min-height:24px;place-items:center;padding:0;border-color:transparent;border-radius:4px;background:transparent;color:#6b7280; }
      .gg-chat-mod-icon svg { display:block;width:16px;height:16px; }
      .gg-chat-message-actions .gg-chat-mod-icon:hover { border-color:var(--chat-line);background:var(--chat-subtle);color:var(--chat-ink); }
      .gg-chat-message-actions .gg-chat-mod-icon-ban:hover,
      .gg-chat-message-actions .gg-chat-mod-icon-delete:hover { border-color:#e3c5c7;background:#fbf1f1;color:#a52d38; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions .gg-chat-mod-icon { color:#aab3c0; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions .gg-chat-mod-icon-ban:hover,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-message-actions .gg-chat-mod-icon-delete:hover { border-color:#633a40;background:#302428;color:#ff999f; }
      .gg-chat-admin-tools { display:grid;gap:10px;border-top:1px solid var(--chat-line);padding-top:14px; }
      .gg-chat-ban-tools { display:grid;gap:8px;padding:14px;border:1px solid var(--chat-line);border-radius:12px;background:var(--chat-surface); }
      .gg-chat-admin-tools > strong,.gg-chat-owner-panel > strong,.gg-chat-word-alerts > strong { font-size:.9rem;font-weight:650; }
      .gg-chat-admin-row { display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.78rem; }
      .gg-chat-owner-panel { display:grid;gap:16px; }
        .gg-chat-theme-editor { display:grid;gap:9px; }
        .gg-chat-theme-fields { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px; }
        .gg-chat-theme-editor label { display:grid;gap:4px;color:var(--chat-muted);font-size:.72rem; }
        .gg-chat-theme-editor input[type="text"],.gg-chat-theme-editor select { min-width:0;height:36px;padding:0 8px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.76rem; }
        .gg-chat-theme-editor input[type="color"] { width:100%;height:36px;padding:3px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface); }
        .gg-chat-theme-editor .gg-chat-theme-publish { display:flex;align-items:center;gap:7px; }
        .gg-chat-theme-editor .gg-chat-theme-publish input { accent-color:var(--chat-accent); }
        .gg-chat-theme-list { display:grid;gap:8px; }
        .gg-chat-theme-row { display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px 12px;padding:10px 0;border-bottom:1px solid var(--chat-line); }
        .gg-chat-theme-name { min-width:0;overflow-wrap:anywhere;font-size:.8rem;font-weight:650; }
        .gg-chat-theme-state { margin-left:7px;color:var(--chat-muted);font-size:.68rem;font-weight:400; }
        .gg-chat-theme-swatches { display:flex;gap:5px;margin-top:5px; }
        .gg-chat-theme-swatch { width:17px;height:17px;border:1px solid var(--chat-line);border-radius:50%; }
        .gg-chat-theme-actions { display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px; }
        @media(max-width:600px) { .gg-chat-theme-fields { grid-template-columns:1fr; }.gg-chat-theme-row { grid-template-columns:1fr; }.gg-chat-theme-actions { justify-content:flex-start; } }
      .gg-chat-admin-header { display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding-bottom:14px;border-bottom:1px solid var(--chat-line); }
      .gg-chat-admin-heading { display:grid;gap:5px; }
      .gg-chat-admin-heading h2,.gg-chat-admin-section h3,.gg-chat-user-directory h3 { margin:0;color:var(--chat-ink);font-size:1rem;font-weight:700; }
      .gg-chat-admin-heading p { margin:0;color:var(--chat-muted);font-size:.77rem;line-height:1.5; }
      .gg-chat-admin-actions { display:flex;flex-wrap:wrap;gap:8px; }
      .gg-chat-admin-actions .gg-chat-mod { min-height:34px;padding:0 12px;border-radius:8px;font-size:.75rem;font-weight:600; }
      .gg-chat-admin-section,.gg-chat-user-directory { display:grid;gap:10px;padding:14px;border:1px solid var(--chat-line);border-radius:12px;background:var(--chat-surface);box-shadow:0 2px 8px rgba(24,32,45,.04); }
      .gg-chat-admin-section > strong { color:var(--chat-ink);font-size:.88rem;font-weight:700; }
      .gg-chat-admin-section textarea { min-height:130px;padding:10px;border:1px solid var(--chat-line);border-radius:8px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;resize:vertical; }
      .gg-chat-user-directory-head { display:flex;align-items:center;justify-content:space-between;gap:10px; }
      .gg-chat-user-directory #gg-chat-owner-status { font-size:.72rem; }
      .gg-chat-user-directory #gg-chat-owner-users { max-height:48vh;overflow:auto;padding-right:4px; }
      .gg-chat-user-directory .gg-chat-owner-row { padding:12px 4px; }
      .gg-chat-owner-panel .gg-chat-owner-search { height:40px;border-radius:9px; }
      .gg-chat-owner-panel .gg-chat-custom-emoji-tools { border-radius:9px;background:var(--chat-subtle); }
      .gg-chat-owner-panel .gg-chat-room-editor input,
      .gg-chat-owner-panel .gg-chat-room-editor select,
      .gg-chat-owner-panel .gg-chat-role-editor input[type="text"] { border-color:var(--chat-line);border-radius:8px; }
      .gg-chat-owner-panel .gg-chat-owner-row select { border-color:var(--chat-line);border-radius:8px;background:var(--chat-surface); }
      .gg-chat-owner-panel .gg-chat-role-editor { border-radius:10px; }
      .gg-chat-owner-panel .gg-chat-owner-mute-row,
      .gg-chat-owner-panel .gg-chat-room-item { padding:10px 4px; }
      .gg-chat-admin-row { padding:9px 10px;border:1px solid var(--chat-line);border-radius:8px;background:var(--chat-surface); }
      .gg-chat-ban-tools #gg-chat-bans { display:grid;gap:7px; }
      .gg-chat-owner-panel > strong { color:var(--chat-ink);font-size:1rem;font-weight:700; }
      .gg-chat-owner-row { display:grid;grid-template-columns:minmax(0,1fr) 125px auto;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--chat-line); }
      .gg-chat-owner-actions { grid-column:1/-1;display:flex;flex-wrap:wrap;gap:7px; }
      .gg-chat-owner-account { min-width:0;overflow-wrap:anywhere;font-size:.8rem; }
      .gg-chat-owner-account small { display:block;margin-top:3px;color:#8791a0;font-size:.7rem; }
      .gg-chat-owner-name-editor { display:flex;align-items:center;flex-wrap:wrap;gap:7px; }
      .gg-chat-owner-name-editor input[type="text"] { flex:1;min-width:150px;height:32px;padding:0 8px;border:1px solid #d7dde6;border-radius:5px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.76rem; }
      .gg-chat-owner-name-editor label { display:flex;align-items:center;gap:5px;font-size:.72rem; }
      .gg-chat-owner-name-editor input[type="checkbox"] { accent-color:var(--chat-accent); }
      .gg-chat-owner-profile-editor { display:grid;flex:1 1 100%;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;gap:8px;padding:12px;border:1px solid var(--chat-line);border-radius:8px;background:var(--chat-subtle); }
      .gg-chat-owner-profile-editor[hidden] { display:none; }
      .gg-chat-owner-profile-editor label { display:grid;gap:5px;color:var(--chat-muted);font-size:.72rem;font-weight:600; }
      .gg-chat-owner-profile-editor input,.gg-chat-owner-profile-editor textarea { width:100%;min-width:0;box-sizing:border-box;padding:8px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.76rem; }
      .gg-chat-owner-profile-editor input { height:36px; }
      .gg-chat-owner-profile-editor textarea { resize:vertical; }
      .gg-chat-owner-profile-editor button { justify-self:start; }
      @media(max-width:600px) { .gg-chat-owner-profile-editor { grid-template-columns:1fr; } }
      .gg-chat-bot-profile-list { display:grid;gap:10px; }
      .gg-chat-bot-profile { display:grid;gap:8px;padding:10px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-subtle); }
      .gg-chat-bot-profile-title { font-size:.8rem;font-weight:650; }
      .gg-chat-bot-profile-fields { display:grid;grid-template-columns:1fr 1fr;gap:8px; }
      .gg-chat-bot-profile-fields label { display:grid;gap:4px;color:var(--chat-muted);font-size:.7rem; }
      .gg-chat-bot-profile-fields input[type="text"],.gg-chat-bot-profile-fields input[type="file"] { width:100%;min-width:0;color:var(--chat-ink);font:inherit;font-size:.72rem; }
      .gg-chat-bot-profile-preview { display:flex;align-items:center;gap:9px;min-height:46px; }
      .gg-chat-bot-profile-preview img { width:40px;height:40px;border-radius:50%;object-fit:cover; }
      .gg-chat-bot-profile-banner-preview img { width:100%;max-height:76px;border-radius:5px;object-fit:cover; }
      .gg-chat-bot-profile-clear { display:flex;flex-wrap:wrap;gap:12px;color:var(--chat-muted);font-size:.7rem; }
      .gg-chat-bot-profile-clear label { display:flex;align-items:center;gap:4px; }
      .gg-chat-owner-row select { height:36px;padding:0 8px;border:1px solid #d7dde6;border-radius:8px;background:#fff;color:var(--chat-ink);font:inherit;font-size:.76rem; }
      .gg-chat-owner-row select:disabled,.gg-chat-owner-row button:disabled { opacity:.6; }
      .gg-chat-owner-status { min-height:1em;color:var(--chat-muted);font-size:.76rem; }
      .gg-chat-role-editor { display:grid;gap:10px;padding:12px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-subtle); }
      .gg-chat-role-editor[hidden] { display:none !important; }
      .gg-chat-role-editor-fields { display:grid;grid-template-columns:minmax(0,1fr) 92px 54px 54px 54px 92px;gap:8px; }
      .gg-chat-role-editor-fields select { height:35px;border:1px solid #d7dde6;border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.72rem; }
      .gg-chat-role-editor-fields input[type="color"] { width:54px;height:35px;padding:3px;border:1px solid #d7dde6;border-radius:6px;background:var(--chat-surface); }
      .gg-chat-role-emoji-picker { display:flex;flex-wrap:wrap;gap:5px;max-height:116px;overflow:auto;padding:5px;border:1px solid var(--chat-line);border-radius:7px; }
      .gg-chat-role-emoji-choice { display:grid;place-items:center;min-width:36px;height:36px;padding:4px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);cursor:pointer;font:inherit;font-size:.68rem; }
      .gg-chat-role-emoji-choice[aria-pressed="true"] { outline:2px solid var(--chat-accent); }
      .gg-chat-role-emoji-choice img { width:24px;height:24px;object-fit:contain; }
      .gg-chat-role-badge-emoji { display:inline-block;width:17px;height:17px;margin:0;vertical-align:middle;object-fit:contain; }
      .gg-chat-emoji-only-badge { padding:0 !important;border:0 !important;background:transparent !important;color:inherit !important;box-shadow:none !important; }
      .gg-chat-name-effect-gradient { background:linear-gradient(90deg,var(--role-c1,#ff520e),var(--role-c2,#ec4899),var(--role-c1,#ff520e));background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent !important;animation:gg-chat-role-gradient 2.8s linear infinite; }
      .gg-chat-name-effect-rainbow { background:linear-gradient(90deg,#ef4444,#f97316,#eab308,#22c55e,#38bdf8,#6366f1,#ec4899,#ef4444);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent !important;animation:gg-chat-role-gradient 3.2s linear infinite; }
      @keyframes gg-chat-role-gradient { to { background-position:220% 0; } }
      .gg-chat-role-editor input[type="text"] { min-width:0;height:35px;padding:0 9px;border:1px solid #d7dde6;border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.78rem; }
      .gg-chat-role-permissions { display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:7px;color:var(--chat-ink);font-size:.75rem; }
      .gg-chat-role-permissions label { display:flex;align-items:center;gap:7px; }
      .gg-chat-role-permissions input { accent-color:var(--chat-accent); }
      .gg-chat-custom-role { display:grid;gap:9px;padding:12px 0;border-bottom:1px solid var(--chat-line); }
      .gg-chat-custom-role-head { display:flex;align-items:center;gap:8px; }
      .gg-chat-role-preview { padding:3px 8px;border-radius:5px;font-size:.65rem;font-weight:700; }
      .gg-chat-edit-form { display:grid;gap:7px;margin-top:8px; }
      .gg-chat-edit-input { width:100%;min-height:72px;box-sizing:border-box;padding:8px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;resize:vertical; }
      .gg-chat-edit-actions { display:flex;gap:6px; }
      .gg-chat-edited { color:#8791a0;font-size:.66rem;font-style:italic; }
      .gg-chat-role-users { width:100%;min-height:72px;padding:6px;border:1px solid #d7dde6;border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.75rem; }
      .gg-chat-user-custom-roles { display:flex;flex-wrap:wrap;gap:6px 12px;width:100%;padding:8px;border:1px solid #d7dde6;border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font-size:.75rem; }
      .gg-chat-user-custom-roles label { display:flex;align-items:center;gap:5px; }
      .gg-chat-user-custom-roles input { accent-color:var(--chat-accent); }
      .gg-chat-owner-search { width:100%;height:36px;padding:0 10px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.78rem; }
      .gg-chat-blocked-words { display:grid;gap:8px; }
      .gg-chat-blocked-word { display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--chat-line);font-size:.78rem; }
      .gg-chat-owner-mute-list { display:grid;gap:8px; }
      .gg-chat-owner-mute-row { display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--chat-line);font-size:.78rem; }
      .gg-chat-room-editor { display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:8px;align-items:end; }
      .gg-chat-room-editor label { display:grid;gap:4px;color:var(--chat-muted);font-size:.72rem; }
      .gg-chat-room-editor input,.gg-chat-room-editor select { min-width:0;height:35px;padding:0 8px;border:1px solid #d7dde6;border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.78rem; }
      .gg-chat-room-list { display:grid;gap:7px; }
      .gg-chat-room-item { display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--chat-line);font-size:.78rem; }
      .gg-chat-custom-role-actions { display:flex;gap:7px; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-role-editor input,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-role-users { border-color:#3b4655;background:#1a222c;color:var(--chat-ink); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-user-custom-roles,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-room-editor input,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-room-editor select { border-color:#3b4655;background:#1a222c;color:var(--chat-ink); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-owner-search { border-color:#3b4655;background:#1a222c;color:var(--chat-ink); }
      .gg-chat-word-alerts { display:grid;gap:12px; }
      .gg-chat-word-alert-list { max-height:55vh;overflow:auto;border:1px solid var(--chat-line);border-radius:11px;padding:8px 12px;background:var(--chat-subtle); }
      .gg-chat-word-alert { display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding:11px 2px;border-bottom:1px solid var(--chat-line);font-size:.78rem; }
      .gg-chat-word-alert:last-child { border-bottom:0; }
      .gg-chat-word-alert small { color:var(--chat-muted);font-size:.7rem; }
      .gg-chat-logs { max-height:190px;overflow:auto;border:1px solid var(--chat-line);border-radius:11px;padding:8px 12px;background:var(--chat-subtle); }
      .gg-chat-log { padding:9px 2px;border-bottom:1px solid var(--chat-line);font-size:.74rem;overflow-wrap:anywhere; }
      .gg-chat-log:last-child { border-bottom:0; }
      .gg-chat-log-meta { display:flex;justify-content:space-between;gap:8px;color:var(--chat-muted); }
      .gg-chat-log-content { margin:5px 0 0;color:#4c5868;white-space:pre-wrap; }
      /* Chatvenster en beheerpanelen: vaste ruimte voor berichten en duidelijke beheergroepen. */
      #${CHAT_MODAL_ID} { background:rgba(24,32,45,.42);backdrop-filter:blur(2px); }
      #${CHAT_MODAL_ID} .gg-chat-card {
        width:min(1040px,calc(100vw - 32px));height:min(780px,calc(100vh - 32px));
        max-height:calc(100vh - 32px);min-height:min(520px,calc(100vh - 32px));
        border-radius:14px;box-shadow:0 20px 64px rgba(16,24,40,.24);
      }
      #${CHAT_MODAL_ID} .gg-chat-head { min-height:58px;padding:12px 17px;background:var(--chat-surface); }
      #${CHAT_MODAL_ID} .gg-chat-title { font-size:1rem;letter-spacing:-.01em; }
      #${CHAT_MODAL_ID} .gg-chat-body { gap:10px;padding:13px 15px 15px; }
      #${CHAT_MODAL_ID} #gg-chat-main { gap:10px; }
      #${CHAT_MODAL_ID} .gg-chat-settings { align-items:flex-end;gap:7px;padding:8px 10px;border-radius:8px; }
      #${CHAT_MODAL_ID} .gg-chat-settings .gg-chat-mod { min-height:34px;padding:0 10px;border-radius:6px;font-size:.72rem; }
      #${CHAT_MODAL_ID} .gg-chat-action-menu-panel { max-height:min(60vh,420px);overflow:auto; }
      #${CHAT_MODAL_ID} .gg-chat-room { min-width:150px; }
      #${CHAT_MODAL_ID} .gg-chat-messages { min-height:0;padding:6px 13px;border-radius:8px; }
      #${CHAT_MODAL_ID} .gg-chat-message-toolbar { gap:8px; }
      #${CHAT_MODAL_ID} .gg-chat-message-search { height:36px;border-radius:7px; }
      #${CHAT_MODAL_ID} #gg-chat-form { padding:8px;border-radius:8px; }
      #${CHAT_MODAL_ID} .gg-chat-admin-header { align-items:center;padding-bottom:12px;border-bottom:1px solid var(--chat-line); }
      #${CHAT_MODAL_ID} .gg-chat-admin-actions { display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding:10px;border:1px solid var(--chat-line);border-radius:9px;background:var(--chat-subtle); }
      #${CHAT_MODAL_ID} .gg-chat-admin-actions .gg-chat-mod { justify-content:flex-start;min-height:38px;padding:0 11px;border-radius:6px;background:var(--chat-surface);text-align:left; }
      #${CHAT_MODAL_ID} .gg-chat-owner-panel { gap:12px; }
      #${CHAT_MODAL_ID} .gg-chat-admin-section,#${CHAT_MODAL_ID} .gg-chat-user-directory { gap:9px;padding:13px;border-radius:9px;box-shadow:none; }
      #${CHAT_MODAL_ID} .gg-chat-role-permissions { grid-template-columns:repeat(2,minmax(0,1fr));gap:6px; }
      #${CHAT_MODAL_ID} .gg-chat-role-permissions label { min-height:34px;padding:7px 9px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);line-height:1.4; }
      #${CHAT_MODAL_ID}[data-view="logs"] .gg-chat-card,#${CHAT_MODAL_ID}[data-view="word-alerts"] .gg-chat-card { width:min(900px,calc(100vw - 32px)); }
      #${CHAT_MODAL_ID}[data-view="logs"] .gg-chat-admin-tools { display:grid;gap:12px; }
      #${CHAT_MODAL_ID}[data-view="logs"] .gg-chat-logs,#${CHAT_MODAL_ID}[data-view="word-alerts"] .gg-chat-word-alert-list { max-height:min(68vh,620px); }
      @media(max-width:600px) {
        #${CHAT_MODAL_ID} .gg-chat-card { width:calc(100vw - 16px);height:calc(100vh - 16px);max-height:none;min-height:0;border-radius:9px; }
        #${CHAT_MODAL_ID} .gg-chat-body { padding:9px; }
        #${CHAT_MODAL_ID} .gg-chat-settings { display:grid;grid-template-columns:repeat(2,minmax(0,1fr)); }
        #${CHAT_MODAL_ID} .gg-chat-room { grid-column:1/-1; }
        #${CHAT_MODAL_ID} .gg-chat-settings .gg-chat-mod { width:100%; }
        #${CHAT_MODAL_ID} .gg-chat-role-permissions { grid-template-columns:1fr; }
        #${CHAT_MODAL_ID} .gg-chat-role-editor-fields { grid-template-columns:repeat(3,minmax(0,1fr)); }
        #${CHAT_MODAL_ID} .gg-chat-role-editor-fields input[type="color"] { width:100%; }
        #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-name-card { width:calc(100vw - 20px);max-height:calc(100vh - 24px);padding:18px; }
        #${NAME_MODAL_ID}[data-step="rules"] .gg-chat-rules-copy { max-height:48vh; }
      }
      #${CHAT_MODAL_ID}[data-view="logs"] #gg-chat-admin-tools,
      #${CHAT_MODAL_ID}[data-view="word-alerts"] .gg-chat-word-alerts {
        align-content:start;padding:16px;border:1px solid var(--chat-line);border-radius:12px;background:var(--chat-surface);
      }
      #${CHAT_MODAL_ID}[data-view="bans"] #gg-chat-main > :not(#gg-chat-bans-area) { display:none; }
      #${CHAT_MODAL_ID}[data-view="bans"] #gg-chat-owner-panel { display:none; }
      #${CHAT_MODAL_ID}[data-view="bans"] #gg-chat-bans-area { display:grid;gap:12px; }
      #${CHAT_MODAL_ID}[data-view="logs"] .gg-chat-logs { max-height:65vh; }
      #${CHAT_MODAL_ID}[data-view="word-alerts"] .gg-chat-word-alert-list { max-height:65vh; }
      .gg-chat-content { margin:0;color:var(--chat-ink);font-size:.8rem;line-height:1.45;white-space:pre-wrap; }
      .gg-chat-compose { display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center; }
      #gg-chat-form.gg-chat-compose { grid-template-columns:minmax(0,1fr) auto auto; }
      .gg-chat-compose { position:relative; }
      #${CHAT_MODAL_ID} #gg-chat-form { flex:none;padding:9px;border:1px solid var(--chat-line);border-radius:10px;background:var(--chat-subtle); }
      #${CHAT_MODAL_ID} #gg-chat-form .gg-chat-input { height:40px;border-radius:8px; }
      #${CHAT_MODAL_ID} #gg-chat-form .gg-chat-compose-emoji { width:40px;height:40px;border-radius:8px; }
      #${CHAT_MODAL_ID} #gg-chat-form .gg-chat-button { min-height:40px;border-radius:8px; }
      .gg-chat-compose .gg-chat-input { min-width:0;width:100%; }
      .gg-chat-compose-emoji { display:grid;width:40px;height:40px;place-items:center;padding:0;border:1px solid var(--chat-line);border-radius:8px;background:var(--chat-surface);color:var(--chat-muted);cursor:pointer;transition:background .15s,border-color .15s,color .15s; }
      .gg-chat-compose-emoji svg { display:block;width:20px;height:20px; }
      .gg-chat-compose-emoji:hover,.gg-chat-compose-emoji:focus-visible,.gg-chat-compose-emoji[aria-expanded="true"] { border-color:var(--chat-accent);background:var(--chat-subtle);color:var(--chat-ink);outline:0; }
      .gg-chat-emoji-picker { position:absolute;z-index:7;right:0;bottom:calc(100% + 5px);width:min(360px,calc(100vw - 40px));max-height:min(320px,50vh);overflow:auto;padding:8px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-surface);box-shadow:0 8px 20px rgba(16,24,40,.2); }
      .gg-chat-emoji-picker[hidden] { display:none !important; }
      .gg-chat-mention-menu {
        position:absolute;z-index:5;right:0;bottom:calc(100% + 5px);left:0;display:grid;
        max-height:220px;overflow:auto;padding:5px;border:1px solid var(--chat-line);
        border-radius:7px;background:var(--chat-surface);box-shadow:0 8px 20px rgba(16,24,40,.2);
      }
      .gg-chat-mention-menu[hidden] { display:none !important; }
      .gg-chat-mention-option {
        display:flex;align-items:center;gap:8px;width:100%;min-height:36px;padding:6px 9px;
        border:0;border-radius:5px;background:transparent;color:var(--chat-ink);text-align:left;
        font:inherit;font-size:.78rem;cursor:pointer;
      }
      .gg-chat-mention-option:hover,.gg-chat-mention-option:focus-visible { outline:0;background:var(--chat-subtle); }
      .gg-chat-mention-kind { margin-left:auto;color:var(--chat-muted);font-size:.68rem; }
      .gg-chat-emoji-suggestions {
        position:absolute;z-index:6;right:0;bottom:calc(100% + 5px);left:0;display:grid;
        max-height:230px;overflow:auto;padding:5px;border:1px solid var(--chat-line);
        border-radius:7px;background:var(--chat-surface);box-shadow:0 8px 20px rgba(16,24,40,.2);
      }
      .gg-chat-emoji-suggestions[hidden] { display:none !important; }
      .gg-chat-emoji-suggestion {
        display:flex;align-items:center;gap:9px;width:100%;min-height:34px;padding:5px 8px;
        border:0;border-radius:4px;background:transparent;color:var(--chat-ink);text-align:left;
        font:inherit;font-size:.76rem;cursor:pointer;
      }
      .gg-chat-emoji-suggestion:hover,.gg-chat-emoji-suggestion[aria-selected="true"] { background:var(--chat-subtle); }
      .gg-chat-emoji-suggestion-glyph { width:24px;text-align:center;font-size:1.15rem; }
      img.gg-chat-emoji-suggestion-glyph { height:24px;object-fit:contain; }
      .gg-chat-emoji-suggestion-name { color:var(--chat-muted); }
      .gg-chat-mention { padding:1px 3px;border:0;border-radius:4px;background:rgba(88,101,242,.14);color:#4255c7;font:inherit;font-weight:600; }
      button.gg-chat-mention { cursor:pointer; }
      button.gg-chat-mention:hover { background:rgba(88,101,242,.24);text-decoration:underline;text-underline-offset:2px; }
      .gg-chat-mention-self { background:rgba(229,57,53,.2);color:#a51d1a; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-mention { background:rgba(125,142,255,.2);color:#bac4ff; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-mention-self { background:rgba(240,92,92,.22);color:#ffaaaa; }
      #${CHAT_MODAL_ID}[data-theme="dark"] button.gg-chat-mention:hover { background:rgba(125,142,255,.32); }
      .gg-chat-emoji-chooser { display:grid;gap:7px; }
      .gg-chat-emoji-search { position:sticky;top:0;z-index:1;width:100%;height:32px;padding:0 8px;border:1px solid var(--chat-line);border-radius:5px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.76rem; }
      .gg-chat-emoji-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(36px,1fr));gap:2px; }
      .gg-chat-emoji { display:grid;place-items:center;min-width:36px;min-height:36px;padding:3px;border:0;border-radius:6px;background:transparent;color:var(--chat-ink);font:inherit;font-size:1.4rem;cursor:pointer; }
      .gg-chat-emoji:hover,.gg-chat-emoji:focus-visible { outline:0;background:var(--chat-subtle); }
      .gg-chat-emoji img { width:28px;height:28px;object-fit:contain; }
      .gg-chat-inline-emoji { width:24px;height:24px;object-fit:contain;vertical-align:middle; }
      .gg-chat-custom-emoji-tools { display:grid;gap:8px;padding:10px;border:1px solid var(--chat-line);border-radius:7px;background:var(--chat-subtle); }
      .gg-chat-custom-emoji-tools[hidden] { display:none !important; }
      .gg-chat-custom-emoji-form { display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:7px;align-items:end; }
      .gg-chat-custom-emoji-form label { display:grid;gap:4px;color:var(--chat-muted);font-size:.72rem; }
      .gg-chat-custom-emoji-form input { min-width:0;max-width:100%;height:34px;padding:0 8px;border:1px solid #d7dde6;border-radius:6px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.76rem; }
      .gg-chat-custom-emoji-list { display:flex;flex-wrap:wrap;gap:7px; }
      .gg-chat-custom-emoji-item { display:flex;align-items:center;gap:6px;padding:4px 7px;border:1px solid var(--chat-line);border-radius:6px;background:var(--chat-surface);font-size:.72rem; }
      .gg-chat-custom-emoji-item img { width:24px;height:24px;object-fit:contain; }
      .gg-chat-empty { padding:28px 8px;text-align:center;color:var(--chat-muted);font-size:.82rem; }
      .gg-chat-message-status.error { color:#a52d38; }

      .gg-chat-admin-nav { display:none; }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-card { display:grid !important;grid-template-columns:224px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr); }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-head { grid-column:1/-1;grid-row:1; }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-admin-nav { display:flex;grid-column:1;grid-row:2;flex-direction:column;gap:2px;min-height:0;overflow:auto;padding:14px 12px;border-right:1px solid var(--chat-line);background:var(--chat-surface); }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-body { grid-column:2;grid-row:2;min-height:0;overflow:auto; }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-card { width:min(1120px,calc(100vw - 40px)) !important;height:min(820px,calc(100vh - 40px)) !important;max-height:none !important; }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] :is(#gg-chat-owner-back,#gg-chat-logs-back,#gg-chat-bans-back,#gg-chat-blocked-words-back,#gg-chat-roles-back,#gg-chat-mutes-back,#gg-chat-owner-themes-back,.gg-chat-admin-actions) { display:none !important; }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] #gg-chat-userbar { display:none !important; }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-body .gg-chat-button { border-color:#ff520e;background:#ff520e; }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-body .gg-chat-button:hover:not(:disabled) { border-color:#e04500;background:#e04500; }
      .gg-chat-admin-brand { display:flex;align-items:center;gap:10px;padding:2px 8px 14px;color:var(--chat-ink);font-weight:800;font-size:.95rem; }
      .gg-chat-admin-brand svg { width:30px;height:auto;flex:none; }
      .gg-chat-admin-group { padding:14px 10px 5px;color:var(--chat-muted);font-size:.64rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase; }
      .gg-chat-admin-nav-item { display:flex;align-items:center;width:100%;padding:9px 11px;border:0;border-radius:9px;background:transparent;color:var(--chat-ink);font:inherit;font-size:.84rem;text-align:left;cursor:pointer; }
      .gg-chat-admin-nav-item:hover { background:var(--chat-subtle); }
      .gg-chat-admin-nav-item.on { background:#ff520e;color:#fff;font-weight:700; }
      .gg-chat-admin-nav-item:focus-visible { outline:2px solid #ff520e;outline-offset:2px; }
      .gg-chat-admin-nav-back { margin-top:auto;padding-top:12px; }
      .gg-chat-admin-nav-back .gg-chat-admin-nav-item { border:1px solid var(--chat-line);justify-content:center; }
      #gg-chat-owner-panel[data-admin-tab="users"] :is(#gg-chat-bot-profile-tools,#gg-chat-rules-tools,#gg-chat-custom-emoji-tools) { display:none; }
      #gg-chat-owner-panel[data-admin-tab="bots"] :is(#gg-chat-rules-tools,#gg-chat-custom-emoji-tools,#gg-chat-user-directory) { display:none; }
      #gg-chat-owner-panel[data-admin-tab="rules"] :is(#gg-chat-bot-profile-tools,#gg-chat-custom-emoji-tools,#gg-chat-user-directory) { display:none; }
      #gg-chat-owner-panel[data-admin-tab="emoji"] :is(#gg-chat-bot-profile-tools,#gg-chat-rules-tools,#gg-chat-user-directory) { display:none; }
      .gg-chat-owner-summary { display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px; }
      .gg-chat-owner-summary div { padding:11px 14px;border:1px solid var(--chat-line);border-radius:11px;background:var(--chat-surface);color:var(--chat-muted);font-size:.72rem; }
      .gg-chat-owner-summary b { display:block;color:var(--chat-ink);font-size:1.4rem;line-height:1.2; }
      .gg-chat-owner-filters { display:flex;flex-wrap:wrap;gap:8px; }
      .gg-chat-owner-filter { height:34px;padding:0 14px;border:1.5px solid var(--chat-line);border-radius:9px;background:var(--chat-surface);color:var(--chat-ink);font:inherit;font-size:.78rem;cursor:pointer; }
      .gg-chat-owner-filter.on { border-color:#ff520e;color:#ff520e;font-weight:700; }
      #${CHAT_MODAL_ID} .gg-chat-owner-row { display:block;padding:0;border-bottom:1px solid var(--chat-line); }
      #${CHAT_MODAL_ID} .gg-chat-owner-row:last-child { border-bottom:0; }
      .gg-chat-owner-head { display:flex;align-items:center;gap:12px;padding:11px 6px; }
      .gg-chat-owner-head .gg-chat-owner-account { flex:1;min-width:0; }
      .gg-chat-owner-head .gg-chat-owner-account { font-weight:650;font-size:.84rem; }
      #${CHAT_MODAL_ID}[data-admin-nav="1"] #gg-chat-owner-panel > .gg-chat-admin-header { display:none; }
      .gg-chat-owner-head .gg-chat-owner-account { display:flex;flex-direction:column;gap:1px; }
      .gg-chat-owner-head .gg-chat-owner-account small { order:-1;margin:0;color:var(--chat-ink);font-size:.86rem;font-weight:650; }
      .gg-chat-owner-email { color:var(--chat-muted);font-size:.72rem;font-weight:400; }
      .gg-chat-owner-row:hover { background:var(--chat-subtle); }
      .gg-chat-owner-row.open { box-shadow:inset 3px 0 0 #ff520e; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-owner-pill--bad { background:#4a2327;color:#ffb4b4; }
      .gg-chat-owner-avatar { display:grid;flex:none;width:38px;height:38px;place-items:center;border-radius:50%;color:#fff;font-weight:700;font-size:.9rem; }
      .gg-chat-owner-pill { flex:none;padding:2px 9px;border-radius:6px;background:#6b7280;color:#fff;font-size:.62rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase; }
      .gg-chat-owner-pill--owner { background:#9a651c; }
      .gg-chat-owner-pill--admin { background:#344256; }
      .gg-chat-owner-pill--moderator { background:#267454; }
      .gg-chat-owner-pill--bad { background:#fde3e3;color:#a02a2a; }
      .gg-chat-owner-row .gg-chat-owner-actions { padding:4px 6px 14px 56px;grid-column:auto; }
      .gg-chat-owner-row:not(.open) .gg-chat-owner-actions { display:none; }
      .gg-chat-owner-row.open { background:var(--chat-subtle); }
      .gg-chat-owner-rolerow { display:flex;flex:1 1 100%;align-items:center;gap:8px; }
      @media(max-width:700px) {
        #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-card { grid-template-columns:1fr;grid-template-rows:auto auto minmax(0,1fr);width:calc(100vw - 16px) !important;height:calc(100vh - 16px) !important; }
        #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-admin-nav { grid-row:2;flex-direction:row;align-items:center;overflow-x:auto;padding:8px;border-right:0;border-bottom:1px solid var(--chat-line); }
        #${CHAT_MODAL_ID}[data-admin-nav="1"] .gg-chat-body { grid-column:1;grid-row:3; }
        .gg-chat-admin-brand,.gg-chat-admin-group { display:none; }
        .gg-chat-admin-nav-item { width:auto;flex:none;white-space:nowrap; }
        .gg-chat-admin-nav-back { margin:0 0 0 auto;padding:0; }
        .gg-chat-owner-summary { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .gg-chat-owner-row .gg-chat-owner-actions { padding-left:6px; }
      }
      #gg-chat-owner-menu .gg-chat-topbar-menu-panel { gap:0;min-width:220px;padding:6px;border-radius:10px; }
      #gg-chat-owner-menu .gg-chat-topbar-menu-panel .gg-chat-mod { display:flex;align-items:center;min-height:36px;padding:0 12px;border:0;border-radius:7px;background:transparent;color:var(--chat-ink);font-size:.8rem; }
      #gg-chat-owner-menu .gg-chat-topbar-menu-panel .gg-chat-mod:hover { background:var(--chat-subtle); }
      #gg-chat-owner-menu .gg-chat-topbar-menu-panel .gg-chat-mod:focus-visible { outline:2px solid #ff520e;outline-offset:-2px; }
      #gg-chat-owner-menu #gg-chat-open-admin { margin-bottom:5px;padding-bottom:0;border-radius:7px 7px 0 0;border-bottom:1px solid var(--chat-line);font-weight:700; }
      #gg-chat-owner-menu #gg-chat-open-admin::after { content:"›";margin-left:auto;color:#ff520e;font-size:1.1rem; }
      #gg-chat-owner-menu .gg-chat-topbar-menu-panel { display:none !important; }
      #gg-chat-owner-menu > .gg-chat-topbar-menu-toggle::after { display:none; }
      #${CHAT_MODAL_ID} .gg-chat-head { background:var(--chat-surface) !important; }
      #${CHAT_MODAL_ID} .gg-chat-settings-toggle { width:31px;height:31px;border-radius:6px; }
      #${CHAT_MODAL_ID} .gg-chat-settings-toggle svg { width:16px;height:16px; }
      .gg-chat-word-popup { position:fixed;inset:0;z-index:100010;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(24,32,45,.35); }
      .gg-chat-word-popup-card { display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px 16px;width:min(380px,100%);padding:20px 22px;border:1px solid #e9e2d7;border-radius:12px;background:#fbf8f4;text-align:left;box-shadow:0 8px 28px rgba(16,24,40,.16);color:#22252b; }
      .gg-chat-word-popup-card svg { grid-row:1 / span 2;width:54px;height:auto; }
      .gg-chat-word-popup-card h3 { margin:0;font-size:.98rem;font-weight:600;line-height:1.35;overflow-wrap:anywhere; }
      .gg-chat-word-popup-card h3 b { font-weight:700;color:#22252b; }
      .gg-chat-word-popup-card p { margin:0;color:#8b8479;font-size:.84rem; }
      .gg-chat-word-popup-count { display:none; }
      .gg-chat-word-popup-actions { grid-column:1 / -1;display:flex;justify-content:flex-end;gap:8px;margin-top:10px; }
      .gg-chat-word-popup-actions button { min-height:36px;padding:0 16px;border:1px solid #ff520e;border-radius:6px;background:#ff520e;color:#fff;font:inherit;font-size:.84rem;font-weight:650;cursor:pointer; }
      .gg-chat-word-popup-actions button:hover:not(:disabled) { border-color:#e04500;background:#e04500; }
      .gg-chat-word-popup-actions button.secondary { border-color:#e4ddd2;background:transparent;color:#6f695f; }
      .gg-chat-word-popup-actions button:disabled { opacity:.6;cursor:default; }
      .gg-chat-word-popup-actions button.secondary:hover:not(:disabled) { border-color:#e4ddd2;background:#fff;color:#22252b; }
      #${CHAT_MODAL_ID}[data-words-tab="whitelist"] .gg-chat-bw-section { display:none; }
      #${CHAT_MODAL_ID}:not([data-words-tab="whitelist"]) .gg-chat-wl-section { display:none; }
      .gg-chat-bw-section,.gg-chat-wl-section { display:grid;gap:8px; }
      #gg-chat-role-order-box { display:grid;gap:8px;padding:12px;border:1px solid var(--chat-line);border-radius:10px;background:var(--chat-surface); }
      #gg-chat-role-order-list { display:grid;gap:6px;margin:0;padding:0;list-style:none; }
      #gg-chat-role-order-list li { display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid var(--chat-line);border-radius:8px;background:var(--chat-subtle);cursor:grab;user-select:none; }
      #gg-chat-role-order-list li.dragging { opacity:.45; }
      #gg-chat-role-order-list li.over { border-color:#ff520e;background:#fff1e8; }
      #gg-chat-role-order-list .grip { color:var(--chat-muted);font-size:1rem;line-height:1; }
      #gg-chat-role-order-list .pos { margin-left:auto;color:var(--chat-muted);font-size:.72rem; }
      .gg-chat-msg-pending { opacity:.6;pointer-events:none; }
      #gg-chat-owner-panel:not([data-admin-tab="day"]) #gg-chat-day-tools { display:none; }
      #gg-chat-owner-panel[data-admin-tab="day"] :is(#gg-chat-bot-profile-tools,#gg-chat-rules-tools,#gg-chat-custom-emoji-tools,#gg-chat-user-directory) { display:none; }
      #gg-chat-day-tools { display:grid;gap:12px; }
      .gg-chat-day-controls { display:flex;gap:8px;align-items:center; }
      .gg-chat-day-cards { grid-template-columns:repeat(4,minmax(0,1fr)); }
      #${CHAT_MODAL_ID} [hidden] { display:none !important; }
      #${CHAT_MODAL_ID}[data-view="logs"] #gg-chat-main > :not(.gg-chat-admin-tools) { display:none; }
      #${CHAT_MODAL_ID}[data-view="logs"] #gg-chat-owner-panel { display:none; }
      #${CHAT_MODAL_ID}[data-view="logs"] .gg-chat-admin-tools[hidden] { display:none; }
      #${CHAT_MODAL_ID}[data-view="logs"] #gg-chat-bans-area { display:none; }
      #${CHAT_MODAL_ID}[data-view="word-alerts"] #gg-chat-main,
      #${CHAT_MODAL_ID}[data-view="word-alerts"] #gg-chat-owner-panel { display:none; }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-card {
        width:min(620px,100%);height:auto;max-height:calc(100vh - 36px);min-height:0;
      }
      #${CHAT_MODAL_ID}[data-view="owner-settings"] .gg-chat-card,
        #${CHAT_MODAL_ID}[data-view="owner-themes"] .gg-chat-card,
      #${CHAT_MODAL_ID}[data-view="owner-mutes"] .gg-chat-card,
      #${CHAT_MODAL_ID}[data-view="logs"] .gg-chat-card,
      #${CHAT_MODAL_ID}[data-view="blocked-words"] .gg-chat-card,
      #${CHAT_MODAL_ID}[data-view="word-alerts"] .gg-chat-card {
        width:min(960px,calc(100vw - 40px));height:min(820px,calc(100vh - 40px));max-height:none;
      }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-head { padding:9px 12px; }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-presence { display:none; }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-body { gap:8px;padding:12px;overflow:auto; }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-owner-panel,
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-word-alerts { gap:8px; }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-owner-row { gap:7px;padding:8px 0; }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-owner-row select { height:32px; }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-owner-search { height:33px; }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) #gg-chat-owner-users,
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-owner-mute-list,
      #${CHAT_MODAL_ID}:not([data-view="chat"]) #gg-chat-custom-roles,
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-room-list,
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-blocked-words {
        max-height:42vh;overflow:auto;padding-right:4px;
      }
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-log,
      #${CHAT_MODAL_ID}:not([data-view="chat"]) .gg-chat-word-alert { padding-top:7px;padding-bottom:7px; }
      #${CHAT_MODAL_ID}[data-view="blocked-words"] #gg-chat-main,
      #${CHAT_MODAL_ID}[data-view="blocked-words"] #gg-chat-owner-panel,
      #${CHAT_MODAL_ID}[data-view="blocked-words"] #gg-chat-owner-mutes-panel,
      #${CHAT_MODAL_ID}[data-view="blocked-words"] #gg-chat-roles-panel { display:none; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-theme { border-color:#414c5b;background:#252f3b;color:#e2c477; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-theme:hover { border-color:#536174;background:#303b49;color:#f0d58d; }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-fullscreen { border-color:#414c5b;background:#252f3b;color:var(--chat-muted); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-fullscreen:hover { border-color:#536174;background:#303b49;color:var(--chat-ink); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-settings-toggle,
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-settings-panel { border-color:#414c5b;background:#202833;color:var(--chat-ink); }
      #${CHAT_MODAL_ID}[data-theme="dark"] .gg-chat-settings-panel input[type="text"] { border-color:#3b4655;background:#1a222c;color:var(--chat-ink); }
      @media(max-width:500px) {
        #${CHAT_MODAL_ID} { padding:8px; }
        .gg-chat-card { width:100%;height:calc(100vh - 16px);max-height:none;min-height:0;border-radius:7px; }
        .gg-chat-head { flex-wrap:wrap;gap:6px;padding:12px 14px; }
        .gg-chat-title { min-width:0; }
        .gg-chat-topbar-menu-toggle { gap:5px;min-height:36px;padding:0 7px;font-size:.66rem; }
        .gg-chat-body { gap:9px;padding:10px; }
        .gg-chat-auth { width:100%; }
        .gg-chat-settings { flex-wrap:wrap; }
        .gg-chat-room { flex:1 1 100%;width:auto; }
        .gg-chat-settings .gg-chat-mod { flex:1 1 calc(50% - 8px); }
        .gg-chat-message-toolbar { flex-wrap:wrap;gap:7px; }
        .gg-chat-message-search { flex:1 1 100%; }
        .gg-chat-message-count { margin-right:auto; }
        .gg-chat-messages { min-height:160px; }
        .gg-chat-admin-header { flex-direction:column-reverse; }
        .gg-chat-admin-actions { display:grid;grid-template-columns:repeat(2,minmax(0,1fr)); }
        .gg-chat-admin-actions .gg-chat-mod { min-height:38px; }
        .gg-chat-admin-section,.gg-chat-user-directory { padding:11px; }
        .gg-chat-owner-row { grid-template-columns:minmax(0,1fr) auto; }
        .gg-chat-owner-row select { grid-column:1/-1; }
        .gg-chat-room-editor { grid-template-columns:1fr; }
        #${CHAT_MODAL_ID} .gg-chat-msg { padding:3px 0; }
        .gg-chat-msg-row { gap:5px; }
        .gg-chat-icon-action { width:30px;height:30px; }
      }
      @media(max-width:360px) {
        .gg-chat-body { padding:13px; }
        .gg-chat-compose { gap:6px; }
        .gg-chat-compose .gg-chat-button { padding:0 10px; }
        .gg-chat-compose-emoji { width:36px; }
        .gg-chat-custom-emoji-form { grid-template-columns:1fr; }
        .gg-chat-msg { padding:9px 10px; }
      }
      /* ---- Vlakke, klassieke indeling ---- */
      #${CHAT_MODAL_ID} { font-size:14px; }
      #${CHAT_MODAL_ID} .gg-chat-card { width:min(960px,100%);border-radius:4px;box-shadow:0 6px 24px rgba(16,24,40,.22); }
      #${CHAT_MODAL_ID} .gg-chat-head { gap:8px;padding:10px 16px;background:var(--chat-subtle); }
      #${CHAT_MODAL_ID} .gg-chat-body { gap:8px;padding:12px 16px 14px; }
      #${CHAT_MODAL_ID} .gg-chat-userbar { padding:2px 0;border:0;border-radius:0;background:transparent;color:var(--chat-muted);font-size:.78rem; }
      #${CHAT_MODAL_ID} .gg-chat-message-search { height:34px;padding:0 10px;border-radius:3px;font-size:.84rem; }
      #${CHAT_MODAL_ID} .gg-chat-messages { padding:0;border:1px solid var(--chat-line);border-radius:3px;background:var(--chat-surface); }
      #${CHAT_MODAL_ID} .gg-chat-msg-row { align-items:flex-start;gap:8px;margin:0;padding:8px 12px;border:0;border-bottom:1px solid var(--chat-line);border-radius:0; }
      #${CHAT_MODAL_ID} .gg-chat-msg-row:last-child { border-bottom:0; }
      #${CHAT_MODAL_ID} .gg-chat-msg-row:hover { background:var(--chat-subtle); }
      #${CHAT_MODAL_ID} .gg-chat-msg { gap:10px;padding:0;align-items:flex-start; }
      #${CHAT_MODAL_ID} .gg-chat-avatar { width:32px;height:32px;margin-top:1px; }
      #${CHAT_MODAL_ID} .gg-chat-msg-head { gap:3px 8px;margin-bottom:1px;align-items:baseline; }
      #${CHAT_MODAL_ID} .gg-chat-msg-name { font-size:.88rem;font-weight:700; }
      #${CHAT_MODAL_ID} .gg-chat-time { color:var(--chat-muted);font-size:.72rem; }
      #${CHAT_MODAL_ID} .gg-chat-content { font-size:.9rem;line-height:1.45; }
      #${CHAT_MODAL_ID} .gg-chat-reply-quote { margin:0 0 4px;padding:2px 0 2px 8px;border:0;border-left:2px solid #b9c1cc;border-radius:0;background:transparent;font-size:.8rem; }
      #${CHAT_MODAL_ID} .gg-chat-reaction { min-height:24px;padding:0 8px;border-radius:3px;font-size:.78rem; }
      #${CHAT_MODAL_ID} .gg-chat-message-controls { flex:0 0 auto;flex-direction:row;gap:0;padding:0;opacity:.4;transition:opacity .1s; }
      #${CHAT_MODAL_ID} .gg-chat-msg-row:hover .gg-chat-message-controls,
      #${CHAT_MODAL_ID} .gg-chat-msg-row:focus-within .gg-chat-message-controls { opacity:1; }
      #${CHAT_MODAL_ID} .gg-chat-message-controls .gg-chat-icon-action,
      #${CHAT_MODAL_ID} .gg-chat-message-controls .gg-chat-mod-icon { width:26px;height:26px;border:0;border-radius:3px;background:transparent; }
      #${CHAT_MODAL_ID} .gg-chat-message-actions { gap:0;padding:0;border:0;background:transparent; }
      #${CHAT_MODAL_ID} #gg-chat-form { padding:0;border:0;background:transparent;box-shadow:none;gap:6px; }
      #${CHAT_MODAL_ID} #gg-chat-form .gg-chat-input { height:38px;border:1px solid #c9d0da;border-radius:3px;background:var(--chat-surface);font-size:.9rem; }
      #${CHAT_MODAL_ID} #gg-chat-form .gg-chat-input:focus { border-color:var(--chat-accent);outline:0;box-shadow:none; }
      #${CHAT_MODAL_ID} #gg-chat-form .gg-chat-compose-emoji { width:38px;height:38px;border:1px solid #c9d0da;border-radius:3px;background:var(--chat-surface); }
      #${CHAT_MODAL_ID} #gg-chat-form .gg-chat-button { min-height:38px;padding:0 16px;border-radius:3px;font-size:.84rem; }
      .gg-chat-typing { display:flex;align-items:center;gap:7px;height:18px;margin:0 2px;color:var(--chat-muted);font-size:.78rem; }
      .gg-chat-typing:empty { visibility:hidden; }
      .gg-chat-typing-dots { display:inline-flex;gap:3px; }
      .gg-chat-typing-dots i { width:4px;height:4px;border-radius:50%;background:var(--chat-muted);animation:gg-typing-bounce 1.2s infinite ease-in-out; }
      .gg-chat-typing-dots i:nth-child(2) { animation-delay:.15s; }
      .gg-chat-typing-dots i:nth-child(3) { animation-delay:.3s; }
      @keyframes gg-typing-bounce { 0%,60%,100% { opacity:.3; } 30% { opacity:1; } }
      @media (prefers-reduced-motion:reduce) { .gg-chat-typing-dots i { animation:none;opacity:.7; } }
    `;
    document.head.appendChild(style);

    const modal = document.createElement("div");
    modal.id = CHAT_MODAL_ID;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Chat");
    modal.innerHTML = `
      <section class="gg-chat-card">
        <header class="gg-chat-head">
          <button class="gg-chat-presence" id="gg-chat-presence" type="button" aria-label="Online leden bekijken" aria-describedby="gg-chat-presence-tooltip">
            <svg class="gg-chat-presence-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            <span id="gg-chat-presence-count">0</span>
            <span class="gg-chat-presence-tooltip" id="gg-chat-presence-tooltip" role="tooltip">
              <strong>Online in deze ruimte</strong>
              <span class="gg-chat-presence-tooltip-status" id="gg-chat-presence-tooltip-status">Verbind met een chatruimte om online leden te bekijken.</span>
              <span class="gg-chat-presence-tooltip-list" id="gg-chat-presence-tooltip-list"></span>
            </span>
          </button>
          <strong class="gg-chat-title">Chat</strong>
          <details class="gg-chat-topbar-menu" id="gg-chat-games-menu" hidden>
            <summary class="gg-chat-mod gg-chat-topbar-menu-toggle">
              <svg class="gg-chat-topbar-menu-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 9h11a4 4 0 0 1 3.8 5.3l-1.1 3.2a2 2 0 0 1-3.1 1l-3.1-2.2h-4l-3.1 2.2a2 2 0 0 1-3.1-1l-1.1-3.2A4 4 0 0 1 6.5 9Z"/><path d="M7 12v4m-2-2h4m7-.5h.01M18 15.5h.01"/></svg>
              <span>Spelletjes</span>
            </summary>
            <div class="gg-chat-topbar-menu-panel" aria-label="Spelletjes">
              <button class="gg-chat-mod" id="gg-chat-counting-open" type="button">🔢 Counting</button>
              <button class="gg-chat-mod" id="gg-chat-guess-number-open" type="button">🎯 Raad het getal</button>
              <button class="gg-chat-mod" id="gg-chat-word-snake-open" type="button">🔤 Woordenslang</button>
            </div>
          </details>
          <details class="gg-chat-topbar-menu" id="gg-chat-owner-menu" hidden>
            <summary class="gg-chat-mod gg-chat-topbar-menu-toggle">
              <svg class="gg-chat-topbar-menu-icon" id="gg-chat-owner-menu-crown" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 8 5 4 4-7 4 7 5-4-2 11H5L3 8Z"/><path d="M6 22h12"/></svg>
              <svg class="gg-chat-topbar-menu-icon" id="gg-chat-owner-menu-moderation-icon" viewBox="0 0 24 24" aria-hidden="true" hidden><path d="M12 3 4.5 6v5.5c0 4.6 3.2 7.8 7.5 9.5 4.3-1.7 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-4"/></svg>
              <span id="gg-chat-owner-menu-label">Owner beheer</span>
            </summary>
            <div class="gg-chat-topbar-menu-panel" aria-label="Owner beheer">
              <button class="gg-chat-mod" id="gg-chat-open-admin" type="button" hidden>Chatbeheer</button>
              <button class="gg-chat-mod" id="gg-chat-open-mutes-view" type="button" hidden>Gebruikers dempen</button>
              <button class="gg-chat-mod" id="gg-chat-open-bans" type="button" hidden>Gebande accounts</button>
              <button class="gg-chat-mod" id="gg-chat-open-blocked-words" type="button" hidden>Geblokkeerde woorden</button>
              <button class="gg-chat-mod" id="gg-chat-open-word-alerts" type="button" hidden>Woordfiltermeldingen</button>
              <button class="gg-chat-mod" id="gg-chat-open-logs" type="button" hidden>Moderatielogboek</button>
            </div>
          </details>
          <button class="gg-chat-settings-toggle" type="button" aria-label="Chatinstellingen openen" title="Chatinstellingen openen" aria-expanded="false">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.7 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.7 8.92a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9.02 4a1.65 1.65 0 0 0 1-1.51V2.4a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82 1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>
          </button>
          <button class="gg-chat-fullscreen" type="button" aria-label="Volledig scherm inschakelen" title="Volledig scherm inschakelen" aria-pressed="false"></button>
          <button class="gg-chat-close" type="button" aria-label="Sluiten"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg></button>
          <section class="gg-chat-settings-panel" id="gg-chat-settings-panel" aria-label="Chatinstellingen" tabindex="-1" hidden>
            <strong>Chatinstellingen</strong>
            <button class="gg-chat-mod" id="gg-chat-open-my-profile" type="button">Mijn profiel</button>
            <div class="gg-chat-theme-setting">
              <div class="gg-chat-theme-setting-copy">
                <strong>Donkere modus</strong>
                <span class="gg-chat-theme-setting-status" id="gg-chat-theme-setting-status">Uit</span>
              </div>
              <button class="gg-chat-theme" type="button" aria-label="Donkere modus inschakelen" title="Donkere modus inschakelen" aria-pressed="false"></button>
            </div>
            <div class="gg-chat-room-setting" id="gg-chat-room-setting" hidden>
              <strong>Chatruimte</strong>
              <label class="gg-chat-room-topbar" id="gg-chat-room-topbar">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4.5a2.5 2.5 0 0 1-2-2.5Z"/></svg>
                <select class="gg-chat-input" id="gg-chat-room" aria-label="Ruimte">
                  <option value="algemeen">Algemeen</option>
                </select>
              </label>
            </div>
            <label class="gg-chat-preference" for="gg-chat-accent">Accentkleur
              <input id="gg-chat-accent" type="color" value="#ff520e">
            </label>
            <input id="gg-chat-nickname" type="hidden">
            <label class="gg-chat-preference-check" for="gg-chat-show-send">
              <input id="gg-chat-show-send" type="checkbox" checked>
              Toon de Verstuur-knop
            </label>
            <label class="gg-chat-preference-check" id="gg-chat-hide-rules-setting" for="gg-chat-hide-rules" hidden>
              <input id="gg-chat-hide-rules" type="checkbox">
              Verberg regels voor mij
            </label>
            <label class="gg-chat-preference-check" id="gg-chat-hide-badge-setting" for="gg-chat-hide-badge" hidden>
              <input id="gg-chat-hide-badge" type="checkbox">
              Verberg mijn badge voor iedereen
            </label>
            <label class="gg-chat-preference-check" id="gg-chat-verified-badge-setting" for="gg-chat-verified-badge" hidden>
              <input id="gg-chat-verified-badge" type="checkbox">
              Toon mijn verified-badge in plaats van mijn rolbadge
            </label>
            <label class="gg-chat-preference" id="gg-chat-badge-role-setting" for="gg-chat-badge-role" hidden>Mijn zichtbare badge
              <select id="gg-chat-badge-role" class="gg-chat-input"></select>
            </label>
          </section>
        </header>
        <aside class="gg-chat-admin-nav" id="gg-chat-admin-nav" aria-label="Beheer" hidden></aside>
        <div class="gg-chat-body">
          <section class="gg-chat-auth" id="gg-chat-auth" aria-labelledby="gg-chat-auth-title">
            <div class="gg-chat-auth-card">
              <div class="gg-chat-auth-side">
                <svg class="gg-chat-auth-rossi" viewBox="0 0 256 256" aria-hidden="true"><path d="M40 24 L108 82 L52 126 Z" fill="#ff520e"/><path d="M216 24 L148 82 L204 126 Z" fill="#ff520e"/><path d="M54 52 L90 82 L62 104 Z" fill="#2b2f36"/><path d="M202 52 L166 82 L194 104 Z" fill="#2b2f36"/><path d="M128 70C176 70 214 92 222 128 214 176 176 220 128 236 80 220 42 176 34 128 42 92 80 70 128 70Z" fill="#ff520e"/><path d="M34 128C50 132 86 140 106 168 112 176 118 182 128 182 138 182 144 176 150 168 170 140 206 132 222 128 214 176 176 220 128 236 80 220 42 176 34 128Z" fill="#fff6ee"/><g class="eo"><ellipse cx="94" cy="128" rx="9" ry="11" fill="#2b2f36"/><ellipse cx="162" cy="128" rx="9" ry="11" fill="#2b2f36"/><circle cx="97" cy="124" r="3" fill="#fff"/><circle cx="165" cy="124" r="3" fill="#fff"/></g><g class="eh" display="none"><path d="M84 132Q94 118 104 132M152 132Q162 118 172 132" fill="none" stroke="#2b2f36" stroke-width="6" stroke-linecap="round"/></g><path d="M116 190Q128 184 140 190 134 202 128 202 122 202 116 190Z" fill="#2b2f36"/><path d="M128 202V210M128 210Q118 218 110 212M128 210Q138 218 146 212" fill="none" stroke="#2b2f36" stroke-width="4" stroke-linecap="round"/></svg>
                <strong>Yalsify chat</strong>
                <span>Meld je aan om mee te praten.</span>
              </div>
              <div class="gg-chat-auth-main">
              <div class="gg-chat-auth-intro">
                <h2 id="gg-chat-auth-title">Aanmelden</h2>
              </div>
              <div class="gg-chat-auth-provider-list">
                <button class="gg-chat-button gg-chat-auth-provider" data-auth-provider="google" type="button">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.35 12.2c0-.7-.06-1.37-.18-2.02H12v3.82h5.24a4.48 4.48 0 0 1-1.94 2.94v2.4h3.14c1.84-1.7 2.91-4.2 2.91-7.14Z"/><path fill="#34A853" d="M12 21.72c2.63 0 4.84-.87 6.45-2.37l-3.14-2.4c-.87.58-1.98.93-3.31.93-2.54 0-4.7-1.71-5.47-4.01H3.28v2.48A9.73 9.73 0 0 0 12 21.72Z"/><path fill="#FBBC05" d="M6.53 13.87a5.84 5.84 0 0 1 0-3.74V7.65H3.28a9.73 9.73 0 0 0 0 8.7l3.25-2.48Z"/><path fill="#EA4335" d="M12 6.12c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.83 3.2 14.63 2.28 12 2.28a9.73 9.73 0 0 0-8.72 5.37l3.25 2.48C7.3 7.83 9.46 6.12 12 6.12Z"/></svg>
                  <span>Doorgaan met Google</span>
                </button>
                <button class="gg-chat-button gg-chat-auth-provider gg-chat-auth-provider--github" data-auth-provider="github" type="button">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 .1.73 2.58 3.94 1.83.1-.72.39-1.22.7-1.5-2.47-.28-5.07-1.24-5.07-5.5 0-1.22.44-2.22 1.16-3-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.1-1.45 3.05-1.15 3.05-1.15.61 1.55.23 2.69.11 2.98.72.78 1.16 1.78 1.16 3 0 4.27-2.6 5.21-5.08 5.49.4.35.75 1.02.75 2.06v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/></svg>
                  <span>Doorgaan met GitHub</span>
                </button>
                <button class="gg-chat-button gg-chat-auth-provider gg-chat-auth-provider--discord" data-auth-provider="discord" type="button">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.73 5.1A18.3 18.3 0 0 0 15.2 3.7l-.56 1.14a16.9 16.9 0 0 0-5.28 0L8.8 3.7a18.3 18.3 0 0 0-4.53 1.4C1.4 9.32.63 13.43 1.02 17.48a18.4 18.4 0 0 0 5.55 2.8l1.2-1.95a12 12 0 0 1-1.9-.92l.47-.37c3.67 1.7 7.65 1.7 11.28 0l.48.37a12 12 0 0 1-1.9.92l1.2 1.95a18.4 18.4 0 0 0 5.55-2.8c.46-4.7-.78-8.77-3.22-12.38ZM8.8 14.93c-1.1 0-2-.99-2-2.2s.88-2.2 2-2.2 2 .99 2 2.2-.9 2.2-2 2.2Zm6.4 0c-1.1 0-2-.99-2-2.2s.88-2.2 2-2.2 2 .99 2 2.2-.9 2.2-2 2.2Z"/></svg>
                  <span>Doorgaan met Discord</span>
                </button>
              </div>
              <div class="gg-chat-message-status" id="gg-chat-auth-status" role="status" aria-live="polite"></div>
              </div>
            </div>
          </section>
          <div class="gg-chat-block-screen" id="gg-chat-block-screen" role="alert" hidden>
            <button class="gg-chat-close gg-chat-block-close" type="button" aria-label="Sluiten"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg></button>
            <svg class="gg-chat-block-rossi" id="gg-chat-block-rossi" viewBox="0 0 256 256" aria-hidden="true"></svg>
            <h3 id="gg-chat-block-title"></h3>
            <p id="gg-chat-block-text"></p>
            <div class="gg-chat-block-timer" id="gg-chat-block-timer" aria-live="off"></div>
            <p class="gg-chat-block-reason" id="gg-chat-block-reason" hidden></p>
            <button class="gg-chat-button" id="gg-chat-block-logout" type="button">Uitloggen</button>
          </div>
          <div class="gg-chat-message-status" id="gg-chat-gate">Kies een manier om door te gaan en mee te praten.</div>
          <div class="gg-chat-userbar" id="gg-chat-userbar" hidden>
            <span id="gg-chat-user"></span>
            <button class="gg-chat-button" id="gg-chat-logout" type="button">Uitloggen</button>
          </div>
          <div id="gg-chat-area" hidden>
            <div class="gg-chat-restriction" id="gg-chat-restriction" hidden></div>
            <div id="gg-chat-main">
              <div class="gg-chat-message-status" id="gg-chat-status" role="status" aria-live="polite"></div>
              <section class="gg-chat-command-help" id="gg-chat-command-help" aria-label="Botcommando's" hidden></section>
              <div class="gg-chat-pinned" id="gg-chat-pinned" aria-label="Vastgemaakte berichten" hidden></div>
              <div class="gg-chat-message-toolbar">
                <input class="gg-chat-message-search" id="gg-chat-message-search" type="search" placeholder="Zoek in geladen berichten…" aria-label="Zoek in geladen berichten">
                <span class="gg-chat-message-count" id="gg-chat-message-count" role="status" aria-live="polite"></span>
                <button class="gg-chat-jump-latest" id="gg-chat-jump-latest" type="button" hidden>Naar nieuwste</button>
              </div>
              <div class="gg-chat-messages" id="gg-chat-messages" aria-live="polite"><div class="gg-chat-empty">Berichten laden…</div></div>
              <div class="gg-chat-typing" id="gg-chat-typing" aria-live="polite"></div>
              <form class="gg-chat-compose" id="gg-chat-form">
                <div class="gg-chat-reply-pending" id="gg-chat-reply-preview" hidden>
                  <span id="gg-chat-reply-preview-text"></span>
                  <button id="gg-chat-reply-cancel" type="button" aria-label="Antwoord annuleren">×</button>
                </div>
                <input class="gg-chat-input" id="gg-chat-content" maxlength="1000" autocomplete="off" placeholder="Typ een bericht… (gebruik :fire: voor een emoji)" aria-label="Bericht">
                <button class="gg-chat-compose-emoji" id="gg-chat-emoji-toggle" type="button" aria-label="Emoji invoegen" title="Emoji invoegen" aria-expanded="false" aria-controls="gg-chat-emoji-picker"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14.5s1.3 2 4 2 4-2 4-2"/><path d="M9 9.5h.01M15 9.5h.01"/></svg></button>
                <button class="gg-chat-button" id="gg-chat-send" type="submit" disabled>Verstuur</button>
                <div class="gg-chat-emoji-suggestions" id="gg-chat-emoji-suggestions" role="listbox" aria-label="Emoji-suggesties" hidden></div>
                <div class="gg-chat-emoji-picker" id="gg-chat-emoji-picker" hidden></div>
                <div class="gg-chat-mention-menu" id="gg-chat-mention-menu" role="listbox" aria-label="Gebruikers en rollen" hidden></div>
              </form>
              <div class="gg-chat-admin-tools" id="gg-chat-admin-tools" hidden>
                <div class="gg-chat-admin-header">
                  <strong>Moderatie-logboek</strong>
                  <button class="gg-chat-mod" id="gg-chat-logs-back" type="button">Terug naar chat</button>
                </div>
                <div class="gg-chat-logs" id="gg-chat-logs"></div>
              </div>
              <div class="gg-chat-ban-tools" id="gg-chat-bans-area" hidden>
                <div class="gg-chat-admin-header">
                  <strong>Gebande accounts</strong>
                  <button class="gg-chat-mod" id="gg-chat-bans-back" type="button">Terug naar chat</button>
                </div>
                <div class="gg-chat-message-status" id="gg-chat-bans-status" role="status" aria-live="polite"></div>
                <div id="gg-chat-bans"></div>
              </div>
            </div>
            <section class="gg-chat-owner-panel" id="gg-chat-owner-panel" data-admin-tab="users" hidden>
              <div class="gg-chat-admin-header">
                <div class="gg-chat-admin-heading">
                  <h2>Chatbeheer</h2>
                  <p class="gg-chat-owner-status" id="gg-chat-owner-description">Beheer chatnamen en rollen van gebruikers.</p>
                </div>
                <button class="gg-chat-mod" id="gg-chat-owner-back" type="button">Terug naar chat</button>
              </div>
              <nav class="gg-chat-admin-actions" aria-label="Beheertools">
                <button class="gg-chat-mod" id="gg-chat-open-roles" type="button">Rollen beheren</button>
                <button class="gg-chat-mod" id="gg-chat-open-mutes" type="button">Gebruikers dempen</button>
                <button class="gg-chat-mod" id="gg-chat-open-themes" type="button">Thema-bibliotheek</button>
              </nav>
                <section class="gg-chat-custom-emoji-tools gg-chat-admin-section" id="gg-chat-bot-profile-tools" hidden>
                  <strong>Botprofielen</strong>
                  <div class="gg-chat-owner-status" id="gg-chat-bot-profile-status" role="status" aria-live="polite"></div>
                  <div class="gg-chat-bot-profile-list" id="gg-chat-bot-profile-list"></div>
                </section>
                <section class="gg-chat-custom-emoji-tools gg-chat-admin-section" id="gg-chat-rules-tools" hidden>
                  <strong>Chatregels vóór deelname</strong>
                  <textarea id="gg-chat-rules-editor" maxlength="5000" aria-label="Chatregels"></textarea>
                  <button class="gg-chat-button" id="gg-chat-rules-save" type="button">Regels opslaan</button>
                  <div class="gg-chat-owner-status" id="gg-chat-rules-status" role="status" aria-live="polite"></div>
                </section>
                <section class="gg-chat-custom-emoji-tools gg-chat-admin-section" id="gg-chat-custom-emoji-tools" hidden>
                <strong>Eigen emoji's toevoegen</strong>
                <form class="gg-chat-custom-emoji-form" id="gg-chat-custom-emoji-form">
                  <label>Naam (letters, cijfers en _)<input id="gg-chat-custom-emoji-name" type="text" maxlength="24" pattern="[A-Za-z0-9_]{2,24}" placeholder="bijv. yalsify" required></label>
                  <label>Afbeelding (PNG, JPG, GIF of WebP)<input id="gg-chat-custom-emoji-file" type="file" accept="image/png,image/jpeg,image/gif,image/webp" required></label>
                  <button class="gg-chat-button" id="gg-chat-custom-emoji-submit" type="submit">Emoji toevoegen</button>
                </form>
                <div class="gg-chat-owner-status" id="gg-chat-custom-emoji-status" role="status" aria-live="polite"></div>
                <div class="gg-chat-custom-emoji-list" id="gg-chat-custom-emoji-list"></div>
              </section>
              <section class="gg-chat-custom-emoji-tools gg-chat-admin-section" id="gg-chat-day-tools">
                <div class="gg-chat-user-directory-head"><h3>Dagoverzicht</h3></div>
                <div class="gg-chat-day-controls">
                  <input id="gg-chat-day-input" type="date" aria-label="Dag">
                  <button class="gg-chat-mod" id="gg-chat-day-refresh" type="button">Vernieuwen</button>
                </div>
                <div class="gg-chat-owner-summary gg-chat-day-cards" id="gg-chat-day-cards"></div>
                <div class="gg-chat-owner-status" id="gg-chat-day-status" role="status" aria-live="polite"></div>
              </section>
              <section class="gg-chat-user-directory" id="gg-chat-user-directory">
                <div class="gg-chat-user-directory-head"><h3>Gebruikers</h3></div>
                <div class="gg-chat-owner-summary" id="gg-chat-owner-summary"></div>
                <input class="gg-chat-owner-search" id="gg-chat-owner-search" type="search" placeholder="Zoek op e-mailadres of chatnaam…" aria-label="Zoek gebruikers op e-mailadres of chatnaam">
                <div class="gg-chat-owner-filters" id="gg-chat-owner-filters"><button class="gg-chat-owner-filter on" data-filter="all" type="button">Alle</button><button class="gg-chat-owner-filter" data-filter="banned" type="button">Geband</button><button class="gg-chat-owner-filter" data-filter="staff" type="button">Staff</button><button class="gg-chat-owner-filter" data-filter="noname" type="button">Zonder chatnaam</button></div>
                <div class="gg-chat-owner-status" id="gg-chat-owner-status" role="status" aria-live="polite"></div>
                <div id="gg-chat-owner-users"></div>
              </section>
            </section>
            <section class="gg-chat-owner-panel" id="gg-chat-owner-themes-panel" hidden>
              <div class="gg-chat-admin-header">
                <div class="gg-chat-admin-heading"><h2>Thema-bibliotheek</h2><p class="gg-chat-owner-status">Beheer thema’s voor iedereen.</p></div>
                <button class="gg-chat-mod" id="gg-chat-owner-themes-back" type="button">Terug naar Chatbeheer</button>
              </div>
              <form class="gg-chat-theme-editor" id="gg-chat-owner-theme-form">
                <input id="gg-chat-theme-id" type="hidden">
                <label>Naam<input id="gg-chat-theme-name" type="text" maxlength="32" autocomplete="off" required></label>
                <div class="gg-chat-theme-fields">
                  <label>Navigatiekleur<input id="gg-chat-theme-navigation" type="color" value="#ff520e" required></label>
                  <label>Achtergrondkleur<input id="gg-chat-theme-background" type="color" value="#f6f7f8" required></label>
                  <label>Lettertype<select id="gg-chat-theme-font"><option value="system">Systeemstandaard</option><option value="arial">Arial</option><option value="georgia">Georgia</option><option value="verdana">Verdana</option><option value="trebuchet">Trebuchet MS</option><option value="times">Times New Roman</option><option value="monospace">Courier New</option></select></label>
                </div>
                <label class="gg-chat-theme-publish"><input id="gg-chat-theme-visible" type="checkbox" checked> Direct zichtbaar voor iedereen</label>
                <div class="gg-chat-custom-role-actions">
                  <button class="gg-chat-button" id="gg-chat-theme-save" type="submit">Thema opslaan</button>
                  <button class="gg-chat-mod" id="gg-chat-theme-reset" type="button">Nieuw thema</button>
                </div>
              </form>
              <div class="gg-chat-owner-status" id="gg-chat-theme-status" role="status" aria-live="polite"></div>
              <div class="gg-chat-theme-list" id="gg-chat-theme-list"></div>
            </section>
            <section class="gg-chat-owner-panel" id="gg-chat-roles-panel" hidden>
              <div><button class="gg-chat-mod" id="gg-chat-roles-back" type="button">Terug naar gebruikers</button></div>
              <strong>Rollen beheren</strong>
              <div><button class="gg-chat-mod" id="gg-chat-role-order-open" type="button" hidden>Rollenvolgorde</button></div>
              <div id="gg-chat-role-order-box" hidden>
                <strong>Rollenvolgorde</strong>
                <div class="gg-chat-owner-status">Sleep een rol omhoog of omlaag. De bovenste rol staat bovenaan.</div>
                <ol id="gg-chat-role-order-list"></ol>
              </div>
              <div class="gg-chat-owner-status" id="gg-chat-roles-status" role="status" aria-live="polite"></div>
              <form class="gg-chat-role-editor" id="gg-chat-owner-role-form">
                <strong>Owner-badge</strong>
                <div class="gg-chat-role-editor-fields">
                  <input id="gg-chat-owner-role-label" type="text" maxlength="16" placeholder="OWNER" aria-label="Owner-badgetekst" required>
                  <input id="gg-chat-owner-role-emoji" type="hidden">
                  <input id="gg-chat-owner-role-color" type="color" value="#9a651c" aria-label="Owner-badgekleur">
                  <input id="gg-chat-owner-role-color-2" type="color" value="#ec4899" aria-label="Tweede owner-badgekleur">
                  <select id="gg-chat-owner-role-effect" aria-label="Owner-naamkleureffect">
                    <option value="solid">Effen</option>
                    <option value="gradient">Naamverloop</option>
                    <option value="rainbow">Regenboognaam</option>
                  </select>
                </div>
                <div id="gg-chat-owner-role-emoji-picker" class="gg-chat-role-emoji-picker" aria-label="Kies een geüploade emoji"></div>
                <div class="gg-chat-owner-status" id="gg-chat-owner-role-status" role="status" aria-live="polite"></div>
                <div class="gg-chat-custom-role-actions">
                  <button class="gg-chat-button" id="gg-chat-owner-role-save" type="submit">Owner-badge opslaan</button>
                </div>
              </form>
              <form class="gg-chat-role-editor" id="gg-chat-role-form">
                <input id="gg-chat-role-id" type="hidden">
                <div class="gg-chat-role-editor-fields">
                  <input id="gg-chat-role-name" type="text" maxlength="32" placeholder="Rolnaam" aria-label="Rolnaam" required>
                  <input id="gg-chat-role-badge" type="text" maxlength="16" placeholder="Badge" aria-label="Badgetekst" required>
                  <input id="gg-chat-role-emoji" type="hidden">
                  <input id="gg-chat-role-color" type="color" value="#ff520e" aria-label="Badgekleur">
                  <input id="gg-chat-role-color-2" type="color" value="#ec4899" aria-label="Tweede badgekleur">
                  <select id="gg-chat-role-effect" aria-label="Naamkleureffect">
                    <option value="solid">Effen</option>
                    <option value="gradient">Naamverloop</option>
                    <option value="rainbow">Regenboognaam</option>
                  </select>
                </div>
                <div id="gg-chat-role-emoji-picker" class="gg-chat-role-emoji-picker" aria-label="Kies een geüploade emoji"></div>
                <div class="gg-chat-role-permissions">
                  <label><input type="checkbox" name="permission" value="moderate_chat"> Berichten modereren, leden dempen en woordmeldingen bekijken</label>
                  <label><input type="checkbox" name="permission" value="manage_bans"> Bans beheren</label>
                  <label><input type="checkbox" name="permission" value="access_mod_chat"> Toegang tot Mod-chat</label>
                  <label><input type="checkbox" name="permission" value="assign_roles"> Bestaande rollen toewijzen</label>
                  <label><input type="checkbox" name="permission" value="manage_names"> Chatnamen en naamrechten beheren</label>
                  <label><input type="checkbox" name="permission" value="manage_blocked_words"> Geblokkeerde woorden beheren</label>
                  <label><input type="checkbox" name="permission" value="manage_chat_rules"> Chatregels aanpassen</label>
                  <label><input type="checkbox" name="permission" value="manage_rooms"> Rolruimtes beheren</label>
                  <label><input type="checkbox" name="permission" value="manage_emojis"> Eigen emoji's beheren</label>
                  <label><input type="checkbox" name="permission" value="manage_banner"> Profielbanner uploaden</label>
                  <label><input type="checkbox" name="permission" value="manage_minigames"> Ownerpaneel in games gebruiken</label>
                </div>
                <div class="gg-chat-custom-role-actions">
                  <button class="gg-chat-button" id="gg-chat-role-save" type="submit">Rol opslaan</button>
                  <button class="gg-chat-mod" id="gg-chat-role-reset" type="button">Nieuwe rol</button>
                </div>
              </form>
              <div id="gg-chat-custom-roles"></div>
              <div id="gg-chat-room-tools" hidden>
                <strong>Rolruimtes</strong>
                <form class="gg-chat-room-editor" id="gg-chat-room-form">
                  <label>Ruimtenaam<input id="gg-chat-room-name" type="text" maxlength="40" required></label>
                  <label>Toegang voor<select id="gg-chat-room-role" required></select></label>
                  <button class="gg-chat-button" type="submit">Ruimte maken</button>
                </form>
                <div class="gg-chat-owner-status" id="gg-chat-rooms-status" role="status" aria-live="polite"></div>
                <div class="gg-chat-room-list" id="gg-chat-owner-rooms"></div>
              </div>
            </section>
            <section class="gg-chat-owner-panel" id="gg-chat-owner-mutes-panel" hidden>
              <div><button class="gg-chat-mod" id="gg-chat-mutes-back" type="button">Terug naar Chatbeheer</button></div>
              <strong>Gebruikers dempen</strong>
              <div class="gg-chat-owner-status">Bekijk actieve dempingen en hef ze op. Owners kunnen ook nieuwe accounts dempen (maximaal 7 dagen).</div>
              <input class="gg-chat-owner-search" id="gg-chat-mutes-search" type="search" placeholder="Zoek op e-mailadres of chatnaam…" aria-label="Zoek accounts om te dempen">
              <div class="gg-chat-owner-status" id="gg-chat-mutes-status" role="status" aria-live="polite"></div>
              <div class="gg-chat-owner-mute-list" id="gg-chat-owner-mutes"></div>
            </section>
            <section class="gg-chat-owner-panel" id="gg-chat-blocked-words-panel" hidden>
              <div><button class="gg-chat-mod" id="gg-chat-blocked-words-back" type="button">Terug naar chat</button></div>
              <div class="gg-chat-bw-section">
                <strong>Geblokkeerde woorden</strong>
                <div class="gg-chat-owner-status">Voeg woorden toe aan het chatfilter of deblokkeer een woord dat onterecht wordt tegengehouden.</div>
                <form class="gg-chat-room-editor" id="gg-chat-blocked-word-form">
                  <label>Woord toevoegen<input id="gg-chat-blocked-word-input" type="text" maxlength="80" pattern="[A-Za-z0-9]+" required></label>
                  <button class="gg-chat-button" type="submit">Toevoegen</button>
                </form>
                <div class="gg-chat-owner-status" id="gg-chat-blocked-word-status" role="status" aria-live="polite"></div>
                <div class="gg-chat-blocked-words" id="gg-chat-blocked-words"></div>
              </div>
              <div class="gg-chat-wl-section">
                <strong>Whitelisted words</strong>
                <div class="gg-chat-owner-status">Woorden die het filter nooit mag blokkeren, ook niet als ze een geblokkeerd woord bevatten.</div>
                <form class="gg-chat-room-editor" id="gg-chat-whitelist-form">
                  <label>Woord toevoegen<input id="gg-chat-whitelist-input" type="text" maxlength="80" pattern="[A-Za-z0-9]+" required></label>
                  <button class="gg-chat-button" type="submit">Toevoegen</button>
                </form>
                <div class="gg-chat-owner-status" id="gg-chat-whitelist-status" role="status" aria-live="polite"></div>
                <div class="gg-chat-blocked-words" id="gg-chat-whitelist"></div>
              </div>
            </section>
            <section class="gg-chat-word-alerts" id="gg-chat-word-alerts" hidden>
              <strong>Geblokkeerde woorden</strong>
              <div class="gg-chat-owner-status" id="gg-chat-word-alert-status" role="status" aria-live="polite">Meldingen laden…</div>
              <div class="gg-chat-word-alert-list" id="gg-chat-word-alert-list"></div>
            </section>
          </div>
        </div>
      </section>
    `;
    const nameModal = document.createElement("section");
    nameModal.id = NAME_MODAL_ID;
    nameModal.setAttribute("role", "dialog");
    nameModal.setAttribute("aria-modal", "true");
    nameModal.setAttribute("aria-labelledby", "gg-chat-name-title");
    nameModal.innerHTML = `
      <div class="gg-chat-name-card">
        <section id="gg-chat-name-step" hidden>
          <h2 id="gg-chat-name-title">Welkom in de chat</h2>
          <p>Kies eerst een chatnaam. Andere chatgebruikers zien deze naam bij je berichten.</p>
          <label for="gg-chat-first-name">Chatnaam</label>
          <input class="gg-chat-input" id="gg-chat-first-name" type="text" maxlength="24" autocomplete="nickname" required placeholder="Kies een naam">
          <div class="gg-chat-rules-countdown" id="gg-chat-name-status" role="status" aria-live="polite"></div>
          <button class="gg-chat-button" id="gg-chat-name-save" type="button">Naam opslaan</button>
        </section>
        <section id="gg-chat-rules-step" hidden>
          <div class="gg-chat-rules-top">
            <svg viewBox="0 0 256 256" aria-hidden="true"><path d="M40 24 L108 82 L52 126 Z" fill="#ff520e"/><path d="M216 24 L148 82 L204 126 Z" fill="#ff520e"/><path d="M54 52 L90 82 L62 104 Z" fill="#2b2f36"/><path d="M202 52 L166 82 L194 104 Z" fill="#2b2f36"/><path d="M128 70C176 70 214 92 222 128 214 176 176 220 128 236 80 220 42 176 34 128 42 92 80 70 128 70Z" fill="#ff520e"/><path d="M34 128C50 132 86 140 106 168 112 176 118 182 128 182 138 182 144 176 150 168 170 140 206 132 222 128 214 176 176 220 128 236 80 220 42 176 34 128Z" fill="#fff6ee"/><g class="eo"><ellipse cx="94" cy="128" rx="9" ry="11" fill="#2b2f36"/><ellipse cx="162" cy="128" rx="9" ry="11" fill="#2b2f36"/><circle cx="97" cy="124" r="3" fill="#fff"/><circle cx="165" cy="124" r="3" fill="#fff"/></g><g class="eh" display="none"><path d="M84 132Q94 118 104 132M152 132Q162 118 172 132" fill="none" stroke="#2b2f36" stroke-width="6" stroke-linecap="round"/></g><path d="M116 190Q128 184 140 190 134 202 128 202 122 202 116 190Z" fill="#2b2f36"/><path d="M128 202V210M128 210Q118 218 110 212M128 210Q138 218 146 212" fill="none" stroke="#2b2f36" stroke-width="4" stroke-linecap="round"/></svg>
            <div>
              <h2 id="gg-chat-rules-title">Chatregels</h2>
              <p>Lees even voor je meepraat.</p>
            </div>
          </div>
          <ol class="gg-chat-rules-list" id="gg-chat-rules-copy"></ol>
          <div class="gg-chat-rules-foot">
            <div class="gg-chat-rules-countdown" id="gg-chat-rules-countdown" aria-live="polite"></div>
            <button class="gg-chat-button" id="gg-chat-rules-accept" type="button" disabled>Ik accepteer de regels</button>
          </div>
        </section>
      </div>
    `;
    const countingModal = document.createElement("div");
    countingModal.id = COUNTING_MODAL_ID;
    countingModal.setAttribute("role", "dialog");
    countingModal.setAttribute("aria-modal", "true");
    countingModal.setAttribute("aria-label", "Counting chat");
    countingModal.innerHTML = `
      <section class="gg-chat-card">
        <header class="gg-chat-head">
          <strong class="gg-chat-title">Counting · Chat</strong>
          <div class="gg-counting-score" aria-label="Huidige teller">
            <span class="gg-counting-score-label">TELLER</span>
            <span class="gg-counting-score-value" id="gg-counting-score">0</span>
          </div>
          <button class="gg-chat-close" id="gg-counting-close" type="button" aria-label="Counting sluiten"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg></button>
        </header>
        <div class="gg-chat-body">
          <div class="gg-counting-status" id="gg-counting-status" role="status" aria-live="polite">Verbinden met Counting…</div>
          <div class="gg-chat-messages" id="gg-counting-messages" aria-live="polite"><div class="gg-chat-empty">Berichten laden…</div></div>
          <form class="gg-chat-compose" id="gg-counting-form">
            <div class="gg-counting-input-row">
              <input class="gg-chat-input" id="gg-counting-input" maxlength="1000" autocomplete="off" placeholder="Typ een bericht of het volgende cijfer…" aria-label="Bericht of volgend cijfer">
              <button class="gg-chat-button" id="gg-counting-send" type="submit">Verstuur</button>
            </div>
          </form>
        </div>
      </section>
    `;
    const guessNumberModal = document.createElement("div");
    guessNumberModal.id = GUESS_NUMBER_MODAL_ID;
    guessNumberModal.setAttribute("role", "dialog");
    guessNumberModal.setAttribute("aria-modal", "true");
    guessNumberModal.setAttribute("aria-label", "Raad het getal");
    guessNumberModal.innerHTML = `
      <section class="gg-chat-card">
        <header class="gg-chat-head">
          <strong class="gg-chat-title">Raad het getal · Chat</strong>
          <div class="gg-counting-score" aria-label="Huidige ronde">
            <span class="gg-counting-score-label">RONDE</span>
            <span class="gg-counting-score-value" id="gg-guess-number-round">1</span>
          </div>
          <button class="gg-chat-close" id="gg-guess-number-close" type="button" aria-label="Raad het getal sluiten"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg></button>
        </header>
        <div class="gg-chat-body">
          <div class="gg-counting-status" id="gg-guess-number-status" role="status" aria-live="polite">Verbinden met het spel…</div>
          <div class="gg-chat-messages" id="gg-guess-number-messages" aria-live="polite"><div class="gg-chat-empty">Gokken laden…</div></div>
          <form class="gg-chat-compose" id="gg-guess-number-form">
            <div class="gg-counting-input-row">
              <input class="gg-chat-input" id="gg-guess-number-input" type="number" min="1" max="100" step="1" inputmode="numeric" autocomplete="off" placeholder="Raad een getal van 1 tot 100…" aria-label="Raad een getal van 1 tot 100" required>
              <button class="gg-chat-button" id="gg-guess-number-send" type="submit">Raad</button>
            </div>
          </form>
        </div>
      </section>
    `;
    const wordSnakeModal = document.createElement("div");
    wordSnakeModal.id = WORD_SNAKE_MODAL_ID;
    wordSnakeModal.setAttribute("role", "dialog");
    wordSnakeModal.setAttribute("aria-modal", "true");
    wordSnakeModal.setAttribute("aria-label", "Woordenslang");
    wordSnakeModal.innerHTML = `
      <section class="gg-chat-card">
        <header class="gg-chat-head">
          <strong class="gg-chat-title">Woordenslang · Chat</strong>
          <div class="gg-counting-score" aria-label="Aantal woorden">
            <span class="gg-counting-score-label">WOORDEN</span>
            <span class="gg-counting-score-value" id="gg-word-snake-count">0</span>
          </div>
          <button class="gg-chat-close" id="gg-word-snake-close" type="button" aria-label="Woordenslang sluiten"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg></button>
        </header>
        <div class="gg-chat-body">
          <div class="gg-counting-status" id="gg-word-snake-status" role="status" aria-live="polite">Verbinden met het spel…</div>
          <div class="gg-chat-messages" id="gg-word-snake-messages" aria-live="polite"><div class="gg-chat-empty">Woordketting laden…</div></div>
          <form class="gg-chat-compose" id="gg-word-snake-form">
            <div class="gg-counting-input-row">
              <input class="gg-chat-input" id="gg-word-snake-input" type="text" maxlength="24" autocomplete="off" placeholder="Typ een woord…" aria-label="Typ een woord" required>
              <button class="gg-chat-button" id="gg-word-snake-send" type="submit">Verstuur</button>
            </div>
          </form>
        </div>
      </section>
    `;
    modal.addEventListener("click", (event) => {
      if (event.target === modal || event.target.closest(".gg-chat-close")) closeChat();
    });
    countingModal.addEventListener("click", (event) => {
      if (event.target === countingModal || event.target.closest("#gg-counting-close"))
        closeCounting();
    });
    guessNumberModal.addEventListener("click", (event) => {
      if (event.target === guessNumberModal || event.target.closest("#gg-guess-number-close"))
        closeGuessNumber();
    });
    wordSnakeModal.addEventListener("click", (event) => {
      if (event.target === wordSnakeModal || event.target.closest("#gg-word-snake-close"))
        closeWordSnake();
    });
    modal.querySelector(".gg-chat-theme").addEventListener("click", toggleChatTheme);
    modal.querySelector(".gg-chat-settings-toggle").addEventListener("click", toggleChatSettings);
    modal.querySelector("#gg-chat-accent").addEventListener("change", (event) => {
      chatAccent = event.target.value;
      applyChatPreferences();
      saveChatPreferences({ accent: chatAccent });
    });
    modal.querySelector("#gg-chat-show-send").addEventListener("change", (event) => {
      showSendButton = event.target.checked;
      applyChatPreferences();
      saveChatPreferences({ showSendButton });
    });
    modal.querySelector("#gg-chat-hide-rules").addEventListener("change", (event) => {
      hideRulesForMe = event.target.checked;
      saveChatPreferences({ hideRulesForMe, hideRulesForMeUserId: currentUserId });
    });
    modal.querySelector("#gg-chat-hide-badge").addEventListener("change", updateBadgeVisibility);
    modal.querySelector("#gg-chat-verified-badge").addEventListener("change", updateVerifiedBadge);
    modal.addEventListener("click", (event) => {
      if (!event.target.closest(".gg-chat-topbar-menu")) {
        modal.querySelectorAll(".gg-chat-topbar-menu[open]").forEach((menu) => (menu.open = false));
      } else if (event.target.closest(".gg-chat-topbar-menu-panel button")) {
        modal.querySelectorAll(".gg-chat-topbar-menu[open]").forEach((menu) => (menu.open = false));
      }
      if (
        !event.target.closest(".gg-chat-settings-panel") &&
        !event.target.closest(".gg-chat-settings-toggle")
      ) {
        setChatSettingsOpen(false);
      }
    });
    modal.querySelector(".gg-chat-fullscreen").addEventListener("click", toggleChatFullscreen);
    modal.querySelectorAll("[data-auth-provider]").forEach((button) => {
      button.addEventListener("click", () => oauthLogin(button.dataset.authProvider));
    });
    modal.querySelector("#gg-chat-logout").addEventListener("click", logout);
    modal.querySelector("#gg-chat-block-logout").addEventListener("click", logout);
    modal.querySelector("#gg-chat-counting-open").addEventListener("click", openCounting);
    countingModal.querySelector("#gg-counting-form").addEventListener("submit", submitCounting);
    modal.querySelector("#gg-chat-guess-number-open").addEventListener("click", openGuessNumber);
    guessNumberModal
      .querySelector("#gg-guess-number-form")
      .addEventListener("submit", submitGuessNumber);
    modal.querySelector("#gg-chat-word-snake-open").addEventListener("click", openWordSnake);
    wordSnakeModal.querySelector("#gg-word-snake-form").addEventListener("submit", submitWordSnake);
    modal.querySelector("#gg-chat-open-my-profile").addEventListener("click", () => {
      setChatSettingsOpen(false);
      if (currentUserId) openChatProfile(currentUserId);
    });
    modal
      .querySelector("#gg-chat-reply-cancel")
      .addEventListener("click", () => setReplyTarget(null));
    modal.querySelector("#gg-chat-room").addEventListener("change", () => {
      currentRoom = modal.querySelector("#gg-chat-room").value;
      setReplyTarget(null);
      updateConnectionControls();
      if (joined) {
        connect();
        // Als naar counting-ruimte geswitcht, open meteen de counting-modal
        if (currentRoom === COUNTING_ROOM) openCounting();
      }
    });
    modal.querySelector("#gg-chat-owner-back").addEventListener("click", closeOwnerSettings);
    initAdminNav(modal);
      modal.querySelector("#gg-chat-open-themes").addEventListener("click", openOwnerThemes);
      modal.querySelector("#gg-chat-owner-themes-back").addEventListener("click", closeOwnerThemes);
      modal.querySelector("#gg-chat-owner-theme-form").addEventListener("submit", submitOwnerTheme);
      modal.querySelector("#gg-chat-theme-reset").addEventListener("click", resetOwnerThemeForm);
      modal.querySelector("#gg-chat-theme-list").addEventListener("click", handleOwnerThemeAction);
    modal.querySelector("#gg-chat-owner-search").addEventListener("input", filterOwnerUsers);
    modal.querySelector("#gg-chat-bot-profile-list").addEventListener("submit", saveBotProfile);
    modal.querySelector("#gg-chat-open-mutes").addEventListener("click", openOwnerMutes);
    modal.querySelector("#gg-chat-mutes-back").addEventListener("click", closeOwnerMutes);
    modal.querySelector("#gg-chat-mutes-search").addEventListener("input", filterOwnerMutes);
    modal.querySelector("#gg-chat-blocked-word-form").addEventListener("submit", addBlockedWord);
    modal.querySelector("#gg-chat-day-refresh").addEventListener("click", loadDayOverview);
    modal.querySelector("#gg-chat-day-input").addEventListener("change", loadDayOverview);
    modal.querySelector("#gg-chat-role-order-open").addEventListener("click", () => {
      const box = document.getElementById("gg-chat-role-order-box");
      box.hidden = !box.hidden;
      if (!box.hidden) buildRoleOrderBox();
    });
    modal.querySelector("#gg-chat-whitelist-form").addEventListener("submit", addWhitelistWord);
    modal.querySelector("#gg-chat-blocked-words-back").addEventListener("click", closeChat);
    modal.querySelector("#gg-chat-open-roles").addEventListener("click", openOwnerRoles);
    modal.querySelector("#gg-chat-roles-back").addEventListener("click", closeOwnerRoles);
    modal.querySelector("#gg-chat-role-form").addEventListener("submit", saveCustomRole);
    modal.querySelector("#gg-chat-owner-role-form").addEventListener("submit", saveOwnerRoleBadge);
    modal.querySelector("#gg-chat-role-reset").addEventListener("click", resetCustomRoleForm);
    modal.querySelector("#gg-chat-room-form").addEventListener("submit", createCustomRoom);
    modal.querySelector("#gg-chat-custom-emoji-form").addEventListener("submit", uploadCustomEmoji);
    modal.querySelector("#gg-chat-badge-role").addEventListener("change", updateBadgeRole);
    const messageSearch = modal.querySelector("#gg-chat-message-search");
    messageSearch.addEventListener("input", () => renderMessages(currentMessages));
    const messageList = modal.querySelector("#gg-chat-messages");
    messageList.addEventListener("scroll", updateJumpToLatestVisibility, { passive: true });
    modal.querySelector("#gg-chat-jump-latest").addEventListener("click", () => {
      messageList.scrollTo({ top: messageList.scrollHeight, behavior: "smooth" });
    });
    const messageInput = modal.querySelector("#gg-chat-content");
    messageInput.addEventListener("input", updateMentionMenu);
    messageInput.addEventListener("input", updateEmojiSuggestions);
    const composeEmojiToggle = modal.querySelector("#gg-chat-emoji-toggle");
    const composeEmojiPicker = modal.querySelector("#gg-chat-emoji-picker");
    composeEmojiToggle.addEventListener("mousedown", (event) => event.preventDefault());
    composeEmojiToggle.addEventListener("click", () => {
      const opening = composeEmojiPicker.hidden;
      composeEmojiSelection = {
        start: messageInput.selectionStart ?? messageInput.value.length,
        end: messageInput.selectionEnd ?? messageInput.value.length,
      };
      setMentionMenuOpen(false);
      setEmojiSuggestionsOpen(false);
      if (opening && !composeEmojiPicker.childElementCount) {
        composeEmojiPicker.appendChild(createEmojiChooser(insertComposeEmoji, true));
      }
      composeEmojiPicker.hidden = !opening;
      composeEmojiToggle.setAttribute("aria-expanded", String(opening));
      if (opening) composeEmojiPicker.querySelector(".gg-chat-emoji-search").focus();
    });
    composeEmojiPicker.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      composeEmojiPicker.hidden = true;
      composeEmojiToggle.setAttribute("aria-expanded", "false");
      composeEmojiToggle.focus();
    });
    messageInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setMentionMenuOpen(false);
        setEmojiSuggestionsOpen(false);
        composeEmojiPicker.hidden = true;
        composeEmojiToggle.setAttribute("aria-expanded", "false");
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (moveEmojiSuggestionSelection(event.key === "ArrowDown" ? 1 : -1)) {
          event.preventDefault();
          return;
        }
      }
      if (event.key === "Tab" && !document.getElementById("gg-chat-emoji-suggestions").hidden) {
        if (selectEmojiSuggestion()) event.preventDefault();
        return;
      }
      if (
        event.key === "Enter" &&
        !event.shiftKey &&
        !document.getElementById("gg-chat-mention-menu").hidden
      ) {
        const firstOption = document.querySelector("#gg-chat-mention-menu .gg-chat-mention-option");
        if (firstOption) {
          event.preventDefault();
          firstOption.click();
        }
      } else if (event.key === "Enter" && !event.shiftKey && selectEmojiSuggestion()) {
        event.preventDefault();
      }
    });
    modal.querySelector("#gg-chat-form").addEventListener("submit", (event) => {
      event.preventDefault();
      lastTypingSent = 0;
      sendMessage();
    });
    modal.querySelector("#gg-chat-content").addEventListener("input", (event) => {
      const value = event.target.value;
      if (!value.trim() || value.startsWith("!") || typingUnavailable || !joined) return;
      if (Date.now() - lastTypingSent < 2500) return;
      lastTypingSent = Date.now();
      chatCall("typing", { room: currentRoom }).catch(() => {
        typingUnavailable = true;
      });
    });
    modal.querySelector("#gg-chat-command-help").addEventListener("click", (event) => {
      const close = event.target.closest("[data-command-help-close]");
      if (close) {
        hideBotCommandHelp();
        return;
      }
      const commandButton = event.target.closest("[data-command-example]");
      if (!commandButton) return;
      const input = document.getElementById("gg-chat-content");
      input.value = commandButton.dataset.commandExample;
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      hideBotCommandHelp();
    });
    modal.querySelector("#gg-chat-form").addEventListener("click", (event) => {
      if (!event.target.closest("#gg-chat-mention-menu")) setMentionMenuOpen(false);
      if (!event.target.closest("#gg-chat-emoji-suggestions")) setEmojiSuggestionsOpen(false);
      if (
        !event.target.closest("#gg-chat-emoji-picker") &&
        !event.target.closest("#gg-chat-emoji-toggle")
      ) {
        composeEmojiPicker.hidden = true;
        composeEmojiToggle.setAttribute("aria-expanded", "false");
      }
    });
    document.body.appendChild(modal);
    document.body.appendChild(nameModal);
    document.body.appendChild(countingModal);
    document.body.appendChild(guessNumberModal);
    document.body.appendChild(wordSnakeModal);
    const presence = modal.querySelector("#gg-chat-presence");
    presence.addEventListener("mouseenter", () => void refreshPresenceUsers());
    presence.addEventListener("focus", () => void refreshPresenceUsers());
    presence.addEventListener("click", () => void refreshPresenceUsers());
    ensureProfileModal();
    nameModal.addEventListener("click", (event) => {
      if (event.target === nameModal) closeNamePicker();
    });
    nameModal.querySelector("#gg-chat-name-save").addEventListener("click", saveFirstChatName);
    nameModal.querySelector("#gg-chat-rules-accept").addEventListener("click", acceptChatRules);
    modal.querySelector("#gg-chat-rules-save").addEventListener("click", saveChatRules);
    updateFullscreenButton();
    applyChatTheme();
    applyChatPreferences();
  }

  function chatCall(action, values = {}) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ target: "yalsify-chat", action, ...values }, (response) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (!response || response.error)
          reject(new Error(response?.error || "Geen antwoord van de chatserver."));
        else resolve(rossifyBots(action, response.data));
      });
    });
  }

  // Alle bots heten Rossi en hebben zijn profielfoto en banner.
  function rossifyBots(action, data) {
    if (action === "owner-bot-profiles" || action === "owner-save-bot-profile") return data;
    const avatar = chrome.runtime.getURL("rossi-avatar.png");
    const banner = chrome.runtime.getURL("rossi-banner.png");
    if (action === "bot-profile-get" && data && typeof data === "object") {
      return { ...data, nickname: "Rossi", avatar_url: avatar, banner_url: banner };
    }
    const walk = (value, depth) => {
      if (!value || typeof value !== "object" || depth > 6) return;
      if (Array.isArray(value)) {
        value.forEach((item) => walk(item, depth + 1));
        return;
      }
      const looksLikeBot =
        !value.user_id && typeof value.nickname === "string" && /(^|\s)(bot|systeem)|bot$/i.test(value.nickname.trim());
      if ((typeof value.bot_key === "string" && value.bot_key) || looksLikeBot) {
        value.nickname = "Rossi";
        value.avatar_url = avatar;
      }
      Object.values(value).forEach((item) => walk(item, depth + 1));
    };
    walk(data, 0);
    return data;
  }

  function ensureProfileModal() {
    if (profileModal) return profileModal;
    profileModal = document.createElement("div");
    profileModal.id = "gg-chat-profile";
    profileModal.setAttribute("role", "dialog");
    profileModal.setAttribute("aria-modal", "true");
    profileModal.setAttribute("aria-label", "Chatprofiel");
    profileModal.innerHTML = `
      <article class="gg-chat-profile-card">
        <div class="gg-chat-profile-banner-placeholder" id="gg-chat-profile-banner-area"></div>
        <div class="gg-chat-profile-inner">
          <button class="gg-chat-profile-close" type="button" aria-label="Profiel sluiten">&times;</button>
          <div class="gg-chat-profile-content"></div>
        </div>
      </article>`;
    profileModal.addEventListener("click", (event) => {
      if (event.target === profileModal || event.target.closest(".gg-chat-profile-close")) {
        clearSelectedAvatarPreview();
        profileModal.classList.remove("open");
      }
    });
    profileModal.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        clearSelectedAvatarPreview();
        profileModal.classList.remove("open");
      }
    });
    document.body.appendChild(profileModal);
    return profileModal;
  }

  function renderProfileBanner(dialog, bannerUrl) {
    const bannerArea = dialog.querySelector("#gg-chat-profile-banner-area");
    if (!bannerArea) return;
    if (typeof bannerUrl === "string" && bannerUrl) {
      const image = document.createElement("img");
      image.className = "gg-chat-profile-banner";
      image.id = "gg-chat-profile-banner-area";
      image.src = bannerUrl;
      image.alt = "";
      image.addEventListener(
        "error",
        () => {
          if (!image.isConnected) return;
          const placeholder = document.createElement("div");
          placeholder.className = "gg-chat-profile-banner-placeholder";
          placeholder.id = "gg-chat-profile-banner-area";
          image.replaceWith(placeholder);
        },
        { once: true }
      );
      bannerArea.replaceWith(image);
      dialog.querySelector(".gg-chat-profile-inner")?.classList.add("has-banner");
      return;
    }
    const placeholder = document.createElement("div");
    placeholder.className = "gg-chat-profile-banner-placeholder";
    placeholder.id = "gg-chat-profile-banner-area";
    bannerArea.replaceWith(placeholder);
    dialog.querySelector(".gg-chat-profile-inner")?.classList.remove("has-banner");
  }

  async function openChatProfile(userId) {
    if (typeof userId !== "string" || !userId) return;
    clearSelectedAvatarPreview();
    const dialog = ensureProfileModal();
    dialog.querySelector(".gg-chat-profile-card")?.classList.remove("is-editing");
    const content = dialog.querySelector(".gg-chat-profile-content");
    content.textContent = "Profiel laden…";
    dialog.classList.add("open");
    try {
      const profile = await chatCall("profile-get", { userId });
      if (
        profile?.user_id === currentUserId &&
        typeof profile.nickname === "string" &&
        profile.nickname &&
        profile.nickname !== "Gebruiker"
      ) {
        accountNickname = profile.nickname;
        nickname = profile.nickname;
        const nicknameInput = document.getElementById("gg-chat-nickname");
        if (nicknameInput) nicknameInput.value = profile.nickname;
      }

      if (profile?.user_id === currentUserId) {
        currentAvatarUrl = typeof profile.avatar_url === "string" ? profile.avatar_url : "";
      }
      let positions = {};
      try {
        const rows = await chatCall("role-positions");
        (Array.isArray(rows) ? rows : []).forEach((row) => { positions[row.role_id] = Number(row.role_position ?? row.position); });
      } catch (_error) {
        positions = {};
      }
      const orderedRoles = (Array.isArray(profile?.roles) ? [...profile.roles] : []).sort((a, b) => {
        const pa = positions[a.role_id] ?? 100000;
        const pb = positions[b.role_id] ?? 100000;
        return pa - pb || String(a.name || "").localeCompare(String(b.name || ""));
      });
      if (profile) profile.roles = orderedRoles;
      let topBadge = null;
      if (profile?.is_owner) {
        topBadge = profile.owner_badge || { badge_label: "OWNER", badge_color: "#9a651c" };
      } else if (orderedRoles.length) {
        topBadge = orderedRoles[0];
      } else if (profile?.is_admin && profile.admin_badge?.badge_label) {
        topBadge = profile.admin_badge;
      } else if (profile?.is_moderator && profile.moderator_badge?.badge_label) {
        topBadge = profile.moderator_badge;
      }
      const color = /^#[0-9a-f]{6}$/i.test(topBadge?.badge_color || "")
        ? topBadge.badge_color
        : /^#[0-9a-f]{6}$/i.test(profile?.profile_color || "")
          ? profile.profile_color
          : "#ff520e";
      const backgroundColor = /^#[0-9a-f]{6}$/i.test(profile?.profile_background_color || "")
        ? profile.profile_background_color
        : "#ffffff";
      const card = dialog.querySelector(".gg-chat-profile-card");
      const fontFamily = Object.hasOwn(PROFILE_FONT_FAMILIES, profile?.font_family)
        ? profile.font_family
        : "system";
      const isDarkProfile = getContrastTextColor(backgroundColor) === "#fff";
      card.style.setProperty("--profile-color", color);
      card.style.setProperty("--profile-background", backgroundColor);
      card.style.setProperty("--profile-text", getContrastTextColor(backgroundColor));
      card.style.setProperty(
        "--profile-muted",
        isDarkProfile ? "rgba(255,255,255,.76)" : "#5f6875"
      );
      card.style.setProperty(
        "--profile-section-background",
        isDarkProfile ? "rgba(0,0,0,.16)" : "rgba(255,255,255,.58)"
      );
      card.style.setProperty(
        "--profile-section-border",
        isDarkProfile ? "rgba(255,255,255,.2)" : "rgba(17,24,39,.12)"
      );
      card.style.setProperty(
        "--profile-role-background",
        isDarkProfile ? "rgba(255,255,255,.14)" : "rgba(255,255,255,.82)"
      );
      card.style.setProperty("--profile-action-text", getContrastTextColor(color));
      card.style.setProperty("--profile-font", PROFILE_FONT_FAMILIES[fontFamily]);

      renderProfileBanner(dialog, profile.banner_url);
      const fragment = document.createDocumentFragment();
      const identity = document.createElement("div");
      identity.className = "gg-chat-profile-identity";
      const avatar = profile.avatar_url
        ? document.createElement("img")
        : document.createElement("div");
      avatar.className = "gg-chat-profile-avatar";
      if (profile.avatar_url) {
        avatar.src = profile.avatar_url;
        avatar.alt = "";
        avatar.addEventListener(
          "error",
          () => {
            const fallback = document.createElement("div");
            fallback.className = "gg-chat-profile-avatar";
            fallback.textContent = getNameInitials(profile.nickname || "Gebruiker");
            setAvatarColor(fallback, profile.nickname);
            avatar.replaceWith(fallback);
          },
          { once: true }
        );
      } else {
        avatar.textContent = getNameInitials(profile.nickname || "Gebruiker");
        setAvatarColor(avatar, profile.nickname);
      }
      identity.appendChild(avatar);
      const identityCopy = document.createElement("div");
      identityCopy.className = "gg-chat-profile-identity-copy";
      const name = document.createElement("h2");
      name.className = "gg-chat-profile-name";
      name.textContent = profile.nickname || "Gebruiker";
      identityCopy.appendChild(name);
      if (topBadge && topBadge.badge_label) {
        const topRole = document.createElement("span");
        topRole.className = "gg-chat-profile-role";
        topRole.style.alignSelf = "flex-start";
        applyCustomRoleBadgeStyle(topRole, topBadge, true);
        identityCopy.appendChild(topRole);
      }
      const status = document.createElement("div");
      status.className = "gg-chat-profile-status";
      status.textContent = profile.status || "";
      identityCopy.appendChild(status);
      if (profile.bio) {
        const bio = document.createElement("p");
        bio.className = "gg-chat-profile-bio";
        bio.textContent = profile.bio;
        identityCopy.appendChild(bio);
      }
      identity.appendChild(identityCopy);
      fragment.appendChild(identity);

      const rolesSection = document.createElement("section");
      rolesSection.className = "gg-chat-profile-section";
      const rolesTitle = document.createElement("h3");
      rolesTitle.textContent = "Rollen";
      const roleList = document.createElement("div");
      roleList.className = "gg-chat-profile-roles";
      const builtInRoles = [];
      if (profile.is_owner) {
        const role = document.createElement("span");
        role.className = "gg-chat-profile-role";
        applyCustomRoleBadgeStyle(role, profile.owner_badge || { badge_label: "OWNER", badge_color: "#9a651c" }, true);
        roleList.appendChild(role);
      }
      if (profile.is_admin) builtInRoles.push(["Admin", profile.admin_badge]);
      if (profile.is_moderator) builtInRoles.push(["Moderator", profile.moderator_badge]);
      builtInRoles.forEach(([roleName, badge]) => {
        const role = document.createElement("span");
        role.className = "gg-chat-profile-role";
        if (badge && badge.badge_label) applyCustomRoleBadgeStyle(role, badge, true);
        else role.textContent = roleName;
        roleList.appendChild(role);
      });
      (Array.isArray(profile.roles) ? profile.roles : []).forEach((roleData) => {
        const role = document.createElement("span");
        role.className = "gg-chat-profile-role";
        applyCustomRoleBadgeStyle(role, roleData, true);
        roleList.appendChild(role);
      });
      rolesSection.append(rolesTitle, roleList);
      fragment.appendChild(rolesSection);

      if (profile.user_id === currentUserId) {
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "gg-chat-profile-save";
        editButton.textContent = "Profiel aanpassen";
        editButton.addEventListener("click", () => showProfileEditor(profile));
        fragment.appendChild(editButton);
      }

      if (isOwner && profile.user_id !== currentUserId && !profile.is_owner) {
        const assignmentSection = document.createElement("section");
        assignmentSection.className = "gg-chat-profile-section";
        const assignmentTitle = document.createElement("h3");
        assignmentTitle.textContent = "Rollen beheren";
        const assignmentForm = document.createElement("form");
        assignmentForm.className = "gg-chat-profile-edit";
        const choices = document.createElement("div");
        choices.className = "gg-chat-profile-role-list";
        const roleStatus = document.createElement("div");
        roleStatus.className = "gg-chat-profile-message";
        roleStatus.setAttribute("role", "status");
        roleStatus.setAttribute("aria-live", "polite");
        try {
          const allRoles = await chatCall("owner-custom-roles");
          const assigned = new Set(
            (Array.isArray(profile.roles) ? profile.roles : []).map((roleData) => roleData.role_id)
          );
          if (Array.isArray(allRoles))
            allRoles.forEach((roleData) => {
              const label = document.createElement("label");
              const checkbox = document.createElement("input");
              checkbox.type = "checkbox";
              checkbox.value = roleData.role_id;
              checkbox.checked = assigned.has(roleData.role_id);
              const roleName = document.createElement("span");
              roleName.textContent = roleData.name || roleData.badge_label || "Rol";
              label.append(checkbox, roleName);
              choices.appendChild(label);
            });
          if (!choices.childElementCount) roleStatus.textContent = "Er zijn nog geen eigen rollen.";
          else {
            const saveRoles = document.createElement("button");
            saveRoles.className = "gg-chat-profile-save";
            saveRoles.type = "submit";
            saveRoles.textContent = "Rollen opslaan";
            assignmentForm.appendChild(saveRoles);
            assignmentForm.addEventListener("submit", async (event) => {
              event.preventDefault();
              saveRoles.disabled = true;
              roleStatus.textContent = "Opslaan…";
              try {
                await chatCall("owner-set-user-custom-roles", {
                  userId: profile.user_id,
                  roleIds: Array.from(
                    choices.querySelectorAll("input:checked"),
                    (input) => input.value
                  ),
                });
                roleStatus.textContent = "Rollen opgeslagen.";
                await openChatProfile(profile.user_id);
                await refreshMessages();
              } catch (error) {
                roleStatus.textContent = `Opslaan mislukt: ${error.message}`;
                saveRoles.disabled = false;
              }
            });
          }
        } catch (error) {
          roleStatus.textContent = `Rollen laden mislukt: ${error.message}`;
        }
        assignmentForm.prepend(choices);
        assignmentForm.appendChild(roleStatus);
        assignmentSection.append(assignmentTitle, assignmentForm);
        fragment.appendChild(assignmentSection);
      }
      content.replaceChildren(fragment);
    } catch (error) {
      content.textContent = `Profiel laden mislukt: ${error.message}`;
    }
  }

  async function openBotChatProfile(botKey) {
    if (!["system", "counting"].includes(botKey)) return;
    const dialog = ensureProfileModal();
    const content = dialog.querySelector(".gg-chat-profile-content");
    const card = dialog.querySelector(".gg-chat-profile-card");
    card.classList.remove("is-editing");
    card.style.setProperty("--profile-color", "#ff520e");
    card.style.setProperty("--profile-background", "#ffffff");
    card.style.setProperty("--profile-text", "#202938");
    card.style.setProperty("--profile-muted", "#5f6875");
    card.style.setProperty("--profile-section-background", "rgba(255,255,255,.58)");
    card.style.setProperty("--profile-section-border", "rgba(17,24,39,.12)");
    card.style.setProperty("--profile-role-background", "rgba(255,255,255,.82)");
    card.style.setProperty("--profile-action-text", "#fff");
    card.style.setProperty("--profile-font", PROFILE_FONT_FAMILIES.system);
    content.textContent = "Botprofiel laden…";
    dialog.classList.add("open");
    try {
      const profile = await chatCall("bot-profile-get", { botKey });
      renderProfileBanner(dialog, profile.banner_url);
      const identity = document.createElement("div");
      identity.className = "gg-chat-profile-identity";
      const avatar = profile.avatar_url
        ? document.createElement("img")
        : document.createElement("div");
      avatar.className = "gg-chat-profile-avatar";
      if (profile.avatar_url) {
        avatar.src = profile.avatar_url;
        avatar.alt = "";
        avatar.addEventListener(
          "error",
          () => {
            const fallback = document.createElement("div");
            fallback.className = "gg-chat-profile-avatar";
            fallback.textContent = getNameInitials(profile.nickname || "Bot");
            setAvatarColor(fallback, profile.nickname || "Bot");
            avatar.replaceWith(fallback);
          },
          { once: true }
        );
      } else {
        avatar.textContent = getNameInitials(profile.nickname || "Bot");
        setAvatarColor(avatar, profile.nickname || "Bot");
      }
      const identityCopy = document.createElement("div");
      identityCopy.className = "gg-chat-profile-identity-copy";
      const name = document.createElement("h2");
      name.className = "gg-chat-profile-name";
      name.textContent = profile.nickname || "Bot";
      const description = document.createElement("div");
      description.className = "gg-chat-profile-status";
      description.textContent = "Chatbot";
      identityCopy.append(name, description);
      identity.append(avatar, identityCopy);
      content.replaceChildren(identity);
    } catch (error) {
      content.textContent = `Botprofiel laden mislukt: ${error.message}`;
    }
  }

  function openMessageProfile(message) {
    if (message?.bot_key) openBotChatProfile(message.bot_key);
    else openChatProfile(message?.user_id);
  }

  function showProfileEditor(profile) {
    if (profile?.user_id !== currentUserId) return;
    const content = profileModal?.querySelector(".gg-chat-profile-content");
    if (!content) return;
    clearSelectedAvatarPreview();
    profileModal.querySelector(".gg-chat-profile-card")?.classList.add("is-editing");
    content.replaceChildren();
    const section = document.createElement("section");
    section.className = "gg-chat-profile-section";
    const title = document.createElement("h3");
    title.textContent = "Profiel aanpassen";
    const form = document.createElement("form");
    form.className = "gg-chat-profile-edit";
    form.innerHTML = `
      <h4 class="gg-chat-profile-setting-heading">
        <span class="gg-chat-profile-setting-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M5 21a7 7 0 0 1 14 0"></path></svg></span>
        Profiel
      </h4>
      <p class="gg-chat-profile-edit-intro">Pas aan hoe anderen jou zien en herkennen in de chat.</p>
      <div class="gg-chat-profile-edit-fields">
        <label>Chatnaam<input id="gg-chat-profile-name-input" name="name" type="text" maxlength="24" autocomplete="nickname" required><small>Deze naam zien anderen in de chat. Maximaal 24 tekens.</small></label>
        <p class="gg-chat-profile-status-notice" id="gg-chat-profile-name-lock" hidden>Naam wijzigen is door een beheerder geblokkeerd.</p>
        <label>Status<input name="status" type="text" maxlength="48" placeholder="Bijvoorbeeld: aan het studeren"><small>Een korte boodschap bij je naam. Maximaal 48 tekens.</small></label>
        <p class="gg-chat-profile-status-notice" id="gg-chat-profile-status-lock" hidden>Een beheerder heeft wijzigen van je status geblokkeerd.</p>
        <label class="gg-chat-profile-bio-field">Bio<textarea name="bio" maxlength="500" rows="4" placeholder="Vertel iets over jezelf"></textarea><small>Maximaal 500 tekens.</small></label>
      </div>
      <div class="gg-chat-profile-edit-appearance">
        <h4 class="gg-chat-profile-setting-heading">
          <span class="gg-chat-profile-setting-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.8 1.8 0 0 1 1.4-3h1.2A3.7 3.7 0 0 0 21 11c0-4.4-4-8-9-8Z"></path><circle cx="7.5" cy="11" r="1"></circle><circle cx="10" cy="7.5" r="1"></circle><circle cx="15" cy="8" r="1"></circle></svg></span>
          Uiterlijk
        </h4>
        <p>Kies de kleuren en het lettertype van je profielkaart.</p>
        <div class="gg-chat-profile-edit-fields">
          <label>Lettertype<select name="fontFamily">
            <option value="system">Systeemstandaard</option>
            <option value="arial">Arial</option>
            <option value="georgia">Georgia</option>
            <option value="verdana">Verdana</option>
            <option value="trebuchet">Trebuchet MS</option>
            <option value="monospace">Monospace</option>
          </select></label>
          <label>Hoofdkleur<input name="color" type="color"><small>Accentkleur voor je profiel.</small></label>
          <label>Achtergrondkleur<input name="backgroundColor" type="color"><small>Achtergrond van je profielkaart.</small></label>
        </div>
      </div>
      <div class="gg-chat-profile-photo">
        <strong class="gg-chat-profile-setting-heading">
          <span class="gg-chat-profile-setting-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"></rect><circle cx="9" cy="10" r="2"></circle><path d="m21 15-5-5L5 20"></path></svg></span>
          Profielfoto
        </strong>
        <div class="gg-chat-profile-photo-preview gg-chat-avatar-fallback" id="gg-chat-avatar-preview" role="img" aria-label="Profielfoto"></div>
        <label>Kies een afbeelding (PNG, JPG, GIF of WebP)
          <input id="gg-chat-avatar-file" type="file" accept="image/png,image/jpeg,image/gif,image/webp">
        </label>
        <p class="gg-chat-profile-status-notice" id="gg-chat-profile-avatar-lock" hidden>Een beheerder heeft profielfoto instellen geblokkeerd.</p>
        <button class="gg-chat-mod" id="gg-chat-save-avatar" type="button">Foto uploaden</button>
        <div class="gg-chat-profile-status-notice" id="gg-chat-avatar-status" role="status" aria-live="polite"></div>
      </div>
      <div class="gg-chat-profile-banner-section" id="gg-chat-banner-section" hidden>
        <strong class="gg-chat-profile-setting-heading">
          <span class="gg-chat-profile-setting-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"></rect><circle cx="8.5" cy="9" r="1.5"></circle><path d="m21 15-5-5-8 8"></path></svg></span>
          Profielbanner
        </strong>
        <p class="gg-chat-profile-banner-note">Banner is alleen voor boosters.</p>
        <img class="gg-chat-profile-banner-preview" id="gg-chat-banner-preview" alt="Banner voorvertoning" hidden>
        <div class="gg-chat-profile-banner-actions">
          <label>Kies een afbeelding (PNG, JPG, GIF of WebP)
            <input id="gg-chat-banner-file" type="file" accept="image/png,image/jpeg,image/gif,image/webp">
          </label>
          <button class="gg-chat-mod" id="gg-chat-save-banner" type="button">Banner uploaden</button>
          <button class="gg-chat-mod" id="gg-chat-delete-banner" type="button">Banner verwijderen</button>
        </div>
        <div class="gg-chat-profile-status-notice" id="gg-chat-banner-status" role="status" aria-live="polite"></div>
      </div>
      <div class="gg-chat-profile-edit-actions">
        <div class="gg-chat-profile-message" role="status" aria-live="polite"></div>
        <button class="gg-chat-mod" id="gg-chat-profile-cancel" type="button">Annuleren</button>
        <button class="gg-chat-profile-save" type="submit">Opslaan</button>
      </div>`;
    const nameInput = form.elements.name;
    nameInput.value =
      accountNickname || (profile.nickname === "Gebruiker" ? "" : profile.nickname || "");
    nameInput.disabled = !canChangeNickname;
    form.querySelector("#gg-chat-profile-name-lock").hidden = canChangeNickname;
    form.elements.status.value = profile.status || "";
    form.elements.status.disabled = !canSetStatus;
    form.querySelector("#gg-chat-profile-status-lock").hidden = canSetStatus;
    form.elements.bio.value = profile.bio || "";
    form.elements.color.value = profile.profile_color || "#ff520e";
    form.elements.backgroundColor.value = profile.profile_background_color || "#ffffff";
    form.elements.fontFamily.value = Object.hasOwn(PROFILE_FONT_FAMILIES, profile.font_family)
      ? profile.font_family
      : "system";
    form.querySelector("#gg-chat-save-avatar").disabled = !canSetAvatar;
    form.querySelector("#gg-chat-avatar-file").disabled = !canSetAvatar;
    form.querySelector("#gg-chat-profile-avatar-lock").hidden = canSetAvatar;
    form.querySelector("#gg-chat-save-avatar").addEventListener("click", uploadProfilePhoto);
    nameInput.addEventListener("input", updateAvatarPreview);
    form
      .querySelector("#gg-chat-avatar-file")
      .addEventListener("change", updateSelectedAvatarPreview);
    form
      .querySelector("#gg-chat-profile-cancel")
      .addEventListener("click", () => openChatProfile(currentUserId));

    // Banner section: only visible for owners and mods with the banner permission
    const bannerSection = form.querySelector("#gg-chat-banner-section");
    if (canUploadBanner) {
      bannerSection.hidden = false;
      // Show current banner preview if the user already has one
      const bannerPreview = form.querySelector("#gg-chat-banner-preview");
      if (typeof profile.banner_url === "string" && profile.banner_url) {
        bannerPreview.src = profile.banner_url;
        bannerPreview.hidden = false;
      }
      form.querySelector("#gg-chat-save-banner").addEventListener("click", async () => {
        const fileInput = form.querySelector("#gg-chat-banner-file");
        const statusEl = form.querySelector("#gg-chat-banner-status");
        const file = fileInput.files?.[0];
        if (!file) {
          statusEl.textContent = "Kies eerst een afbeelding.";
          return;
        }
        const btn = form.querySelector("#gg-chat-save-banner");
        btn.disabled = true;
        statusEl.textContent = "Banner uploaden…";
        try {
          const dataBase64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error("Bestand kon niet worden gelezen."));
            reader.onload = () => {
              const b64 = reader.result.split(",")[1];
              if (!b64) reject(new Error("Ongeldig bestandsformaat."));
              else resolve(b64);
            };
            reader.readAsDataURL(file);
          });
          const result = await chatCall("upload-banner", { mimeType: file.type, dataBase64 });
          bannerPreview.src = result.banner_url;
          bannerPreview.hidden = false;
          fileInput.value = "";
          statusEl.textContent = result.cleanup_warning || "Banner opgeslagen.";
          renderProfileBanner(profileModal, result.banner_url);
        } catch (error) {
          statusEl.textContent = `Uploaden mislukt: ${error.message}`;
        } finally {
          btn.disabled = false;
        }
      });
      form.querySelector("#gg-chat-delete-banner").addEventListener("click", async () => {
        const statusEl = form.querySelector("#gg-chat-banner-status");
        const btn = form.querySelector("#gg-chat-delete-banner");
        btn.disabled = true;
        statusEl.textContent = "Banner verwijderen…";
        try {
          await chatCall("delete-banner");
          bannerPreview.hidden = true;
          bannerPreview.src = "";
          statusEl.textContent = "Banner verwijderd.";
          renderProfileBanner(profileModal, "");
        } catch (error) {
          statusEl.textContent = `Verwijderen mislukt: ${error.message}`;
        } finally {
          btn.disabled = false;
        }
      });
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const saveButton = form.querySelector('[type="submit"]');
      const message = form.querySelector(".gg-chat-profile-message");
      const newName = canChangeNickname ? nameInput.value.replace(/\s+/g, "") : nameInput.value.trim();
      const savedName =
        accountNickname || (profile.nickname === "Gebruiker" ? "" : profile.nickname || "");
      if (!newName || newName.length > 24) {
        message.textContent = "Je naam moet 1 tot 24 tekens lang zijn.";
        return;
      }
      if (!canChangeNickname && newName !== savedName) {
        message.textContent = "Een beheerder heeft wijzigen van je chatnaam geblokkeerd.";
        return;
      }
      saveButton.disabled = true;
      message.textContent = "Wijzigingen opslaan…";
      let nameSaved = false;
      try {
        if (newName !== savedName) {
          await chatCall("save-name", { nickname: newName });
          accountNickname = newName;
          nickname = newName;
          document.getElementById("gg-chat-nickname").value = newName;
          nameSaved = true;
        } else if (newName !== accountNickname) {
          accountNickname = newName;
          nickname = newName;
          document.getElementById("gg-chat-nickname").value = newName;
        }
        await chatCall("profile-save", {
          status: form.elements.status.value,
          bio: form.elements.bio.value,
          profileColor: form.elements.color.value,
          profileBackgroundColor: form.elements.backgroundColor.value,
          fontFamily: form.elements.fontFamily.value,
        });
        await openChatProfile(currentUserId);
        if (joined) await refreshMessages();
      } catch (error) {
        if (error.message.includes("chatnaam bevat een geblokkeerd woord")) {
          waitingForNameApproval = true;
          startNameApprovalPolling();
        }
        message.textContent = nameSaved
          ? `Je naam is opgeslagen, maar de overige profielwijzigingen zijn mislukt: ${error.message}`
          : `Opslaan mislukt: ${error.message}`;
        saveButton.disabled = false;
      }
    });
    section.append(title, form);
    content.appendChild(section);
    updateAvatarPreview();
  }

  let emojiSuggestionState = { start: -1, end: -1, items: [] };

  function setEmojiSuggestionsOpen(open) {
    const menu = document.getElementById("gg-chat-emoji-suggestions");
    if (menu) menu.hidden = !open;
  }

  function updateEmojiSuggestions() {
    const input = document.getElementById("gg-chat-content");
    const menu = document.getElementById("gg-chat-emoji-suggestions");
    if (!input || !menu) return;
    const cursor = input.selectionStart ?? input.value.length;
    const beforeCursor = input.value.slice(0, cursor);
    const match = /(^|[\s([{]):([a-z0-9_+-]{0,64})(:?)$/i.exec(beforeCursor);
    if (!match) {
      emojiSuggestionState = { start: -1, end: -1, items: [] };
      setEmojiSuggestionsOpen(false);
      return;
    }

    const query = match[2].toLocaleLowerCase().replace(/ /g, "_");
    const customOptions = customEmojis.map((emoji) => ({
      emoji: "",
      name: emoji.name,
      display: `:${emoji.name}:`,
      value: `:yalsify_${emoji.emoji_id}:`,
      imageUrl: emoji.image_url,
    }));
    const results = query
      ? EMOJI_SUGGESTION_OPTIONS.filter((item) => item.search.includes(query))
          .sort((a, b) => {
            const aStarts = a.name.toLocaleLowerCase().startsWith(query);
            const bStarts = b.name.toLocaleLowerCase().startsWith(query);
            return Number(bStarts) - Number(aStarts) || a.name.localeCompare(b.name);
          })
          .slice(0, 8)
      : COMMON_EMOJI_NAMES.map((name) => ({
          emoji: EMOJI_BY_NAME.get(name),
          name,
          display: `:${name}:`,
          value: EMOJI_BY_NAME.get(name),
        }))
          .filter((item) => item.emoji)
          .slice(0, 8);
    if (query) {
      customOptions
        .filter((item) => item.name.toLocaleLowerCase().includes(query))
        .slice(0, Math.max(0, 8 - results.length))
        .forEach((item) => results.push(item));
    }
    if (!results.length) {
      emojiSuggestionState = { start: -1, end: -1, items: [] };
      setEmojiSuggestionsOpen(false);
      return;
    }

    const tokenLength = match[2].length + 1 + (match[3] ? 1 : 0);
    const tokenStart = cursor - tokenLength;
    emojiSuggestionState = { start: tokenStart, end: cursor, items: results };
    menu.replaceChildren();
    results.forEach((item, index) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "gg-chat-emoji-suggestion";
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(index === 0));
      const glyph = document.createElement(item.imageUrl ? "img" : "span");
      glyph.className = "gg-chat-emoji-suggestion-glyph";
      if (item.imageUrl) {
        glyph.src = item.imageUrl;
        glyph.alt = "";
      } else {
        glyph.textContent = item.emoji;
      }
      const name = document.createElement("span");
      name.className = "gg-chat-emoji-suggestion-name";
      name.textContent = item.display;
      option.append(glyph, name);
      option.addEventListener("mousedown", (event) => event.preventDefault());
      option.addEventListener("click", () => applyEmojiSuggestion(index));
      menu.appendChild(option);
    });
    setEmojiSuggestionsOpen(true);
  }

  function moveEmojiSuggestionSelection(direction) {
    const menu = document.getElementById("gg-chat-emoji-suggestions");
    if (!menu || menu.hidden || !emojiSuggestionState.items.length) return false;
    const options = Array.from(menu.querySelectorAll(".gg-chat-emoji-suggestion"));
    const current = options.findIndex((option) => option.getAttribute("aria-selected") === "true");
    const next = (current + direction + options.length) % options.length;
    options.forEach((option, index) =>
      option.setAttribute("aria-selected", String(index === next))
    );
    options[next].scrollIntoView({ block: "nearest" });
    return true;
  }

  function applyEmojiSuggestion(index) {
    const input = document.getElementById("gg-chat-content");
    const item = emojiSuggestionState.items[index];
    if (!input || !item || emojiSuggestionState.start < 0) return false;
    const start = emojiSuggestionState.start;
    const end = emojiSuggestionState.end;
    input.value = `${input.value.slice(0, start)}${item.value}${input.value.slice(end)}`;
    const cursor = start + item.value.length;
    input.setSelectionRange(cursor, cursor);
    input.focus();
    emojiSuggestionState = { start: -1, end: -1, items: [] };
    setEmojiSuggestionsOpen(false);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }

  function selectEmojiSuggestion() {
    const menu = document.getElementById("gg-chat-emoji-suggestions");
    if (!menu || menu.hidden) return false;
    const selected = Array.from(menu.querySelectorAll(".gg-chat-emoji-suggestion")).findIndex(
      (option) => option.getAttribute("aria-selected") === "true"
    );
    return applyEmojiSuggestion(Math.max(selected, 0));
  }

  function insertComposeEmoji(value) {
    const input = document.getElementById("gg-chat-content");
    const picker = document.getElementById("gg-chat-emoji-picker");
    const toggle = document.getElementById("gg-chat-emoji-toggle");
    if (!input || !picker || !toggle) return;
    const start = composeEmojiSelection?.start ?? input.selectionStart ?? input.value.length;
    const end = composeEmojiSelection?.end ?? input.selectionEnd ?? start;
    const nextValue = `${input.value.slice(0, start)}${value}${input.value.slice(end)}`;
    if (nextValue.length > input.maxLength) {
      setStatus("gg-chat-status", "Een chatbericht mag maximaal 1000 tekens bevatten.", true);
      return;
    }
    input.value = nextValue;
    const cursor = start + value.length;
    input.setSelectionRange(cursor, cursor);
    composeEmojiSelection = { start: cursor, end: cursor };
    picker.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function createEmojiChooser(onSelect, includeCustomEmojis = false) {
    const chooser = document.createElement("div");
    chooser.className = "gg-chat-emoji-chooser";
    const search = document.createElement("input");
    search.className = "gg-chat-emoji-search";
    search.type = "search";
    search.placeholder = "Zoek emoji, bijvoorbeeld fire of lach…";
    search.setAttribute("aria-label", "Zoek emoji");
    const grid = document.createElement("div");
    grid.className = "gg-chat-emoji-grid";
    const render = () => {
      const query = search.value
        .trim()
        .toLocaleLowerCase()
        .replace(/^:|:$/g, "")
        .replace(/:/g, " ");
      let matches = EMOJI_SUGGESTION_OPTIONS.filter(
        (item) => !query || item.search.includes(query)
      );
      if (query) {
        matches.sort(
          (a, b) =>
            Number(b.name.startsWith(query)) - Number(a.name.startsWith(query)) ||
            a.name.localeCompare(b.name)
        );
      } else {
        matches = COMMON_EMOJI_NAMES.map((name) =>
          EMOJI_SUGGESTION_OPTIONS.find((item) => item.name === name)
        ).filter(Boolean);
      }
      const buttons = matches.slice(0, 100).map((item) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "gg-chat-emoji";
        button.textContent = item.emoji;
        button.title = item.display;
        button.setAttribute("aria-label", item.display);
        button.addEventListener("click", () => onSelect(item.value));
        return button;
      });
      if (includeCustomEmojis) {
        customEmojis
          .filter((emoji) => !query || emoji.name.toLocaleLowerCase().includes(query))
          .slice(0, Math.max(0, 100 - buttons.length))
          .forEach((emoji) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "gg-chat-emoji";
            button.setAttribute("aria-label", `:${emoji.name}:`);
            button.title = `:${emoji.name}:`;
            const image = document.createElement("img");
            image.src = emoji.image_url;
            image.alt = "";
            button.appendChild(image);
            button.addEventListener("click", () => onSelect(`:yalsify_${emoji.emoji_id}:`));
            buttons.push(button);
          });
      }
      grid.replaceChildren(...buttons);
    };
    search.addEventListener("input", render);
    render();
    chooser.append(search, grid);
    return chooser;
  }

  async function loadCustomEmojis() {
    const emojis = await chatCall("custom-emojis");
    customEmojis = Array.isArray(emojis)
      ? emojis.filter(
          (emoji) =>
            emoji &&
            typeof emoji.emoji_id === "string" &&
            typeof emoji.name === "string" &&
            typeof emoji.image_url === "string"
        )
      : [];
    customEmojiLoadedAt = Date.now();
    renderOwnerCustomEmojis();
    renderRoleEmojiPickers();
  }

  function showChatRulesGate() {
    const modal = document.getElementById(NAME_MODAL_ID);
    modal.dataset.step = "rules";
    document.getElementById("gg-chat-name-step").hidden = true;
    document.getElementById("gg-chat-rules-step").hidden = false;
    modal.setAttribute("aria-labelledby", "gg-chat-rules-title");
    modal.classList.add("open");
    document.getElementById(CHAT_MODAL_ID)?.classList.remove("open", "fullscreen");
    document.body.style.overflow = "hidden";
    showChatRules();
  }

  function showChatNameGate() {
    const modal = document.getElementById(NAME_MODAL_ID);
    modal.dataset.step = "name";
    nameRequiredForAccount = true;
    document.getElementById("gg-chat-name-step").hidden = false;
    document.getElementById("gg-chat-rules-step").hidden = true;
    modal.setAttribute("aria-labelledby", "gg-chat-name-title");
    modal.classList.add("open");
    document.getElementById(CHAT_MODAL_ID)?.classList.remove("open", "fullscreen");
    document.body.style.overflow = "hidden";
    window.setTimeout(() => document.getElementById("gg-chat-first-name")?.focus(), 0);
  }

  async function saveFirstChatName() {
    const input = document.getElementById("gg-chat-first-name");
    const status = document.getElementById("gg-chat-name-status");
    const button = document.getElementById("gg-chat-name-save");
    const name = input.value.replace(/\s+/g, "");
    if (!name || name.length > 24) {
      status.textContent = "Je chatnaam moet 1 tot 24 tekens lang zijn, zonder spaties.";
      input.focus();
      return;
    }
    if (!canChangeNickname) {
      status.textContent = "Een beheerder heeft het instellen van je chatnaam geblokkeerd.";
      return;
    }
    button.disabled = true;
    status.textContent = "Je chatnaam opslaan…";
    try {
      await chatCall("save-name", { nickname: name });
      accountNickname = name;
      nickname = name;
      document.getElementById("gg-chat-nickname").value = name;
      nameRequiredForAccount = false;
      status.textContent = "";
      showChatRulesGate();
    } catch (error) {
      status.textContent = `Naam opslaan mislukt: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  }

  function showChatModal() {
    document.getElementById(NAME_MODAL_ID)?.classList.remove("open");
    document.getElementById(CHAT_MODAL_ID)?.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeNamePicker() {
    if (nameRequiredForAccount && !accountNickname) return;
    if (rulesReadyTimer) clearInterval(rulesReadyTimer);
    rulesReadyTimer = null;
    document.getElementById(NAME_MODAL_ID)?.classList.remove("open");
    document.body.style.overflow = "";
  }

  function showChatRules() {
    const rulesText =
      chatRules.trim() ||
      "Behandel anderen met respect.\nDeel geen persoonlijke gegevens en plaats geen ongepaste inhoud.";
    const rulesList = document.getElementById("gg-chat-rules-copy");
    rulesList.replaceChildren();
    rulesText
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*\u2022])\s*/, "").trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const item = document.createElement("li");
        const number = document.createElement("b");
        number.textContent = String(index + 1);
        const text = document.createElement("span");
        text.textContent = line;
        item.append(number, text);
        rulesList.appendChild(item);
      });
    const accept = document.getElementById("gg-chat-rules-accept");
    const countdown = document.getElementById("gg-chat-rules-countdown");
    accept.disabled = true;
    rulesShownAt = Date.now();
    rulesCountdownEndsAt = rulesShownAt + 5000;
    if (rulesReadyTimer) clearInterval(rulesReadyTimer);
    const updateCountdown = () => {
      const secondsRemaining = Math.max(0, Math.ceil((rulesCountdownEndsAt - Date.now()) / 1000));
      if (secondsRemaining > 0) {
        countdown.textContent = `Je kunt de regels over ${secondsRemaining} ${secondsRemaining === 1 ? "seconde" : "seconden"} accepteren.`;
        return;
      }
      accept.disabled = false;
      countdown.textContent = "Je kunt nu accepteren.";
      clearInterval(rulesReadyTimer);
      rulesReadyTimer = null;
    };
    updateCountdown();
    rulesReadyTimer = setInterval(updateCountdown, 200);
  }

  function rulesWeekKey() {
    const now = new Date();
    const day = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const dayNumber = day.getUTCDay() || 7;
    day.setUTCDate(day.getUTCDate() + 4 - dayNumber);
    const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((day - yearStart) / 86400000 + 1) / 7);
    return `${day.getUTCFullYear()}-W${week}`;
  }

  function rulesAcceptedThisWeek() {
    if (!currentUserId) return false;
    try {
      return localStorage.getItem(`yalsify_rules_accepted_${currentUserId}`) === rulesWeekKey();
    } catch (error) {
      return false;
    }
  }

  function rememberRulesAccepted() {
    if (!currentUserId) return;
    try {
      localStorage.setItem(`yalsify_rules_accepted_${currentUserId}`, rulesWeekKey());
    } catch (error) {
      /* opslag niet beschikbaar */
    }
  }

  async function acceptChatRules() {
    const button = document.getElementById("gg-chat-rules-accept");
    if (button.disabled || Date.now() - rulesShownAt < 5000) return;
    rulesAcceptedForOpening = true;
    rememberRulesAccepted();
    await enterChatAfterRules();
  }

  async function enterChatAfterRules() {
    closeNamePicker();
    const chatModal = document.getElementById(CHAT_MODAL_ID);
    chatModal.dataset.view = requestedChatView;
    chatModal.querySelector(".gg-chat-title").textContent = chatTitleForView(requestedChatView);
    showChatModal();
    await startChat(requestedChatView);
  }

  function chatTitleForView(view) {
    return (
      {
        logs: "Moderatielogboek",
        bans: "Gebande accounts",
        "owner-settings": "Chatbeheer",
        "owner-icons": "Community-iconen",
        "owner-themes": "Thema-bibliotheek",
        "owner-mutes": "Gebruikers dempen",
        "blocked-words": "Geblokkeerde woorden",
        "word-alerts": "Woordfiltermeldingen",
        chat: "Chat",
      }[view] || "Chat"
    );
  }

  async function uploadProfilePhoto() {
    const fileInput = document.getElementById("gg-chat-avatar-file");
    const button = document.getElementById("gg-chat-save-avatar");
    const status = document.getElementById("gg-chat-avatar-status");
    const file = fileInput.files?.[0];
    const nameInput = document.getElementById("gg-chat-profile-name-input");
    const name = nameInput?.value.trim() || "";
    if (!canSetAvatar) {
      status.textContent = "Een beheerder heeft profielfoto instellen geblokkeerd.";
      return;
    }
    if (!file) {
      status.textContent = "Kies eerst een afbeelding.";
      return;
    }
    if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(file.type)) {
      status.textContent = "Kies een PNG-, JPG-, GIF- of WebP-afbeelding.";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      status.textContent = "De afbeelding mag maximaal 2 MB groot zijn.";
      return;
    }
    button.disabled = true;
    status.textContent = "Foto uploaden…";
    let nameSaved = false;
    const nameWasPending = Boolean(name && name !== accountNickname);
    try {
      if (!accountNickname) {
        if (!name || name.length > 24) {
          throw new Error("Vul eerst een chatnaam in van 1 tot 24 tekens.");
        }
        if (!canChangeNickname && name !== accountNickname) {
          throw new Error("Een beheerder heeft wijzigen van je chatnaam geblokkeerd.");
        }
      }
      if (!accountNickname) {
        await chatCall("save-name", { nickname: name });
        accountNickname = name;
        nickname = name;
        document.getElementById("gg-chat-nickname").value = name;
        nameSaved = true;
      }
      const dataBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const data = typeof reader.result === "string" ? reader.result.split(",")[1] : "";
          if (data) resolve(data);
          else reject(new Error("De afbeelding kon niet worden gelezen."));
        };
        reader.onerror = () => reject(new Error("De afbeelding kon niet worden gelezen."));
        reader.readAsDataURL(file);
      });
      const uploaded = await chatCall("upload-avatar", { mimeType: file.type, dataBase64 });
      currentAvatarUrl = uploaded.image_url;
      clearSelectedAvatarPreview();
      updateAvatarPreview();
      fileInput.value = "";
      status.textContent =
        uploaded.cleanup_warning ||
        (nameWasPending && !nameSaved
          ? "Je profielfoto is opgeslagen. Sla je chatnaam apart op met Wijzigingen opslaan."
          : "Je profielfoto is opgeslagen.");
      if (joined) {
        try {
          await refreshMessages();
        } catch (error) {
          status.textContent = `Je profielfoto is opgeslagen, maar de chat kon niet worden vernieuwd: ${error.message}`;
        }
      }
    } catch (error) {
      if (error.message.toLocaleLowerCase().includes("chatnaam bevat een geblokkeerd woord")) {
        waitingForNameApproval = true;
        startNameApprovalPolling();
      }
      status.textContent = nameSaved
        ? `Je chatnaam is opgeslagen, maar de profielfoto kon niet worden opgeslagen: ${error.message}`
        : `Profielfoto opslaan mislukt: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  }

  function clearSelectedAvatarPreview() {
    if (!selectedAvatarPreviewUrl) return;
    URL.revokeObjectURL(selectedAvatarPreviewUrl);
    selectedAvatarPreviewUrl = "";
  }

  function updateSelectedAvatarPreview(event) {
    const fileInput = event.currentTarget;
    const status = document.getElementById("gg-chat-avatar-status");
    clearSelectedAvatarPreview();
    const file = fileInput.files?.[0];
    if (!file) {
      updateAvatarPreview();
      return;
    }
    if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(file.type)) {
      fileInput.value = "";
      status.textContent = "Kies een PNG-, JPG-, GIF- of WebP-afbeelding.";
      updateAvatarPreview();
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      fileInput.value = "";
      status.textContent = "De afbeelding mag maximaal 2 MB groot zijn.";
      updateAvatarPreview();
      return;
    }
    selectedAvatarPreviewUrl = URL.createObjectURL(file);
    status.textContent = "Voorbeeld van de gekozen profielfoto.";
    updateAvatarPreview();
  }

  function updateAvatarPreview() {
    let preview = document.getElementById("gg-chat-avatar-preview");
    if (!preview) return;
    const name = document.getElementById("gg-chat-profile-name-input")?.value || accountNickname;
    const avatarUrl = selectedAvatarPreviewUrl || currentAvatarUrl;
    if (avatarUrl) {
      if (preview.tagName !== "IMG") {
        const image = document.createElement("img");
        image.id = "gg-chat-avatar-preview";
        image.className = "gg-chat-profile-photo-preview";
        image.alt = "";
        image.setAttribute("role", "img");
        image.setAttribute("aria-label", "Huidige profielfoto");
        preview.replaceWith(image);
        preview = image;
      }
      preview.alt = "";
      preview.setAttribute(
        "aria-label",
        selectedAvatarPreviewUrl ? "Gekozen profielfoto" : "Huidige profielfoto"
      );
      preview.onerror = () => {
        if (preview.src !== avatarUrl) return;
        if (selectedAvatarPreviewUrl === avatarUrl) {
          clearSelectedAvatarPreview();
          const fileInput = document.getElementById("gg-chat-avatar-file");
          if (fileInput) fileInput.value = "";
          setStatus(
            "gg-chat-avatar-status",
            "De gekozen afbeelding kon niet worden geopend.",
            true
          );
        } else {
          currentAvatarUrl = "";
        }
        updateAvatarPreview();
      };
      if (preview.getAttribute("src") !== avatarUrl) preview.src = avatarUrl;
    } else {
      if (preview.tagName !== "DIV") {
        const fallback = document.createElement("div");
        fallback.id = "gg-chat-avatar-preview";
        fallback.className = "gg-chat-profile-photo-preview gg-chat-avatar-fallback";
        fallback.setAttribute("role", "img");
        preview.replaceWith(fallback);
        preview = fallback;
      }
      preview.classList.add("gg-chat-avatar-fallback");
      setAvatarColor(preview, name);
      preview.setAttribute("aria-label", `Profielfoto met initialen ${getNameInitials(name)}`);
      preview.textContent = getNameInitials(name);
    }
  }

  function getNameInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "?";
    const first = Array.from(parts[0])[0] || "";
    const last =
      parts.length > 1
        ? Array.from(parts[parts.length - 1])[0] || ""
        : Array.from(parts[0])[1] || "";
    return `${first}${last}`.toLocaleUpperCase("nl-BE");
  }

  function setAvatarColor(element, name) {
    const palette = ["#4267a8", "#6d5aa6", "#277b6c", "#ad6048", "#a94f70", "#397b91", "#8a6d35"];
    let hash = 0;
    for (const character of String(name || "")) {
      hash = (hash * 31 + character.codePointAt(0)) >>> 0;
    }
    element.style.setProperty("--avatar-color", palette[hash % palette.length]);
  }

  function renderOwnerCustomEmojis() {
    const list = document.getElementById("gg-chat-custom-emoji-list");
    if (!list) return;
    list.replaceChildren();
    customEmojis.forEach((emoji) => {
      const item = document.createElement("span");
      item.className = "gg-chat-custom-emoji-item";
      const image = document.createElement("img");
      image.src = emoji.image_url;
      image.alt = "";
      const label = document.createElement("span");
      label.textContent = `:${emoji.name}:`;
      item.append(image, label);
      list.appendChild(item);
    });
  }

  async function uploadCustomEmoji(event) {
    event.preventDefault();
    if (!canManageEmojis) return;
    const nameInput = document.getElementById("gg-chat-custom-emoji-name");
    const fileInput = document.getElementById("gg-chat-custom-emoji-file");
    const status = document.getElementById("gg-chat-custom-emoji-status");
    const submit = document.getElementById("gg-chat-custom-emoji-submit");
    const file = fileInput.files?.[0];
    const name = nameInput.value.trim().toLowerCase();
    if (!/^[a-z0-9_]{2,24}$/.test(name)) {
      status.textContent = "Gebruik 2 tot 24 letters, cijfers of underscores.";
      return;
    }
    if (!file) {
      status.textContent = "Kies een afbeelding voor de emoji.";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      status.textContent = "De afbeelding mag maximaal 2 MB groot zijn.";
      return;
    }
    submit.disabled = true;
    status.textContent = "Emoji uploaden…";
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(reader.result.split(",")[1])
            : reject(new Error("De afbeelding kon niet worden gelezen."));
        reader.onerror = () => reject(new Error("De afbeelding kon niet worden gelezen."));
        reader.readAsDataURL(file);
      });
      await chatCall("owner-upload-emoji", { name, mimeType: file.type, dataBase64: dataUrl });
      await loadCustomEmojis();
      nameInput.value = "";
      fileInput.value = "";
      status.textContent = `Emoji :${name}: toegevoegd aan het paneel.`;
    } catch (error) {
      status.textContent = `Emoji toevoegen mislukt: ${error.message}`;
    } finally {
      submit.disabled = false;
    }
  }

  function findMention(content, fromIndex) {
    let next = null;
    for (const option of mentionOptions) {
      const token = `@${option.kind === "role" ? "&" : ""}${option.label}`;
      let index = content.toLocaleLowerCase().indexOf(token.toLocaleLowerCase(), fromIndex);
      while (index >= 0) {
        const before = index === 0 ? "" : content[index - 1];
        const after = content[index + token.length] || "";
        if ((!before || !/[a-z0-9_]/i.test(before)) && (!after || !/[a-z0-9_]/i.test(after))) {
          if (
            !next ||
            index < next.index ||
            (index === next.index && token.length > next.token.length)
          ) {
            next = { index, token, option };
          }
          break;
        }
        index = content.toLocaleLowerCase().indexOf(token.toLocaleLowerCase(), index + 1);
      }
    }
    return next;
  }

  function appendMessageContent(element, content) {
    const byId = new Map(customEmojis.map((emoji) => [emoji.emoji_id, emoji]));
    const pattern =
      /:yalsify_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):|:([a-z0-9_+-]{1,64}):/gi;
    let offset = 0;
    while (offset < content.length) {
      pattern.lastIndex = offset;
      const emojiMatch = pattern.exec(content);
      const mention = findMention(content, offset);
      const useMention = mention && (!emojiMatch || mention.index <= emojiMatch.index);
      const index = useMention ? mention.index : emojiMatch ? emojiMatch.index : content.length;
      element.appendChild(document.createTextNode(content.slice(offset, index)));
      if (useMention) {
        const isUserMention =
          mention.option.kind === "user" && typeof mention.option.id === "string";
        const span = document.createElement(isUserMention ? "button" : "span");
        if (isUserMention) {
          span.type = "button";
          span.setAttribute("aria-label", `Bekijk profiel van ${mention.option.label}`);
          span.title = `Bekijk profiel van ${mention.option.label}`;
          span.addEventListener("click", () => openChatProfile(mention.option.id));
        }
        span.className = "gg-chat-mention";
        if (mention.option.kind === "user" && String(mention.option.id) === currentUserId) {
          span.classList.add("gg-chat-mention-self");
        }
        span.textContent = mention.token;
        element.appendChild(span);
        offset = index + mention.token.length;
      } else if (emojiMatch) {
        const customEmoji = emojiMatch[1] ? byId.get(emojiMatch[1].toLowerCase()) : null;
        const unicodeEmoji = emojiMatch[2] ? EMOJI_BY_NAME.get(emojiMatch[2].toLowerCase()) : null;
        if (customEmoji) {
          const image = document.createElement("img");
          image.className = "gg-chat-inline-emoji";
          image.src = customEmoji.image_url;
          image.alt = `:${customEmoji.name}:`;
          image.title = customEmoji.name;
          element.appendChild(image);
        } else if (unicodeEmoji) {
          element.appendChild(document.createTextNode(unicodeEmoji));
        } else {
          element.appendChild(document.createTextNode(emojiMatch[0]));
        }
        offset = index + emojiMatch[0].length;
      } else {
        break;
      }
    }
  }

  function setMentionMenuOpen(open) {
    const menu = document.getElementById("gg-chat-mention-menu");
    if (menu) menu.hidden = !open;
  }

  function updateMentionMenu() {
    const input = document.getElementById("gg-chat-content");
    const menu = document.getElementById("gg-chat-mention-menu");
    if (!input || !menu) return;
    const cursor = input.selectionStart ?? input.value.length;
    const beforeCursor = input.value.slice(0, cursor);
    const match = /(^|[\s([{])@(&?)([^@\n]*)$/u.exec(beforeCursor);
    if (!match) {
      setMentionMenuOpen(false);
      return;
    }
    const query = match[3].toLocaleLowerCase();
    const mentionKind = match[2] ? "role" : "user";
    const atIndex = beforeCursor.length - match[2].length - match[3].length - 1;
    const results = mentionOptions
      .filter(
        (option) =>
          option.kind === mentionKind && option.label.toLocaleLowerCase().startsWith(query)
      )
      .slice(0, 8);
    menu.replaceChildren();
    if (!results.length) {
      setMentionMenuOpen(false);
      return;
    }
    results.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gg-chat-mention-option";
      button.setAttribute("role", "option");
      const label = document.createElement("span");
      label.textContent = `${option.kind === "role" ? "@&" : "@"}${option.label}`;
      const kind = document.createElement("span");
      kind.className = "gg-chat-mention-kind";
      kind.textContent = option.kind === "role" ? "Rol" : "Gebruiker";
      button.append(label, kind);
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => {
        const end = input.selectionEnd ?? cursor;
        const token = `${option.kind === "role" ? "@&" : "@"}${option.label}`;
        const suffix = input.value[end] && !/\s/.test(input.value[end]) ? "" : " ";
        input.value = `${input.value.slice(0, atIndex)}${token}${suffix}${input.value.slice(end)}`;
        const nextCursor = atIndex + token.length + suffix.length;
        input.setSelectionRange(nextCursor, nextCursor);
        input.focus();
        setMentionMenuOpen(false);
      });
      menu.appendChild(button);
    });
    setMentionMenuOpen(true);
  }

  async function loadMentionOptions() {
    const options = await chatCall("mention-options");
    mentionOptions = Array.isArray(options)
      ? options.filter(
          (option) =>
            option &&
            (option.kind === "user" || option.kind === "role") &&
            typeof option.label === "string" &&
            option.label.length > 0 &&
            typeof option.id === "string"
        )
      : [];
  }

  async function updateMentionBadge(markRead = false) {
    try {
      if (markRead) await chatCall("mention-read");
      const count = await chatCall("mention-unread");
      const unreadCount = Number(count);
      if (!Number.isInteger(unreadCount) || unreadCount < 0) {
        throw new Error("De chatserver gaf een ongeldig aantal vermeldingen terug.");
      }
      window.ggSetYalsifyMentionBadge?.(unreadCount);
      const notifyCount =
        !markRead &&
        lastUnreadMentionCount !== null &&
        unreadCount > lastUnreadMentionCount &&
        !document.getElementById(CHAT_MODAL_ID)?.classList.contains("open")
          ? unreadCount - lastUnreadMentionCount
          : 0;
      lastUnreadMentionCount = unreadCount;
      if (notifyCount) await chatCall("mention-notification", { count: notifyCount });
    } catch (error) {
      if (document.getElementById(CHAT_MODAL_ID)?.classList.contains("open")) {
        setStatus("gg-chat-status", `Chatvermeldingen laden mislukt: ${error.message}`, true);
      }
    }
  }

  function storageGet(key) {
    return new Promise((resolve, reject) =>
      chrome.storage.local.get({ [key]: null }, (result) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(result[key]);
      })
    );
  }

  function storageSet(values) {
    return new Promise((resolve, reject) =>
      chrome.storage.local.set(values, () => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve();
      })
    );
  }

  function applyChatTheme() {
    const modal = document.getElementById(CHAT_MODAL_ID);
    const button = modal?.querySelector(".gg-chat-theme");
    if (!modal || !button) return;
    modal.dataset.theme = chatTheme;
    const dark = chatTheme === "dark";
    const label = dark ? "Lichte modus inschakelen" : "Donkere modus inschakelen";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.setAttribute("aria-pressed", String(dark));
    const status = modal.querySelector("#gg-chat-theme-setting-status");
    if (status) status.textContent = dark ? "Aan" : "Uit";
    button.innerHTML = dark
      ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  }

  async function loadChatTheme() {
    try {
      const savedTheme = await storageGet(CHAT_THEME_KEY);
      chatTheme = savedTheme === "dark" ? "dark" : "light";
      applyChatTheme();
    } catch (error) {
      setStatus("gg-chat-auth-status", `Thema laden mislukt: ${error.message}`, true);
    }
  }

  async function toggleChatTheme() {
    chatTheme = chatTheme === "dark" ? "light" : "dark";
    applyChatTheme();
    try {
      await storageSet({ [CHAT_THEME_KEY]: chatTheme });
    } catch (error) {
      setStatus("gg-chat-auth-status", `Thema opslaan mislukt: ${error.message}`, true);
    }
  }

  function updateFullscreenButton() {
    const modal = document.getElementById(CHAT_MODAL_ID);
    const button = modal?.querySelector(".gg-chat-fullscreen");
    if (!modal || !button) return;
    const fullscreen = modal.classList.contains("fullscreen");
    const label = fullscreen ? "Volledig scherm verlaten" : "Volledig scherm inschakelen";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.setAttribute("aria-pressed", String(fullscreen));
    button.innerHTML = fullscreen
      ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 3v5H3m13-5v5h5M3 16h5v5m13-5h-5v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function toggleChatFullscreen() {
    const modal = document.getElementById(CHAT_MODAL_ID);
    if (!modal) return;
    modal.classList.toggle("fullscreen");
    updateFullscreenButton();
  }

  function setChatSettingsOpen(open) {
    const panel = document.getElementById("gg-chat-settings-panel");
    const button = document.querySelector(`#${CHAT_MODAL_ID} .gg-chat-settings-toggle`);
    if (!panel || !button) return;
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute(
      "aria-label",
      open ? "Chatinstellingen sluiten" : "Chatinstellingen openen"
    );
    button.title = open ? "Chatinstellingen sluiten" : "Chatinstellingen openen";
    if (open) panel.focus();
  }

  function toggleChatSettings() {
    const panel = document.getElementById("gg-chat-settings-panel");
    setChatSettingsOpen(Boolean(panel?.hidden));
  }

  function applyChatPreferences() {
    const modal = document.getElementById(CHAT_MODAL_ID);
    if (!modal) return;
    if (/^#[0-9a-f]{6}$/i.test(chatAccent)) {
      modal.style.setProperty("--chat-accent", chatAccent);
      modal.style.setProperty("--chat-accent-hover", `color-mix(in srgb, ${chatAccent} 84%, #000)`);
    } else {
      modal.style.removeProperty("--chat-accent");
      modal.style.removeProperty("--chat-accent-hover");
    }
    const accentInput = modal.querySelector("#gg-chat-accent");
    const sendButton = modal.querySelector("#gg-chat-send");
    if (accentInput)
      accentInput.value = /^#[0-9a-f]{6}$/i.test(chatAccent) ? chatAccent : "#ff520e";
    if (sendButton) sendButton.hidden = !showSendButton;
    const showSendInput = modal.querySelector("#gg-chat-show-send");
    if (showSendInput) showSendInput.checked = showSendButton;
  }

  function saveChatPreferences(changes) {
    preferenceSaveQueue = preferenceSaveQueue
      .then(async () => {
        const settings = (await storageGet(CHAT_SETTINGS_KEY)) || {};
        await storageSet({ [CHAT_SETTINGS_KEY]: { ...settings, ...changes } });
      })
      .catch((error) => {
        setStatus("gg-chat-status", `Instellingen opslaan mislukt: ${error.message}`, true);
      });
    return preferenceSaveQueue;
  }

  function setStatus(id, message, isError = false) {
    const status = document.getElementById(id);
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  const COUNTING_ROOM = "counting";

  function updateRoomOptions(rooms) {
    const base = Array.isArray(rooms)
      ? rooms.filter(
          (room) => room && typeof room.room_id === "string" && typeof room.name === "string"
        )
      : [{ room_id: CHAT_ROOM, name: "Algemeen" }];
    // Zorg altijd dat 'Algemeen' bovenaan staat
    const hasAlgemeen = base.some((r) => r.room_id === CHAT_ROOM);
    chatRooms = hasAlgemeen ? base : [{ room_id: CHAT_ROOM, name: "Algemeen" }, ...base];
    // Voeg Counting toe als aparte chatruimte (altijd zichtbaar voor ingelogden)
    if (!chatRooms.some((r) => r.room_id === COUNTING_ROOM)) {
      chatRooms.push({ room_id: COUNTING_ROOM, name: "🔢 Counting" });
    }
    const select = document.getElementById("gg-chat-room");
    if (!select) return;
    select.replaceChildren();
    chatRooms.forEach((room) => {
      const option = document.createElement("option");
      option.value = room.room_id;
      option.textContent = room.name;
      select.appendChild(option);
    });
    if (!chatRooms.some((room) => room.room_id === currentRoom)) currentRoom = CHAT_ROOM;
    select.value = currentRoom;
  }

  function roomName(roomId) {
    return chatRooms.find((room) => room.room_id === roomId)?.name || "chatruimte";
  }

  const BLOCK_ROSSI = `<path d="M40 24 L108 82 L52 126 Z" fill="#ff520e"/><path d="M216 24 L148 82 L204 126 Z" fill="#ff520e"/><path d="M54 52 L90 82 L62 104 Z" fill="#2b2f36"/><path d="M202 52 L166 82 L194 104 Z" fill="#2b2f36"/><path d="M128 70C176 70 214 92 222 128 214 176 176 220 128 236 80 220 42 176 34 128 42 92 80 70 128 70Z" fill="#ff520e"/><path d="M34 128C50 132 86 140 106 168 112 176 118 182 128 182 138 182 144 176 150 168 170 140 206 132 222 128 214 176 176 220 128 236 80 220 42 176 34 128Z" fill="#fff6ee"/><g class="eo"><ellipse cx="94" cy="128" rx="9" ry="11" fill="#2b2f36"/><ellipse cx="162" cy="128" rx="9" ry="11" fill="#2b2f36"/><circle cx="97" cy="124" r="3" fill="#fff"/><circle cx="165" cy="124" r="3" fill="#fff"/></g><g class="eh" display="none"><path d="M84 132Q94 118 104 132M152 132Q162 118 172 132" fill="none" stroke="#2b2f36" stroke-width="6" stroke-linecap="round"/></g><path d="M116 190Q128 184 140 190 134 202 128 202 122 202 116 190Z" fill="#2b2f36"/><path d="M128 202V210M128 210Q118 218 110 212M128 210Q138 218 146 212" fill="none" stroke="#2b2f36" stroke-width="4" stroke-linecap="round"/>`;
  let blockTimer = null;
  function renderBlockUnits(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const units = [];
    if (d) units.push([d, d === 1 ? "dag" : "dagen"]);
    if (d || h) units.push([h, "uur"]);
    units.push([m, m === 1 ? "minuut" : "minuten"], [s, s === 1 ? "seconde" : "seconden"]);
    const timer = document.getElementById("gg-chat-block-timer");
    timer.replaceChildren(
      ...units.map(([value, label]) => {
        const box = document.createElement("div");
        box.className = "gg-chat-block-unit";
        const number = document.createElement("strong");
        number.textContent = String(value);
        const name = document.createElement("span");
        name.textContent = label;
        box.append(number, name);
        return box;
      })
    );
  }

  function renderBlockScreen() {
    const screen = document.getElementById("gg-chat-block-screen");
    if (!screen) return;
    clearInterval(blockTimer);
    blockTimer = null;
    const show = isBanned || activeMute;
    screen.hidden = !show;
    if (!show) return;
    const timer = document.getElementById("gg-chat-block-timer");
    const text = document.getElementById("gg-chat-block-text");
    document.getElementById("gg-chat-block-title").textContent = isBanned ? "Oei, je bent banned." : "Oei, je bent muted.";
    const tape = isBanned
      ? '<circle cx="204" cy="204" r="30" fill="#d8262c" stroke="#2b2f36" stroke-width="6"/><path d="M184 224L224 184" stroke="#fff" stroke-width="8" stroke-linecap="round"/>'
      : '<rect x="96" y="191" width="64" height="18" rx="3" fill="#e9e2d2" stroke="#b9b09c" stroke-width="2" transform="rotate(-7 128 200)"/>';
    document.getElementById("gg-chat-block-rossi").innerHTML = BLOCK_ROSSI + tape;
    const reason = isBanned ? banReason : muteReason;
    const reasonBox = document.getElementById("gg-chat-block-reason");
    reasonBox.hidden = !reason;
    reasonBox.textContent = reason ? `Reden: ${reason}` : "";
    const end = !isBanned && muteExpiresAt ? new Date(muteExpiresAt).getTime() : NaN;
    if (Number.isNaN(end)) {
      timer.replaceChildren();
      text.textContent = isBanned
        ? "Deze ban blijft actief tot een moderator hem opheft."
        : "Je mag voorlopig niet chatten.";
      return;
    }
    text.textContent = "Over deze tijd mag je weer chatten:";
    const tick = () => {
      const left = end - Date.now();
      renderBlockUnits(left);
      if (left <= 0) {
        clearInterval(blockTimer);
        blockTimer = null;
        chatCall("status").then((auth) => setAuthState(auth)).catch(() => {});
      }
    };
    tick();
    blockTimer = setInterval(tick, 1000);
  }

  function setAuthState(auth) {
    const signedIn = Boolean(auth?.signedIn);
    isBanned = signedIn && Boolean(auth.isBanned);
    activeMute = signedIn && !isBanned && Boolean(auth.isMuted);
    muteReason = activeMute && typeof auth.muteReason === "string" ? auth.muteReason : "";
    muteExpiresAt = activeMute && typeof auth.muteExpiresAt === "string" ? auth.muteExpiresAt : "";
    banReason = isBanned && typeof auth.banReason === "string" ? auth.banReason : "";
    chatRules = typeof auth?.chatRules === "string" ? auth.chatRules : chatRules;
    canManageBans = signedIn && !isBanned && Boolean(auth.canManageBans || auth.isAdmin);
    canManageUsers =
      signedIn && !isBanned && Boolean(auth.canManageNames || auth.isAdmin || auth.isOwner);
    canModerate =
      signedIn && !isBanned && Boolean(auth.canModerate || auth.isModerator || auth.isAdmin);
    canAccessModChat =
      signedIn && !isBanned && Boolean(auth.canAccessModChat || auth.isModerator || auth.isAdmin);
    canAssignRoles = signedIn && !isBanned && Boolean(auth.canAssignRoles || auth.isOwner);
    canManageBlockedWords =
      signedIn && !isBanned && Boolean(auth.canManageBlockedWords || auth.isOwner);
    canManageChatRules = signedIn && !isBanned && Boolean(auth.canManageChatRules || auth.isOwner);
    canManageRooms = signedIn && !isBanned && Boolean(auth.canManageRooms || auth.isOwner);
    canManageEmojis = signedIn && !isBanned && Boolean(auth.canManageEmojis || auth.isOwner);
    canUploadBanner =
      signedIn && !isBanned && Boolean(auth.canManageBanner || auth.isOwner || auth.isModerator);
    isAdmin = signedIn && !isBanned && Boolean(auth.isAdmin);
    isModerator = canModerate;
    isOwner = signedIn && !isBanned && Boolean(auth.isOwner);
    canPinMessages = isAdmin || isOwner;
    currentUserId = signedIn ? String(auth.user?.id || "") : "";
    accountNickname = signedIn && typeof auth.nickname === "string" ? auth.nickname : "";
    currentAvatarUrl = signedIn && typeof auth.avatarUrl === "string" ? auth.avatarUrl : "";
    showVerifiedBadge = signedIn && auth.showVerifiedBadge === true;
    canChangeNickname = signedIn && auth.canChangeName !== false;
    canSetStatus = signedIn && auth.canSetStatus !== false;
    canSetAvatar = signedIn && auth.canSetAvatar !== false;
    badgeOptions = Array.isArray(auth.badgeOptions) ? auth.badgeOptions : [];
    selectedBadgeRole = typeof auth.badgeRole === "string" ? auth.badgeRole : "";
    updateRoomOptions(auth.rooms);
    renderBadgeRoleOptions();
    document.getElementById("gg-chat-hide-badge-setting").hidden = !isModerator;
    document.getElementById("gg-chat-hide-rules-setting").hidden = !isOwner && !isAdmin;
    document.getElementById("gg-chat-verified-badge-setting").hidden = !isOwner;
    document.getElementById("gg-chat-verified-badge").checked = showVerifiedBadge;
    updateAvatarPreview();
    updateLogsMenuAccess();
    document.getElementById("gg-chat-auth").hidden = signedIn;
    document.getElementById("gg-chat-userbar").hidden = !signedIn;
    document.getElementById("gg-chat-user").textContent =
      auth?.user?.email ||
      auth?.user?.user_metadata?.full_name ||
      auth?.user?.user_metadata?.name ||
      "Ingelogd";
    const hiddenNickname = document.getElementById("gg-chat-nickname");
    nickname = accountNickname;
    hiddenNickname.value = accountNickname;
    document.getElementById("gg-chat-open-my-profile").hidden = !signedIn || isBanned;
    document.getElementById("gg-chat-main").hidden = !signedIn || isBanned || activeMute;
    document.getElementById("gg-chat-area").hidden = !signedIn || isBanned;
    if (!signedIn || isBanned) closeCounting();
    if (!signedIn || isBanned) closeGuessNumber();
    if (!signedIn || isBanned) closeWordSnake();
    const restriction = document.getElementById("gg-chat-restriction");
    restriction.hidden = true;
    restriction.textContent = activeMute
      ? `Je bent tijdelijk gedempt.${muteReason ? ` Reden: ${muteReason}` : ""}${muteExpiresAt ? `\nJe demping verloopt: ${new Intl.DateTimeFormat("nl-BE", { dateStyle: "short", timeStyle: "short" }).format(new Date(muteExpiresAt))}.` : ""}`
      : "";
    document.getElementById("gg-chat-admin-tools").hidden = !isModerator || !logsRequested;
    document.getElementById("gg-chat-open-logs").hidden = !isModerator;
    updateLogsMenuAccess();
    const gate = document.getElementById("gg-chat-gate");
    gate.hidden = signedIn;
    gate.textContent = isBanned
      ? `Dit account is geblokkeerd voor de chat.${banReason ? ` Reden: ${banReason}` : ""}`
      : "Kies een manier om door te gaan en mee te praten.";
    renderBlockScreen();
    if (!signedIn || isBanned) {
      stopPolling();
      joined = false;
      connected = false;
      isOwner = false;
      isModerator = false;
      isAdmin = false;
      canModerate = false;
      canManageBans = false;
      canManageUsers = false;
      canAccessModChat = false;
      canAssignRoles = false;
      canManageBlockedWords = false;
      canManageChatRules = false;
      canManageRooms = false;
      canManageEmojis = false;
      canUploadBanner = false;
      canPinMessages = false;
      accountNickname = "";
      currentAvatarUrl = "";
      showVerifiedBadge = false;
      canChangeNickname = true;
      activeMute = false;
      muteReason = "";
      muteExpiresAt = "";
      banReason = "";
      document.getElementById("gg-chat-open-my-profile").hidden = true;
      updateRoomOptions([{ room_id: CHAT_ROOM, name: "Algemeen" }]);
      document.getElementById("gg-chat-hide-badge-setting").hidden = true;
      document.getElementById("gg-chat-verified-badge-setting").hidden = true;
      document.getElementById("gg-chat-verified-badge").checked = false;
      document.getElementById("gg-chat-badge-role-setting").hidden = true;
      document.getElementById("gg-chat-hide-badge").checked = false;
      hideRoleBadge = false;
      document.getElementById("gg-chat-send").disabled = true;
      restriction.hidden = true;
    }
    updateConnectionControls();
  }

  function updateConnectionControls() {
    const roomSetting = document.getElementById("gg-chat-room-setting");
    if (roomSetting) roomSetting.hidden = !currentUserId || isBanned;
    const gamesMenu = document.getElementById("gg-chat-games-menu");
    if (gamesMenu) gamesMenu.hidden = !currentUserId || isBanned;
    const countingButton = document.getElementById("gg-chat-counting-open");
    if (countingButton) countingButton.hidden = !currentUserId || isBanned;
    const guessNumberButton = document.getElementById("gg-chat-guess-number-open");
    if (guessNumberButton) guessNumberButton.hidden = !currentUserId || isBanned;
    // Counting room is read-only via de chat — berichten stuur je via de Counting-modal
    const isCountingRoom = currentRoom === COUNTING_ROOM;
    const input = document.getElementById("gg-chat-content");
    const sendBtn = document.getElementById("gg-chat-send");
    if (input) {
      if (isCountingRoom) {
        input.placeholder =
          "De counting-ruimte is alleen leesbaar. Gebruik de 🔢 Counting-knop om deel te nemen.";
        input.disabled = true;
      } else if (isModerator) {
        input.placeholder = "Typ een bericht… of gebruik !help voor staffcommando's";
        input.disabled = false;
      } else {
        input.placeholder = "Typ een bericht… (gebruik :fire: voor een emoji)";
        input.disabled = false;
      }
    }
    if (sendBtn && isCountingRoom) sendBtn.disabled = true;
  }

  async function openCounting() {
    if (!currentUserId || isBanned) {
      setStatus(
        "gg-chat-auth-status",
        "Meld je aan met je chataccount om Counting te spelen.",
        true
      );
      return;
    }
    closeGuessNumber();
    closeWordSnake();
    const modal = document.getElementById(COUNTING_MODAL_ID);
    modal.dataset.theme = chatTheme;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    await refreshCountingWindow();
    if (!countingPollTimer) countingPollTimer = setInterval(refreshCountingWindow, 4000);
    document.getElementById("gg-counting-input").focus();
  }

  function closeCounting() {
    if (countingPollTimer) clearInterval(countingPollTimer);
    countingPollTimer = null;
    document.getElementById(COUNTING_MODAL_ID)?.classList.remove("open");
    const chatOpen = document.getElementById(CHAT_MODAL_ID)?.classList.contains("open");
    const guessNumberOpen = document
      .getElementById(GUESS_NUMBER_MODAL_ID)
      ?.classList.contains("open");
    const wordSnakeOpen = document.getElementById(WORD_SNAKE_MODAL_ID)?.classList.contains("open");
    const yalsifyOpen = document.getElementById("gg-yalsify-modal")?.classList.contains("gp-open");
    if (!chatOpen && !guessNumberOpen && !wordSnakeOpen)
      document.body.style.overflow = yalsifyOpen ? "hidden" : "";
  }

  function renderCountingState(state, result = "") {
    if (
      !state ||
      !Number.isSafeInteger(Number(state.current_number)) ||
      Number(state.current_number) < 0
    ) {
      throw new Error("De Counting-status van de server is ongeldig.");
    }
    const count = Number(state.current_number);
    document.getElementById("gg-counting-score").textContent = String(count);
    const status = document.getElementById("gg-counting-status");
    status.classList.remove("error");
    const actor = typeof state.last_actor_nickname === "string" ? state.last_actor_nickname : "";
    const action = result || state.last_action;
    if (action === "counted") {
      status.textContent = `${actor} zei ${count} goed. Volgende cijfer: ${count + 1}.`;
    } else if (action === "wrong") {
      status.textContent = `${actor} zei het verkeerde cijfer. De teller is teruggezet naar 0; begin opnieuw bij 1.`;
    } else if (action === "repeat") {
      status.textContent = `${actor} ging twee keer na elkaar. De teller is teruggezet naar 0; begin opnieuw bij 1.`;
    } else {
      status.textContent = `Volgende cijfer: ${count + 1}.`;
    }
  }

  function renderCountingMessages(
    messages,
    listId = "gg-counting-messages",
    emptyText = "Nog geen berichten. Typ een bericht of begin met 1.",
    showReport = true
  ) {
    const list = document.getElementById(listId);
    const wasAtBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
    list.replaceChildren();
    if (!Array.isArray(messages) || messages.length === 0) {
      const empty = document.createElement("div");
      empty.className = "gg-chat-empty";
      empty.textContent = emptyText;
      list.appendChild(empty);
      return;
    }
    messages.forEach((message) => {
      const row = document.createElement("div");
      row.className = "gg-chat-msg-row";
      const item = document.createElement("article");
      item.className = "gg-chat-msg";
      const body = document.createElement("div");
      body.className = "gg-chat-msg-body";
      const head = document.createElement("div");
      head.className = "gg-chat-msg-head";
      const author = document.createElement("button");
      author.type = "button";
      author.className = "gg-chat-msg-name gg-chat-profile-trigger";
      author.textContent = message.nickname || "Gebruiker";
      applyRoleNameStyle(author, message);
      author.addEventListener("click", () => openMessageProfile(message));
      const time = document.createElement("time");
      time.className = "gg-chat-time";
      const date = new Date(message.created_at);
      if (!Number.isNaN(date.getTime())) {
        time.dateTime = date.toISOString();
        time.textContent = new Intl.DateTimeFormat("nl-BE", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(date);
      }
      head.append(author, time);
      if (canModerate && typeof message.id === "string") {
        const actions = document.createElement("span");
        actions.className = "gg-chat-message-actions";
        const remove = document.createElement("button");
        remove.className = "gg-chat-mod gg-chat-mod-icon gg-chat-mod-icon-delete";
        remove.type = "button";
        remove.title = "Bericht verwijderen";
        remove.setAttribute("aria-label", "Bericht verwijderen");
        remove.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 3h6l1 2h5v2H3V5h5zm-4 6h14l-1 12H6zm4 2v8h1v-8zm5 0v8h1v-8z"/></svg>';
        remove.addEventListener("click", () => deleteGameMessage(message, listId, remove));
        actions.appendChild(remove);
        head.appendChild(actions);
      }
      const content = document.createElement("p");
      content.className = "gg-chat-content";
      appendMessageContent(content, message.content || "");
      body.append(head, content);
      const reactions = (Array.isArray(message.reactions) ? message.reactions : []).filter(
        (reaction) => reaction.emoji === "✅" && Number(reaction.count) > 0
      );
      if (reactions.length) {
        const reactionList = document.createElement("div");
        reactionList.className = "gg-counting-reactions";
        reactions.forEach((reaction) => {
          const chip = document.createElement("span");
          chip.className = "gg-counting-reaction";
          chip.textContent = `✅ ${reaction.count}`;
          chip.setAttribute(
            "aria-label",
            `${reaction.count} vinkje-reactie${Number(reaction.count) === 1 ? "" : "s"}`
          );
          reactionList.appendChild(chip);
        });
        body.appendChild(reactionList);
      }
      item.appendChild(body);
      const avatarButton = document.createElement("button");
      avatarButton.type = "button";
      avatarButton.className = "gg-chat-avatar-trigger";
      avatarButton.setAttribute(
        "aria-label",
        `Bekijk profiel van ${message.nickname || "Gebruiker"}`
      );
      avatarButton.appendChild(createMessageAvatar(message));
      avatarButton.addEventListener("click", () => openMessageProfile(message));
      item.prepend(avatarButton);
      const controls = document.createElement("div");
      controls.className = "gg-chat-message-controls";
      if (showReport) controls.appendChild(createReportButton(message));
      row.append(item, controls);
      list.appendChild(row);
    });
    if (wasAtBottom) list.scrollTop = list.scrollHeight;
  }

  async function deleteGameMessage(message, listId, button) {
    if (!canModerate || !message?.id || !confirm("Dit bericht verwijderen?")) return;
    button.disabled = true;
    const statusId = listId === "gg-counting-messages"
      ? "gg-counting-status"
      : listId === "gg-guess-number-messages"
        ? "gg-guess-number-status"
        : "gg-word-snake-status";
    try {
      await chatCall("delete", { messageId: message.id });
    } catch (error) {
      setStatus(statusId, `Bericht verwijderen mislukt: ${error.message}`, true);
      button.disabled = false;
      return;
    }
    try {
      const messages = listId === "gg-counting-messages"
        ? await chatCall("list", { room: COUNTING_ROOM })
        : listId === "gg-guess-number-messages"
          ? await chatCall("guess-number-messages")
          : await chatCall("word-snake-messages");
      renderCountingMessages(messages, listId);
      setStatus(statusId, "Bericht verwijderd.");
    } catch (error) {
      setStatus(statusId, `Bericht verwijderd, maar vernieuwen is mislukt: ${error.message}`, true);
    }
  }

  async function refreshCountingWindow() {
    if (
      countingRefreshBusy ||
      !document.getElementById(COUNTING_MODAL_ID)?.classList.contains("open")
    )
      return;
    countingRefreshBusy = true;
    try {
      const [state, messages] = await Promise.all([
        chatCall("counting-state"),
        chatCall("list", { room: COUNTING_ROOM }),
      ]);
      renderCountingState(state);
      renderCountingMessages(messages);
    } catch (error) {
      setStatus("gg-counting-status", `Counting laden mislukt: ${error.message}`, true);
    } finally {
      countingRefreshBusy = false;
    }
  }

  async function submitCounting(event) {
    event.preventDefault();
    if (!currentUserId || isBanned || countingSubmitting) return;
    const input = document.getElementById("gg-counting-input");
    const content = input.value.trim();
    if (!content || content.length > 1000) return;
    countingSubmitting = true;
    const button = document.getElementById("gg-counting-send");
    button.disabled = true;
    try {
      if (/^\d+$/.test(content)) {
        const number = Number(content);
        if (!Number.isSafeInteger(number) || number < 1) {
          throw new Error("Een telgetal moet een positief heel getal zijn.");
        }
        const result = await chatCall("counting-submit", { number });
        renderCountingState(result, result.result);
      } else {
        await chatCall("send", { nickname, room: COUNTING_ROOM, content });
      }
      input.value = "";
      await refreshCountingWindow();
    } catch (error) {
      setStatus("gg-counting-status", `Versturen mislukt: ${error.message}`, true);
    } finally {
      countingSubmitting = false;
      button.disabled = false;
      input.focus();
    }
  }

  async function openGuessNumber() {
    if (!currentUserId || isBanned) {
      setStatus(
        "gg-chat-auth-status",
        "Meld je aan met je chataccount om Raad het getal te spelen.",
        true
      );
      return;
    }
    closeCounting();
    closeWordSnake();
    const modal = document.getElementById(GUESS_NUMBER_MODAL_ID);
    modal.dataset.theme = chatTheme;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    await refreshGuessNumberWindow();
    if (!guessNumberPollTimer) guessNumberPollTimer = setInterval(refreshGuessNumberWindow, 4000);
    document.getElementById("gg-guess-number-input").focus();
  }

  function closeGuessNumber() {
    if (guessNumberPollTimer) clearInterval(guessNumberPollTimer);
    guessNumberPollTimer = null;
    document.getElementById(GUESS_NUMBER_MODAL_ID)?.classList.remove("open");
    const chatOpen = document.getElementById(CHAT_MODAL_ID)?.classList.contains("open");
    const countingOpen = document.getElementById(COUNTING_MODAL_ID)?.classList.contains("open");
    const wordSnakeOpen = document.getElementById(WORD_SNAKE_MODAL_ID)?.classList.contains("open");
    const yalsifyOpen = document.getElementById("gg-yalsify-modal")?.classList.contains("gp-open");
    if (!chatOpen && !countingOpen && !wordSnakeOpen)
      document.body.style.overflow = yalsifyOpen ? "hidden" : "";
  }

  function renderGuessNumberState(state, result = "") {
    if (
      !state ||
      !Number.isSafeInteger(Number(state.round_number)) ||
      Number(state.round_number) < 1 ||
      !Number.isSafeInteger(Number(state.guess_count)) ||
      Number(state.guess_count) < 0
    ) {
      throw new Error("De spelstatus van de server is ongeldig.");
    }
    document.getElementById("gg-guess-number-round").textContent = String(state.round_number);
    const status = document.getElementById("gg-guess-number-status");
    status.classList.remove("error");
    const actor = typeof state.last_actor_nickname === "string" ? state.last_actor_nickname : "";
    const action = result || state.last_action;
    if (action === "higher") {
      status.textContent = `${actor} gokte ${state.last_guess}: te laag. Raad hoger! Ronde ${state.round_number} · ${state.guess_count} pogingen.`;
    } else if (action === "lower") {
      status.textContent = `${actor} gokte ${state.last_guess}: te hoog. Raad lager! Ronde ${state.round_number} · ${state.guess_count} pogingen.`;
    } else if (action === "correct") {
      status.textContent = `${actor} raadde ${state.last_guess} goed! Nieuwe ronde ${state.round_number} is gestart.`;
    } else {
      status.textContent = `Ronde ${state.round_number}: raad het getal van 1 tot 100. Pogingen: ${state.guess_count}.`;
    }
  }

  async function refreshGuessNumberWindow() {
    if (
      guessNumberRefreshBusy ||
      !document.getElementById(GUESS_NUMBER_MODAL_ID)?.classList.contains("open")
    )
      return;
    guessNumberRefreshBusy = true;
    try {
      const [state, messages] = await Promise.all([
        chatCall("guess-number-state"),
        chatCall("guess-number-messages"),
      ]);
      renderGuessNumberState(state);
      renderCountingMessages(
        messages,
        "gg-guess-number-messages",
        "Nog geen gokken. Raad een getal van 1 tot 100!"
      );
    } catch (error) {
      setStatus("gg-guess-number-status", `Raad het getal laden mislukt: ${error.message}`, true);
    } finally {
      guessNumberRefreshBusy = false;
    }
  }

  async function submitGuessNumber(event) {
    event.preventDefault();
    if (!currentUserId || isBanned || guessNumberSubmitting) return;
    const input = document.getElementById("gg-guess-number-input");
    const number = Number(input.value);
    if (!Number.isSafeInteger(number) || number < 1 || number > 100) {
      setStatus("gg-guess-number-status", "Vul een heel getal van 1 tot 100 in.", true);
      return;
    }
    guessNumberSubmitting = true;
    const button = document.getElementById("gg-guess-number-send");
    button.disabled = true;
    try {
      const result = await chatCall("guess-number-submit", { number });
      renderGuessNumberState(result, result.result);
      input.value = "";
      await refreshGuessNumberWindow();
    } catch (error) {
      setStatus("gg-guess-number-status", `Gokken mislukt: ${error.message}`, true);
    } finally {
      guessNumberSubmitting = false;
      button.disabled = false;
      input.focus();
    }
  }

  async function openWordSnake() {
    if (!currentUserId || isBanned) {
      setStatus(
        "gg-chat-auth-status",
        "Meld je aan met je chataccount om Woordenslang te spelen.",
        true
      );
      return;
    }
    closeCounting();
    closeGuessNumber();
    const modal = document.getElementById(WORD_SNAKE_MODAL_ID);
    modal.dataset.theme = chatTheme;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    await refreshWordSnakeWindow();
    if (!wordSnakePollTimer) wordSnakePollTimer = setInterval(refreshWordSnakeWindow, 4000);
    document.getElementById("gg-word-snake-input").focus();
  }

  function closeWordSnake() {
    if (wordSnakePollTimer) clearInterval(wordSnakePollTimer);
    wordSnakePollTimer = null;
    document.getElementById(WORD_SNAKE_MODAL_ID)?.classList.remove("open");
    const chatOpen = document.getElementById(CHAT_MODAL_ID)?.classList.contains("open");
    const countingOpen = document.getElementById(COUNTING_MODAL_ID)?.classList.contains("open");
    const guessNumberOpen = document
      .getElementById(GUESS_NUMBER_MODAL_ID)
      ?.classList.contains("open");
    const yalsifyOpen = document.getElementById("gg-yalsify-modal")?.classList.contains("gp-open");
    if (!chatOpen && !countingOpen && !guessNumberOpen)
      document.body.style.overflow = yalsifyOpen ? "hidden" : "";
  }

  function renderWordSnakeState(state, result = "") {
    if (
      !state ||
      !Number.isSafeInteger(Number(state.round_number)) ||
      Number(state.round_number) < 1 ||
      !Number.isSafeInteger(Number(state.word_count)) ||
      Number(state.word_count) < 0
    ) {
      throw new Error("De Woordenslang-status van de server is ongeldig.");
    }
    document.getElementById("gg-word-snake-count").textContent = String(state.word_count);
    const status = document.getElementById("gg-word-snake-status");
    status.classList.remove("error");
    const actor = typeof state.last_actor_nickname === "string" ? state.last_actor_nickname : "";
    const action = result || state.last_action;
    if (action === "accepted") {
      const nextLetter = state.last_word ? state.last_word.slice(-1) : "";
      status.textContent = `${actor} speelde “${state.last_word}”. ${state.word_count} woorden in ronde ${state.round_number}. ${nextLetter ? `Volgende woord begint met ${nextLetter}.` : ""}`;
    } else if (action === "wrong_letter") {
      status.textContent = `${actor} gebruikte niet de juiste beginletter. De ketting is opnieuw gestart.`;
    } else if (action === "repeat") {
      status.textContent = `${actor} herhaalde een woord. De ketting is opnieuw gestart.`;
    } else if (action === "same_player") {
      status.textContent = `${actor} speelde twee keer na elkaar. De ketting is opnieuw gestart.`;
    } else {
      status.textContent = state.last_word
        ? `Ronde ${state.round_number} · ${state.word_count} woorden. Begin met ${state.last_word.slice(-1)}.`
        : `Ronde ${state.round_number}. Begin de woordketting met een woord.`;
    }
  }

  async function refreshWordSnakeWindow() {
    if (
      wordSnakeRefreshBusy ||
      !document.getElementById(WORD_SNAKE_MODAL_ID)?.classList.contains("open")
    )
      return;
    wordSnakeRefreshBusy = true;
    try {
      const [state, messages] = await Promise.all([
        chatCall("word-snake-state"),
        chatCall("word-snake-messages"),
      ]);
      renderWordSnakeState(state);
      renderCountingMessages(
        messages,
        "gg-word-snake-messages",
        "Nog geen woorden. Begin samen de woordketting!",
        false
      );
    } catch (error) {
      setStatus("gg-word-snake-status", `Woordenslang laden mislukt: ${error.message}`, true);
    } finally {
      wordSnakeRefreshBusy = false;
    }
  }

  async function submitWordSnake(event) {
    event.preventDefault();
    if (!currentUserId || isBanned || wordSnakeSubmitting) return;
    const input = document.getElementById("gg-word-snake-input");
    const word = input.value.trim();
    if (!word || word.length > 24) {
      setStatus("gg-word-snake-status", "Vul een woord van maximaal 24 letters in.", true);
      return;
    }
    wordSnakeSubmitting = true;
    const button = document.getElementById("gg-word-snake-send");
    button.disabled = true;
    try {
      const result = await chatCall("word-snake-submit", { word });
      renderWordSnakeState(result, result.result);
      input.value = "";
      await refreshWordSnakeWindow();
    } catch (error) {
      setStatus("gg-word-snake-status", `Woord versturen mislukt: ${error.message}`, true);
    } finally {
      wordSnakeSubmitting = false;
      button.disabled = false;
      input.focus();
    }
  }

  async function loadSettings() {
    const settings = await storageGet(CHAT_SETTINGS_KEY);
    nickname = accountNickname;
    const input = document.getElementById("gg-chat-nickname");
    if (input) input.value = nickname;
    updateAvatarPreview();
    currentRoom = chatRooms.some((room) => room.room_id === settings?.room)
      ? settings.room
      : CHAT_ROOM;
    document.getElementById("gg-chat-room").value = currentRoom;
  }

  async function loadChatPreferences() {
    try {
      const settings = await storageGet(CHAT_SETTINGS_KEY);
      chatAccent = /^#[0-9a-f]{6}$/i.test(settings?.accent || "") ? settings.accent : "";
      showSendButton = settings?.showSendButton !== false;
      hideRulesForMe =
        settings?.hideRulesForMe === true && settings.hideRulesForMeUserId === currentUserId;
      const hideRulesInput = document.getElementById("gg-chat-hide-rules");
      if (hideRulesInput) hideRulesInput.checked = hideRulesForMe;
      applyChatPreferences();
    } catch (error) {
      setStatus("gg-chat-auth-status", `Chatinstellingen laden mislukt: ${error.message}`, true);
    }
  }

  async function loadBadgeVisibility() {
    const setting = document.getElementById("gg-chat-hide-badge-setting");
    const checkbox = document.getElementById("gg-chat-hide-badge");
    if (!canModerate) {
      setting.hidden = true;
      checkbox.checked = false;
      hideRoleBadge = false;
      return;
    }
    setting.hidden = false;
    try {
      hideRoleBadge = (await chatCall("badge-visibility")) === true;
      checkbox.checked = hideRoleBadge;
    } catch (error) {
      setStatus("gg-chat-auth-status", `Badge-instelling laden mislukt: ${error.message}`, true);
    }
  }

  async function updateVerifiedBadge(event) {
    const checkbox = event.currentTarget;
    const previous = showVerifiedBadge;
    checkbox.disabled = true;
    try {
      await chatCall("set-verified-badge", { enabled: checkbox.checked });
      showVerifiedBadge = checkbox.checked;
      renderBadgeRoleOptions();
      if (joined) await refreshMessages();
      setStatus(
        "gg-chat-status",
        showVerifiedBadge
          ? "Je verified-badge wordt getoond in plaats van je rolbadge."
          : "Je rolbadge wordt weer getoond."
      );
    } catch (error) {
      checkbox.checked = previous;
      setStatus("gg-chat-status", `Badge-instelling opslaan mislukt: ${error.message}`, true);
    } finally {
      checkbox.disabled = !isOwner;
    }
  }

  function renderBadgeRoleOptions() {
    const setting = document.getElementById("gg-chat-badge-role-setting");
    const select = document.getElementById("gg-chat-badge-role");
    if (!setting || !select) return;
    const hasCustomBadge = badgeOptions.some((option) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(option.value)
    );
    setting.hidden = showVerifiedBadge || (badgeOptions.length < 2 && !hasCustomBadge);
    select.replaceChildren();
    badgeOptions.forEach((optionData) => {
      const option = document.createElement("option");
      option.value = optionData.value;
      option.textContent = optionData.label;
      select.appendChild(option);
    });
    if (selectedBadgeRole && badgeOptions.some((option) => option.value === selectedBadgeRole)) {
      select.value = selectedBadgeRole;
    }
  }

  async function updateBadgeRole(event) {
    const select = event.currentTarget;
    const previous = selectedBadgeRole;
    const next = select.value;
    try {
      await chatCall("set-badge-role", { role: next });
      selectedBadgeRole = next;
      setStatus("gg-chat-status", "Je zichtbare rolbadge is bijgewerkt.");
      if (joined) await refreshMessages();
    } catch (error) {
      select.value = previous;
      setStatus("gg-chat-status", `Badge wijzigen mislukt: ${error.message}`, true);
    }
  }

  async function updateBadgeVisibility(event) {
    const checkbox = event.currentTarget;
    if (!canAccessModChat) {
      checkbox.checked = false;
      return;
    }
    const previousValue = hideRoleBadge;
    hideRoleBadge = checkbox.checked;
    try {
      await chatCall("set-badge-visibility", { hidden: hideRoleBadge });
      setStatus(
        "gg-chat-status",
        hideRoleBadge
          ? "Je rolbadge is nu voor iedereen verborgen."
          : "Je rolbadge is nu weer zichtbaar."
      );
      if (joined) await refreshMessages();
    } catch (error) {
      hideRoleBadge = previousValue;
      checkbox.checked = previousValue;
      setStatus("gg-chat-status", error.message, true);
    }
  }

  async function startChat(view = "chat") {
    try {
      const auth = await chatCall("status");
      setAuthState(auth);
      await loadChatPreferences();
      await loadBadgeVisibility();
      if (!auth.signedIn || auth.isBanned) {
        showChatModal();
        if (["logs", "bans", "owner-themes", "owner-icons"].includes(view)) {
          setStatus(
            "gg-chat-auth-status",
            auth.isBanned
              ? "Dit account heeft geen toegang tot de chat."
              : view === "logs"
                ? "Log in met een moderator- of adminaccount om het logboek te openen."
                : view === "bans"
                  ? "Log in met een moderator- of adminaccount om gebande accounts te beheren."
                  : "Log in met een owneraccount om deze beheertools te openen.",
            true
          );
        }
        return;
      }
      if (view === "chat" && !accountNickname) {
        showChatNameGate();
        return;
      }
      try {
        await loadCustomEmojis();
      } catch (error) {
        setStatus("gg-chat-auth-status", `Emoji's laden mislukt: ${error.message}`, true);
      }
      if (
        view === "chat" &&
        !rulesAcceptedForOpening &&
        !activeMute &&
        !isBanned &&
        !rulesAcceptedThisWeek() &&
        !(hideRulesForMe && (isOwner || isAdmin))
      ) {
        showChatRulesGate();
        return;
      }
      try {
        await loadMentionOptions();
      } catch (error) {
        mentionOptions = [];
        setStatus("gg-chat-status", `Mentionopties laden mislukt: ${error.message}`, true);
      }
      await updateMentionBadge(view === "chat");
      if (!mentionBadgeTimer) {
        mentionBadgeTimer = setInterval(() => updateMentionBadge(), 30000);
      }
      if (view === "word-alerts") {
        if (!canModerate) {
          setStatus(
            "gg-chat-auth-status",
            "Alleen moderators, admins en de owner kunnen woordfiltermeldingen bekijken.",
            true
          );
          return;
        }
        await loadWordAlerts();
        return;
      }
      if (view === "blocked-words") {
        if (!canManageBlockedWords) {
          setStatus(
            "gg-chat-auth-status",
            "Je hebt geen rechten om geblokkeerde woorden te beheren.",
            true
          );
          return;
        }
        document.getElementById("gg-chat-main").hidden = true;
        document.getElementById("gg-chat-owner-panel").hidden = true;
        document.getElementById("gg-chat-owner-mutes-panel").hidden = true;
        document.getElementById("gg-chat-owner-themes-panel").hidden = true;
        document.getElementById("gg-chat-roles-panel").hidden = true;
        document.getElementById("gg-chat-blocked-words-panel").hidden = false;
        await loadBlockedWords();
        await loadWhitelist();
        return;
      }
      if (view === "logs") {
        if (!isModerator) {
          setStatus(
            "gg-chat-auth-status",
            "Alleen moderators en admins kunnen het logboek bekijken.",
            true
          );
          return;
        }
        document.getElementById("gg-chat-admin-tools").hidden = false;
        await loadLogs();
        return;
      }
      if (view === "bans") {
        if (!canManageBans) {
          setStatus("gg-chat-auth-status", "Je hebt geen rechten om gebande accounts te beheren.", true);
          return;
        }
        document.getElementById("gg-chat-bans-area").hidden = false;
        await loadBans();
        return;
      }
      if (view === "owner-themes") {
        if (!isOwner) {
          setStatus(
            "gg-chat-auth-status",
            "Alleen owners kunnen de thema-bibliotheek beheren.",
            true
          );
          return;
        }
        await openOwnerThemes(true);
        return;
      }
      if (view === "owner-icons") {
        if (!canManageEmojis) {
          setStatus("gg-chat-auth-status", "Je hebt geen rechten om community-iconen te beheren.", true);
          return;
        }
        await loadSettings();
        await openOwnerSettings();
        const ownerPanel = document.getElementById("gg-chat-owner-panel");
        ownerPanel.querySelector(".gg-chat-admin-actions").hidden = true;
        ownerPanel.querySelector("#gg-chat-custom-emoji-tools strong").textContent =
          "Community-iconen toevoegen";
        document.getElementById("gg-chat-custom-emoji-submit").textContent = "Icoon toevoegen";
        ownerPanel.querySelectorAll(".gg-chat-admin-section").forEach((section) => {
          section.hidden = section.id !== "gg-chat-custom-emoji-tools";
        });
        document.getElementById("gg-chat-user-directory").hidden = true;
        document.getElementById("gg-chat-owner-description").textContent =
          "Beheer afbeeldingen in de community-iconenbibliotheek.";
        return;
      }
      if (view === "owner-settings") {
        if (
          !isOwner &&
          !canManageUsers &&
          !canAssignRoles &&
          !canManageRooms &&
          !canManageChatRules &&
          !canManageEmojis
        ) {
          setStatus("gg-chat-auth-status", "Je hebt geen rechten om chatbeheer te openen.", true);
          return;
        }
        await loadSettings();
        document.getElementById("gg-chat-custom-emoji-tools").hidden = !isOwner;
        await openOwnerSettings();
        return;
      }
      if (view === "owner-mutes") {
        if (!canModerate) {
          setStatus("gg-chat-auth-status", "Je mag gedempte gebruikers niet beheren.", true);
          return;
        }
        document.getElementById("gg-chat-main").hidden = true;
        document.getElementById("gg-chat-owner-panel").hidden = true;
        document.getElementById("gg-chat-owner-mutes-panel").hidden = false;
        await loadOwnerMutes();
        return;
      }
      await loadSettings();
      const input = document.getElementById("gg-chat-nickname");
      input.value = accountNickname;
      await connect();
    } catch (error) {
      showChatModal();
      try {
        setAuthState({ signedIn: false });
      } catch (stateError) {
        console.error("Chatstatus herstellen mislukt:", stateError);
      }
      setStatus("gg-chat-auth-status", error.message, true);
    }
  }

  async function oauthLogin(provider) {
    const providerName =
      provider === "google"
        ? "Google"
        : provider === "github"
          ? "GitHub"
          : provider === "discord"
            ? "Discord"
            : "";
    if (!providerName) {
      setStatus("gg-chat-auth-status", "Deze aanmeldmethode wordt niet ondersteund.", true);
      return;
    }
    const buttons = [...document.querySelectorAll("[data-auth-provider]")];
    buttons.forEach((button) => {
      button.disabled = true;
    });
    setStatus("gg-chat-auth-status", `${providerName}-aanmelding openen…`);
    try {
      const result = await chatCall("oauth-login", { provider });
      setAuthState(result);
      setStatus("gg-chat-auth-status", "");
      if (result.isBanned) return;
      await loadCustomEmojis();
      await loadSettings();
      showChatModal();
      await startChat(requestedChatView);
    } catch (error) {
      setStatus("gg-chat-auth-status", error.message, true);
    } finally {
      buttons.forEach((button) => {
        button.disabled = false;
      });
    }
  }

  async function logout() {
    setAuthState({ signedIn: false });
    try {
      await chatCall("logout");
      setStatus("gg-chat-auth-status", "Je bent uitgelogd.");
    } catch (error) {
      setStatus("gg-chat-auth-status", error.message, true);
    }
  }

  async function connect() {
    stopPolling();
    closeCounting();
    closeGuessNumber();
    closeWordSnake();
    joined = false;
    connected = false;
    updateConnectionControls();
    document.getElementById("gg-chat-send").disabled = true;
    currentRoom = document.getElementById("gg-chat-room").value;
    document.getElementById("gg-chat-room").value = currentRoom;
    const name = document.getElementById("gg-chat-nickname").value.trim();
    if (!accountNickname) {
      setStatus(
        "gg-chat-status",
        "Open Mijn profiel en kies Profiel aanpassen om eerst je chatnaam in te stellen.",
        true
      );
      return;
    }
    if (!name || name.length > 24) {
      setStatus("gg-chat-status", "Vul een naam in van maximaal 24 tekens.", true);
      return;
    }
    try {
      await chatCall("validate-nickname", { nickname: name });
      waitingForNameApproval = false;
      stopNameApprovalPolling();
    } catch (error) {
      if (error.message.includes("chatnaam bevat een geblokkeerd woord")) {
        waitingForNameApproval = true;
        startNameApprovalPolling();
      }
      setStatus("gg-chat-status", error.message, true);
      return;
    }
    nickname = name;
    setStatus("gg-chat-status", `Verbinden met ${roomName(currentRoom)}…`);
    try {
      await saveChatPreferences({ room: currentRoom });
      joined = true;
      updateConnectionControls();
      await refreshMessages();
      startRoomPresence();
      if (!pollTimer) pollTimer = setInterval(refreshMessages, 4000);
      startTypingPolling();
    } catch (error) {
      setStatus("gg-chat-status", error.message, true);
    } finally {
      updateConnectionControls();
    }
  }

  async function refreshMessages() {
    if (!joined || busy || document.querySelector("#gg-chat-messages .gg-chat-edit-form")) return;
    const room = currentRoom;
    busy = true;
    try {
      if (Date.now() - customEmojiLoadedAt >= 60000) {
        try {
          await loadCustomEmojis();
        } catch (error) {
          setStatus("gg-chat-auth-status", `Emoji's vernieuwen mislukt: ${error.message}`, true);
        }
      }
      const [messages, pinnedMessages] = await Promise.all([
        chatCall("list", { room }),
        chatCall("pinned-list", { room }),
      ]);
      if (room !== currentRoom || !joined) return;
      renderPinnedMessages(pinnedMessages);
      renderMessages(messages);
      connected = true;
      setStatus(
        "gg-chat-status",
        activeMute
          ? `Je bent tijdelijk gedempt${muteReason ? `: ${muteReason}` : ""}. Je kunt berichten lezen maar niet versturen.`
          : `Verbonden met ${roomName(room)}.`
      );
      document.getElementById("gg-chat-send").disabled = activeMute;
    } catch (error) {
      connected = false;
      closeCounting();
      closeGuessNumber();
      closeWordSnake();
      if (room === currentRoom) setStatus("gg-chat-status", error.message, true);
      document.getElementById("gg-chat-send").disabled = true;
    } finally {
      busy = false;
    }
  }

  function startNameApprovalPolling() {
    if (nameApprovalTimer) return;
    nameApprovalTimer = setInterval(syncApprovedNickname, 5000);
  }

  function stopNameApprovalPolling() {
    if (nameApprovalTimer) clearInterval(nameApprovalTimer);
    nameApprovalTimer = null;
  }

  async function syncApprovedNickname() {
    const waitingInChat = document.getElementById(CHAT_MODAL_ID)?.classList.contains("open");
    const waitingInProfile = profileModal?.classList.contains("open");
    if (!waitingForNameApproval || (!waitingInProfile && !waitingInChat)) {
      stopNameApprovalPolling();
      return;
    }
    try {
      const profile = await chatCall("own-name");
      if (
        typeof profile?.nickname !== "string" ||
        !profile.nickname ||
        profile.nickname === accountNickname
      )
        return;
      accountNickname = profile.nickname;
      nickname = profile.nickname;
      document.getElementById("gg-chat-nickname").value = profile.nickname;
      updateAvatarPreview();
      const profileNameInput = profileModal?.querySelector("#gg-chat-profile-name-input");
      if (profileNameInput) profileNameInput.value = profile.nickname;
      waitingForNameApproval = false;
      stopNameApprovalPolling();
      const profileMessage = profileModal?.querySelector(".gg-chat-profile-message");
      if (profileMessage)
        profileMessage.textContent = `Een moderator heeft je naam goedgekeurd: ${profile.nickname}.`;
      setStatus(
        "gg-chat-status",
        `Een moderator heeft je chatnaam goedgekeurd: ${profile.nickname}.`
      );
      if (joined) await connect();
    } catch (error) {
      setStatus("gg-chat-status", `Naamgoedkeuring controleren mislukt: ${error.message}`, true);
    }
  }

  // Geblokkeerd bericht: alleen zichtbaar voor moderators, met [allow message].
  function createBlockedMessageRow(message) {
    const row = document.createElement("div");
    row.className = "gg-chat-msg-row gg-chat-blocked-msg";
    const item = document.createElement("article");
    item.className = "gg-chat-msg";
    const head = document.createElement("div");
    head.className = "gg-chat-msg-head";
    const name = document.createElement("strong");
    name.className = "gg-chat-msg-name";
    name.textContent = message.nickname || "Gebruiker";
    const tag = document.createElement("span");
    tag.className = "gg-chat-blocked-tag";
    tag.textContent = "Geblokkeerd · alleen voor mods";
    const time = document.createElement("time");
    time.className = "gg-chat-time";
    const date = new Date(message.created_at);
    if (!Number.isNaN(date.getTime())) {
      time.dateTime = date.toISOString();
      time.textContent = new Intl.DateTimeFormat("nl-BE", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(date);
    }
    head.append(name, tag, time);
    const body = document.createElement("div");
    body.className = "gg-chat-msg-body";
    const content = document.createElement("p");
    content.className = "gg-chat-content";
    content.textContent = message.content || "";
    const allow = document.createElement("button");
    allow.type = "button";
    allow.className = "gg-chat-allow-blocked";
    allow.textContent = "[allow message]";
    allow.addEventListener("click", async () => {
      allow.disabled = true;
      allow.textContent = "Bezig…";
      try {
        await chatCall("allow-blocked-message", { attemptId: message.attempt_id });
        const messages = await chatCall("list", { room: currentRoom });
        renderMessages(messages);
      } catch (error) {
        allow.disabled = false;
        allow.textContent = "[allow message]";
        setStatus("gg-chat-status", error.message, true);
      }
    });
    const line = document.createElement("div");
    line.className = "gg-chat-blocked-line";
    line.append(content, allow);
    if (message.matched_word && canManageBlockedWords) {
      const allowWord = document.createElement("button");
      allowWord.type = "button";
      allowWord.className = "gg-chat-allow-blocked";
      allowWord.textContent = "[woord toelaten]";
      allowWord.title = `Haal ‘${message.matched_word}’ uit het chatfilter`;
      allowWord.addEventListener("click", async () => {
        allowWord.disabled = true;
        allowWord.textContent = "Bezig…";
        try {
          await chatCall("owner-remove-blocked-word", { word: message.matched_word });
          allowWord.textContent = `‘${message.matched_word}’ toegelaten`;
        } catch (error) {
          allowWord.disabled = false;
          allowWord.textContent = "[woord toelaten]";
          setStatus("gg-chat-status", error.message, true);
        }
      });
      line.append(allowWord);
    }
    body.appendChild(line);
    item.append(head, body);
    row.appendChild(item);
    return row;
  }

  function renderMessages(messages) {
    const list = document.getElementById("gg-chat-messages");
    const wasAtBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
    currentMessages = Array.isArray(messages) ? messages : [];
    const query = document
      .getElementById("gg-chat-message-search")
      .value.trim()
      .toLocaleLowerCase();
    const filteredMessages = query
      ? currentMessages.filter((message) =>
          `${message.nickname || ""} ${message.content || ""}`.toLocaleLowerCase().includes(query)
        )
      : currentMessages;
    document.getElementById("gg-chat-message-count").textContent = query
      ? `${filteredMessages.length} van ${currentMessages.length} berichten`
      : `${currentMessages.length} berichten`;
    list.replaceChildren();
    if (!filteredMessages.length) {
      const empty = document.createElement("div");
      empty.className = "gg-chat-empty";
      empty.textContent = query ? "Geen berichten gevonden." : "Nog geen berichten.";
      list.appendChild(empty);
      updateJumpToLatestVisibility();
      return;
    }
    filteredMessages.forEach((message) => {
      if (message.blocked_pending) {
        list.appendChild(createBlockedMessageRow(message));
        return;
      }
      const row = document.createElement("div");
      row.className = "gg-chat-msg-row";
      const item = document.createElement("article");
      item.className = "gg-chat-msg";
      item.classList.toggle("gg-chat-msg-pending", Boolean(message.pending_local));
      item.classList.toggle("gg-chat-msg-pinned", Boolean(message.pinned_at));
      const head = document.createElement("div");
      head.className = "gg-chat-msg-head";
      const body = document.createElement("div");
      body.className = "gg-chat-msg-body";
      const author = document.createElement("button");
      author.type = "button";
      author.className = "gg-chat-msg-name gg-chat-profile-trigger";
      author.textContent = message.nickname || "Gebruiker";
      applyRoleNameStyle(author, message);
      author.addEventListener("click", () => openMessageProfile(message));
      head.appendChild(author);
      if (message.is_verified_badge) {
        const verified = document.createElement("span");
        verified.className = "gg-chat-verified";
        verified.textContent = "✓";
        verified.setAttribute("role", "img");
        verified.setAttribute("aria-label", "Geverifieerd account");
        verified.title = "Geverifieerd account";
        head.appendChild(verified);
      } else if (!message.is_verified_badge && !message.is_badge_hidden && message.badge_label) {
        const badge = document.createElement("span");
        badge.className = "gg-chat-role";
        applyCustomRoleBadgeStyle(badge, message);
        head.appendChild(badge);
      } else if (!message.is_verified_badge && !message.is_badge_hidden && message.is_owner) {
        const badge = document.createElement("span");
        badge.className = "gg-chat-role gg-chat-role-owner";
        badge.textContent = "OWNER";
        head.appendChild(badge);
      } else if (!message.is_verified_badge && !message.is_badge_hidden && message.is_admin) {
        const badge = document.createElement("span");
        badge.className = "gg-chat-admin";
        badge.textContent = "ADMIN";
        head.appendChild(badge);
      } else if (!message.is_verified_badge && !message.is_badge_hidden && message.is_moderator) {
        const badge = document.createElement("span");
        badge.className = "gg-chat-role gg-chat-role-moderator";
        badge.textContent = "MOD";
        head.appendChild(badge);
      }
      const time = document.createElement("time");
      time.className = "gg-chat-time";
      const date = new Date(message.created_at);
      if (!Number.isNaN(date.getTime())) {
        time.dateTime = date.toISOString();
        time.textContent = new Intl.DateTimeFormat("nl-BE", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(date);
      }
      head.appendChild(time);
      const content = document.createElement("p");
      content.className = "gg-chat-content";
      appendMessageContent(content, message.content || "");
      if (message.edited_at) {
        const edited = document.createElement("span");
        edited.className = "gg-chat-edited";
        edited.textContent = " (bewerkt)";
        edited.title = `Bewerkt op ${new Intl.DateTimeFormat("nl-BE", { dateStyle: "short", timeStyle: "short" }).format(new Date(message.edited_at))}`;
        content.appendChild(edited);
      }
      if (message.reply_to_message_id && message.reply_to_content) {
        const quote = document.createElement("blockquote");
        quote.className = "gg-chat-reply-quote";
        const quoteAuthor = document.createElement("strong");
        quoteAuthor.textContent = message.reply_to_nickname || "Gebruiker";
        const quoteContent = document.createElement("span");
        quoteContent.textContent = message.reply_to_content;
        quote.append(quoteAuthor, quoteContent);
        body.appendChild(quote);
      }
      const reactionList = document.createElement("div");
      reactionList.className = "gg-chat-reaction-list";
      const reply = document.createElement("button");
      reply.type = "button";
      reply.className = "gg-chat-icon-action";
      reply.innerHTML =
        '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5 3.5 9.5 8 14"/><path d="M4 9.5h6a6 6 0 0 1 6 6"/></svg>';
      reply.title = "Antwoorden";
      reply.setAttribute("aria-label", `Antwoorden op ${message.nickname || "dit bericht"}`);
      reply.addEventListener("click", () => {
        setReplyTarget(message);
        document.getElementById("gg-chat-content").focus();
      });
      const report = createReportButton(message);
      const reactions = Array.isArray(message.reactions) ? message.reactions : [];
      reactions.forEach((reaction) => {
        if (!UNICODE_EMOJI_SET.has(reaction.emoji) || !Number.isInteger(Number(reaction.count)))
          return;
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "gg-chat-reaction";
        chip.setAttribute("aria-pressed", String(reaction.reacted_by_me === true));
        chip.setAttribute("aria-label", `${reaction.emoji}, ${reaction.count} reacties`);
        chip.title = `${reaction.count} ${Number(reaction.count) === 1 ? "reactie" : "reacties"} · klik om jouw reactie te wisselen`;
        const emoji = document.createElement("span");
        emoji.className = "gg-chat-reaction-emoji";
        emoji.textContent = reaction.emoji;
        const count = document.createElement("span");
        count.className = "gg-chat-reaction-count";
        count.textContent = String(reaction.count);
        chip.append(emoji, count);
        chip.addEventListener("click", () => toggleMessageReaction(message, reaction.emoji));
        reactionList.appendChild(chip);
      });
      const addReaction = document.createElement("button");
      addReaction.type = "button";
      addReaction.className = "gg-chat-icon-action";
      addReaction.innerHTML =
        '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M7 12s1.1 1.5 3 1.5 3-1.5 3-1.5"/><path d="M7.2 8h.1m5.4 0h.1"/></svg>';
      addReaction.title = "Emoji-reactie toevoegen";
      addReaction.setAttribute("aria-label", "Emoji-reactie toevoegen");
      addReaction.setAttribute("aria-expanded", "false");
      const picker = document.createElement("span");
      picker.className = "gg-chat-reaction-picker";
      picker.setAttribute("role", "group");
      picker.setAttribute("aria-label", "Kies een emoji-reactie");
      picker.hidden = true;
      picker.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        picker.hidden = true;
        addReaction.setAttribute("aria-expanded", "false");
        addReaction.focus();
      });
      addReaction.addEventListener("click", () => {
        const opening = picker.hidden;
        document.querySelectorAll(".gg-chat-reaction-picker").forEach((otherPicker) => {
          if (otherPicker !== picker) {
            otherPicker.hidden = true;
            otherPicker.replaceChildren();
          }
        });
        document
          .querySelectorAll(".gg-chat-icon-action[aria-expanded='true']")
          .forEach((otherButton) => {
            if (otherButton !== addReaction) otherButton.setAttribute("aria-expanded", "false");
          });
        if (opening && !picker.childElementCount) {
          picker.appendChild(
            createEmojiChooser((emoji) => {
              picker.hidden = true;
              addReaction.setAttribute("aria-expanded", "false");
              picker.replaceChildren();
              toggleMessageReaction(message, emoji);
            })
          );
        }
        if (!opening) picker.replaceChildren();
        picker.hidden = !picker.hidden;
        addReaction.setAttribute("aria-expanded", String(!picker.hidden));
      });
      body.append(content);
      if (reactionList.childElementCount) body.appendChild(reactionList);
      let messageActions = null;
      if (
        (canModerate && message.user_id && message.user_id !== currentUserId) ||
        (message.user_id && message.user_id === currentUserId)
      ) {
        messageActions = document.createElement("span");
        messageActions.className = "gg-chat-message-actions";
        if (message.user_id === currentUserId) {
          const edit = document.createElement("button");
          edit.className = "gg-chat-mod gg-chat-mod-icon";
          edit.type = "button";
          edit.title = "Bericht bewerken";
          edit.setAttribute("aria-label", "Bericht bewerken");
          edit.innerHTML =
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19.8 7.7l-3.5-3.5zM14.8 5.7l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          edit.addEventListener("click", () => showMessageEditor(message, body));
          messageActions.appendChild(edit);
        }
        if (canModerate && message.user_id !== currentUserId) {
          const mute = document.createElement("button");
          mute.className = "gg-chat-mod gg-chat-mod-icon";
          mute.type = "button";
          mute.title = "Dempen";
          mute.setAttribute("aria-label", "Dempen");
          mute.innerHTML =
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m5.2 7.1 5-5 6.7 6.7-5 5zM3.8 8.5l1.4-1.4 8.1 8.1-1.4 1.4zM2 20.6l6.3-6.3 2.1 2.1-6.3 6.3zM1 23h11v-2H1z"/></svg>';
          mute.addEventListener("click", () => moderate("mute", message));
          messageActions.appendChild(mute);
          if (canManageBans) {
            const ban = document.createElement("button");
            ban.className = "gg-chat-mod gg-chat-mod-icon gg-chat-mod-icon-ban";
            ban.type = "button";
            ban.title = "Bannen";
            ban.setAttribute("aria-label", "Bannen");
            ban.innerHTML =
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 12h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
            ban.addEventListener("click", () => moderate("ban", message));
            messageActions.appendChild(ban);
          }
        }
      }
      if (canModerate) {
        messageActions = messageActions || document.createElement("span");
        messageActions.className = "gg-chat-message-actions";
        const remove = document.createElement("button");
        remove.className = "gg-chat-mod gg-chat-mod-icon gg-chat-mod-icon-delete";
        remove.type = "button";
        remove.title = "Bericht verwijderen";
        remove.setAttribute("aria-label", "Bericht verwijderen");
        remove.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 3h6l1 2h5v2H3V5h5zm-4 6h14l-1 12H6zm4 2v8h1v-8zm5 0v8h1v-8z"/></svg>';
        remove.addEventListener("click", () => moderate("delete", message));
        messageActions.appendChild(remove);
      }
      if (canPinMessages) {
        messageActions = messageActions || document.createElement("span");
        messageActions.className = "gg-chat-message-actions";
        const pin = document.createElement("button");
        pin.className = "gg-chat-mod gg-chat-mod-icon";
        pin.type = "button";
        pin.title = message.pinned_at ? "Bericht losmaken" : "Bericht vastmaken";
        pin.setAttribute("aria-label", pin.title);
        pin.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 3 6 0 1 6 3 2v2H5v-2l3-2zM12 13v8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        pin.addEventListener("click", () => setMessagePinned(message, !message.pinned_at));
        messageActions.appendChild(pin);
      }
      const avatar = createMessageAvatar(message);
      const avatarButton = document.createElement("button");
      avatarButton.type = "button";
      avatarButton.className = "gg-chat-avatar-trigger";
      avatarButton.setAttribute(
        "aria-label",
        `Bekijk profiel van ${message.nickname || "Gebruiker"}`
      );
      avatarButton.appendChild(avatar);
      avatarButton.addEventListener("click", () => openMessageProfile(message));
      item.appendChild(avatarButton);
      body.prepend(head);
      item.appendChild(body);
      const controls = document.createElement("div");
      controls.className = "gg-chat-message-controls";
      if (messageActions) controls.appendChild(messageActions);
      controls.append(reply, report, addReaction, picker);
      row.append(item, controls);
      list.appendChild(row);
    });
    if (wasAtBottom) list.scrollTop = list.scrollHeight;
    updateJumpToLatestVisibility();
  }

  function updateJumpToLatestVisibility() {
    const list = document.getElementById("gg-chat-messages");
    const button = document.getElementById("gg-chat-jump-latest");
    if (!list || !button) return;
    button.hidden = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
  }

  function getContrastTextColor(hexColor) {
    const channels = hexColor.slice(1).match(/.{2}/g);
    if (!channels || channels.length !== 3) return "#202938";
    const luminance = channels
      .map((channel) => parseInt(channel, 16) / 255)
      .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
      .reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
    return luminance > 0.179 ? "#202938" : "#fff";
  }

  function applyCustomRoleBadgeStyle(element, roleData, withLabel = false) {
    const permissions = roleData?.permissions && typeof roleData.permissions === "object" ? roleData.permissions : {};
    let emojiId = String(roleData?.badge_emoji || permissions.badge_emoji || "").trim();
    let label = String(roleData?.badge_label || roleData?.name || "Rol").trim();
    const token = /^:yalsify_([0-9a-f-]{36}):\s*/i.exec(label);
    if (!emojiId && token) emojiId = token[1].toLowerCase();
    if (token) label = label.slice(token[0].length);
    element.replaceChildren();
    element.classList.remove("gg-chat-emoji-only-badge");
    const emoji = customEmojis.find((item) => item.emoji_id === emojiId);
    if (emoji) {
      if (!withLabel) element.classList.add("gg-chat-emoji-only-badge");
      const image = document.createElement("img");
      image.src = emoji.image_url;
      image.alt = "";
      image.className = "gg-chat-role-badge-emoji";
      element.appendChild(image);
      if (withLabel) {
        element.style.display = "inline-flex";
        element.style.alignItems = "center";
        element.style.gap = "5px";
        element.appendChild(document.createTextNode(label));
      }
    } else if (emojiId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(emojiId)) {
      if (!withLabel) element.classList.add("gg-chat-emoji-only-badge");
      element.appendChild(document.createTextNode(withLabel ? `${emojiId} ${label}` : emojiId));
    } else {
      element.appendChild(document.createTextNode(label));
    }

    const color1 = /^#[0-9a-f]{6}$/i.test(roleData?.badge_color || "") ? roleData.badge_color : "#ff520e";
    element.style.removeProperty("background");
    element.style.removeProperty("background-color");
    element.style.removeProperty("background-image");
    element.style.removeProperty("color");
    element.style.backgroundColor = color1;
    element.style.color = getContrastTextColor(color1);
  }

  function applyRoleNameStyle(element, message) {
    if (!message?.badge_label || message.is_badge_hidden || message.is_verified_badge) return;
    const color1 = /^#[0-9a-f]{6}$/i.test(message.badge_color || "") ? message.badge_color : "#ff520e";
    const color2 = /^#[0-9a-f]{6}$/i.test(message.badge_color_2 || "") ? message.badge_color_2 : "#ec4899";
    const effect = message.badge_effect || "solid";
    if (effect === "gradient" || effect === "rainbow") {
      element.style.setProperty("--role-c1", color1);
      element.style.setProperty("--role-c2", color2);
      element.classList.add(effect === "gradient" ? "gg-chat-name-effect-gradient" : "gg-chat-name-effect-rainbow");
    } else {
      element.style.color = color1;
    }
  }

  function renderRoleEmojiPicker(containerId, inputId) {
    const container = document.getElementById(containerId);
    const input = document.getElementById(inputId);
    if (!container || !input) return;
    container.replaceChildren();
    const options = [{ emoji_id: "", name: "Geen emoji", image_url: "" }, ...customEmojis];
    options.forEach((emoji) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gg-chat-role-emoji-choice";
      button.setAttribute("aria-pressed", String(input.value === emoji.emoji_id));
      button.setAttribute("aria-label", emoji.name);
      button.title = emoji.name;
      if (emoji.emoji_id) {
        const image = document.createElement("img");
        image.src = emoji.image_url;
        image.alt = "";
        button.appendChild(image);
      } else {
        button.textContent = "Geen";
      }
      button.addEventListener("click", () => {
        input.value = emoji.emoji_id;
        renderRoleEmojiPicker(containerId, inputId);
      });
      container.appendChild(button);
    });
    if (!customEmojis.length) {
      const note = document.createElement("span");
      note.className = "gg-chat-owner-status";
      note.textContent = "Upload eerst een emoji via ‘Eigen emoji's toevoegen’.";
      container.appendChild(note);
    }
  }

  function renderRoleEmojiPickers() {
    renderRoleEmojiPicker("gg-chat-role-emoji-picker", "gg-chat-role-emoji");
    renderRoleEmojiPicker("gg-chat-owner-role-emoji-picker", "gg-chat-owner-role-emoji");
  }

  function showMessageEditor(message, body) {
    if (body.querySelector(".gg-chat-edit-form")) return;
    const form = document.createElement("form");
    form.className = "gg-chat-edit-form";
    const input = document.createElement("textarea");
    input.className = "gg-chat-edit-input";
    input.maxLength = 1000;
    input.required = true;
    input.value = message.content || "";
    input.setAttribute("aria-label", "Bericht bewerken");
    const buttons = document.createElement("div");
    buttons.className = "gg-chat-edit-actions";
    const save = document.createElement("button");
    save.type = "submit";
    save.className = "gg-chat-mod";
    save.textContent = "Opslaan";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "gg-chat-mod";
    cancel.textContent = "Annuleren";
    cancel.addEventListener("click", () => {
      form.remove();
      refreshMessages();
    });
    buttons.append(save, cancel);
    form.append(input, buttons);
    body.appendChild(form);
    input.focus();
    input.addEventListener("input", () => input.setCustomValidity(""));
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const updatedContent = input.value.trim();
      if (!updatedContent || updatedContent.length > 1000) {
        input.setCustomValidity("Een bericht moet 1 tot 1000 tekens lang zijn.");
        input.reportValidity();
        return;
      }
      save.disabled = true;
      cancel.disabled = true;
      try {
        await chatCall("edit", { messageId: message.id, content: updatedContent });
        form.remove();
      } catch (error) {
        setStatus("gg-chat-status", `Bericht bewerken mislukt: ${error.message}`, true);
        save.disabled = false;
        cancel.disabled = false;
        return;
      }
      try {
        const messages = await chatCall("list", { room: currentRoom });
        renderMessages(messages);
        if (isModerator) await loadLogs();
        setStatus("gg-chat-status", "Bericht bewerkt.");
      } catch (error) {
        setStatus(
          "gg-chat-status",
          `Bericht is bewerkt, maar vernieuwen is mislukt: ${error.message}`,
          true
        );
      }
    });
  }

  function renderPinnedMessages(messages) {
    const list = document.getElementById("gg-chat-pinned");
    if (!list) return;
    list.replaceChildren();
    if (!Array.isArray(messages) || !messages.length) {
      list.hidden = true;
      return;
    }
    list.hidden = false;
    messages.forEach((message) => {
      const row = document.createElement("div");
      row.className = "gg-chat-pinned-item";
      const label = document.createElement("strong");
      label.textContent = `${message.nickname || "Gebruiker"}:`;
      const content = document.createElement("span");
      content.className = "gg-chat-pinned-content";
      content.textContent = message.content || "";
      content.title = message.content || "";
      row.append(label, content);
      if (canPinMessages) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "gg-chat-pinned-remove";
        remove.textContent = "Losmaken";
        remove.setAttribute(
          "aria-label",
          `Maak bericht van ${message.nickname || "gebruiker"} los`
        );
        remove.addEventListener("click", () => setMessagePinned({ id: message.id }, false));
        row.appendChild(remove);
      }
      list.appendChild(row);
    });
  }

  async function setMessagePinned(message, pinned) {
    if (!canPinMessages || !message?.id || !joined || !connected) return;
    try {
      await chatCall("pin-message", {
        room: currentRoom,
        messageId: message.id,
        pinned,
      });
      await refreshMessages();
      setStatus("gg-chat-status", pinned ? "Bericht vastgemaakt." : "Bericht losgemaakt.");
    } catch (error) {
      setStatus("gg-chat-status", `Bericht vastmaken mislukt: ${error.message}`, true);
    }
  }

  function setReplyTarget(message) {
    replyTarget = message && typeof message.id === "string" ? message : null;
    const preview = document.getElementById("gg-chat-reply-preview");
    const previewText = document.getElementById("gg-chat-reply-preview-text");
    if (!preview || !previewText) return;
    preview.hidden = !replyTarget;
    previewText.textContent = replyTarget
      ? `Antwoord aan ${replyTarget.nickname || "Gebruiker"}: ${replyTarget.content || ""}`
      : "";
  }

  async function toggleMessageReaction(message, emoji) {
    if (!joined || !connected || !message?.id || !UNICODE_EMOJI_SET.has(emoji)) return;
    try {
      await chatCall("react", { messageId: message.id, emoji, room: currentRoom });
      await refreshMessages();
    } catch (error) {
      setStatus("gg-chat-status", `Reactie opslaan mislukt: ${error.message}`, true);
    }
  }

  async function reportMessage(message, button) {
    if (button.disabled) return;
    if (!message?.id) {
      setStatus("gg-chat-status", "Dit bericht kon niet worden bepaald.", true);
      return;
    }
    if (!currentUserId) {
      setStatus("gg-chat-status", "Meld je aan om een chatbericht te melden.", true);
      return;
    }
    button.disabled = true;
    button.closest(".gg-chat-msg-row")?.querySelector(".gg-chat-report-status")?.remove();
    try {
      const reported = await chatCall("report-message", {
        messageId: message.id,
      });
      button.title = reported ? "Gemeld bij de moderators" : "Dit bericht is al gemeld";
      button.setAttribute("aria-label", button.title);
      const status = reported
        ? "Melding verstuurd naar de moderators."
        : "Je hebt dit bericht al gemeld.";
      showMessageReportStatus(button, status);
      setStatus("gg-chat-status", status);
    } catch (error) {
      button.disabled = false;
      showMessageReportStatus(button, `Bericht melden mislukt: ${error.message}`, true);
      setStatus("gg-chat-status", `Bericht melden mislukt: ${error.message}`, true);
    }
  }

  function showMessageReportStatus(button, text, isError = false) {
    const body = button.closest(".gg-chat-msg-row")?.querySelector(".gg-chat-msg-body");
    if (!body) return;
    const status = document.createElement("span");
    status.className = `gg-chat-report-status${isError ? " error" : ""}`;
    status.setAttribute("role", isError ? "alert" : "status");
    status.textContent = text;
    body.appendChild(status);
  }

  function createReportButton(message) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gg-chat-icon-action gg-chat-report-action";
    button.innerHTML =
      '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 17V3"/><path d="M4 4h10l-2 3 2 3H4"/></svg>';
    button.title = "Bericht melden";
    button.setAttribute(
      "aria-label",
      `Meld het bericht van ${message.nickname || "deze gebruiker"}`
    );
    button.addEventListener("click", () => reportMessage(message, button));
    return button;
  }

  function createMessageAvatar(message) {
    const name = message.nickname || "Gebruiker";
    if (message.avatar_url) {
      const image = document.createElement("img");
      image.className = "gg-chat-avatar";
      image.src = message.avatar_url;
      image.alt = "";
      image.loading = "lazy";
      image.addEventListener(
        "error",
        () => {
          const fallback = document.createElement("span");
          fallback.className = "gg-chat-avatar gg-chat-avatar-fallback";
          fallback.textContent = getNameInitials(name);
          setAvatarColor(fallback, name);
          image.replaceWith(fallback);
        },
        { once: true }
      );
      return image;
    }
    const fallback = document.createElement("span");
    fallback.className = "gg-chat-avatar gg-chat-avatar-fallback";
    fallback.textContent = getNameInitials(name);
    setAvatarColor(fallback, name);
    fallback.setAttribute("aria-label", `Initialen ${fallback.textContent}`);
    return fallback;
  }

  function hideBotCommandHelp() {
    const panel = document.getElementById("gg-chat-command-help");
    if (panel) {
      panel.hidden = true;
      panel.replaceChildren();
    }
  }

  function showBotCommandHelp(prefix) {
    const panel = document.getElementById("gg-chat-command-help");
    if (!panel) return;
    const commandGroups = [
      {
        title: "Gebruikers modereren",
        commands: [
          {
            name: "mute",
            usage: "<naam> <minuten> [reden]",
            description: "Demp een gebruiker (maximaal 7 dagen).",
          },
          { name: "unmute", usage: "<naam>", description: "Hef een actieve demping op." },
          {
            name: "ban",
            usage: "<naam> [reden]",
            description: "Blokkeer een gebruiker (admin/owner).",
          },
          { name: "unban", usage: "<naam>", description: "Hef een blokkering op (admin/owner)." },
          { name: "warn", usage: "<naam> <bericht>", description: "Stuur een waarschuwing." },
          {
            name: "kick",
            usage: "<naam>",
            description: "Verwijder de laatste 5 berichten van een gebruiker.",
          },
        ],
      },
      {
        title: "Chat beheren",
        commands: [
          { name: "slow", usage: "<seconden>", description: "Stel slowmode in (1–3600 seconden)." },
          { name: "slowoff", usage: "", description: "Schakel slowmode uit." },
          {
            name: "clear",
            usage: "<aantal>",
            description: "Verwijder maximaal 50 recente berichten.",
          },
        ],
      },
      {
        title: "Hulp",
        commands: [{ name: "help", usage: "", description: "Toon dit commando-overzicht." }],
      },
    ];
    const header = document.createElement("div");
    header.className = "gg-chat-command-help-head";
    const title = document.createElement("strong");
    title.textContent = "Botcommando’s";
    const close = document.createElement("button");
    close.type = "button";
    close.dataset.commandHelpClose = "true";
    close.setAttribute("aria-label", "Commando-overzicht sluiten");
    close.textContent = "×";
    header.append(title, close);
    const note = document.createElement("p");
    note.className = "gg-chat-command-help-note";
    note.textContent = `Klik op een commando om het in te vullen. Gebruik prefix ${prefix}. Alleen staff kan commando’s uitvoeren; ${prefix}ban en ${prefix}unban zijn voor admins en de owner.`;
    panel.replaceChildren(header);
    commandGroups.forEach((group) => {
      const section = document.createElement("section");
      section.className = "gg-chat-command-help-group";
      const heading = document.createElement("h3");
      heading.textContent = group.title;
      const list = document.createElement("div");
      list.className = "gg-chat-command-help-list";
      group.commands.forEach((command) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "gg-chat-command-help-item";
        button.dataset.commandExample = `${prefix}${command.name}${command.usage ? " " : ""}`;
        const syntax = document.createElement("code");
        syntax.textContent = `${prefix}${command.name}${command.usage ? ` ${command.usage}` : ""}`;
        const description = document.createElement("span");
        description.textContent = command.description;
        button.append(syntax, description);
        list.appendChild(button);
      });
      section.append(heading, list);
      panel.appendChild(section);
    });
    panel.appendChild(note);
    panel.hidden = false;
  }

  let blockedUntil = 0;
  function showBlockedWordPopup(word, sentContent, sentRoom) {
    const host = document.getElementById(CHAT_MODAL_ID);
    if (!host) return;
    host.querySelector(".gg-chat-word-popup")?.remove();
    blockedUntil = Date.now() + 3000;
    const popup = document.createElement("div");
    popup.className = "gg-chat-word-popup";
    popup.innerHTML = `<div class="gg-chat-word-popup-card" role="alertdialog" aria-live="assertive"><svg viewBox="0 0 256 256" aria-hidden="true">${BLOCK_ROSSI}</svg><h3></h3><p>Je kan over <span class="gg-chat-word-popup-secs">3</span> s weer chatten.</p><div class="gg-chat-word-popup-count">3</div></div>`;
    const title = popup.querySelector("h3");
    if (word) {
      title.append("Je woord ");
      const b = document.createElement("b");
      b.textContent = word;
      title.append(b, " is geblokkeerd.");
    } else {
      title.textContent = "Je bericht bevat een geblokkeerd woord.";
    }
    const canForce = Boolean(sentContent) && (isOwner || isAdmin || isModerator);
    let forceActions = null;
    if (canForce) {
      forceActions = document.createElement("div");
      forceActions.className = "gg-chat-word-popup-actions";
      const force = document.createElement("button");
      force.type = "button";
      force.textContent = "Bericht toch versturen";
      const close = document.createElement("button");
      close.type = "button";
      close.className = "secondary";
      close.textContent = "Sluiten";
      forceActions.append(force, close);
      popup.querySelector(".gg-chat-word-popup-card").appendChild(forceActions);
      const finish = () => {
        blockedUntil = 0;
        popup.remove();
        const input2 = document.getElementById("gg-chat-content");
        const send2 = document.getElementById("gg-chat-send");
        if (input2) { input2.disabled = false; input2.focus(); }
        if (send2) send2.disabled = !connected || activeMute;
      };
      close.addEventListener("click", finish);
      force.addEventListener("click", async () => {
        force.disabled = true;
        force.textContent = "Bezig…";
        try {
          const list = await chatCall("list", { room: sentRoom });
          const found = (Array.isArray(list) ? list : []).find(
            (m) => m.attempt_id && (!m.user_id || m.user_id === currentUserId) && (m.content || "").trim() === sentContent
          ) || (Array.isArray(list) ? list : []).find((m) => m.attempt_id && m.user_id === currentUserId);
          if (!found) throw new Error("Het geblokkeerde bericht werd niet gevonden.");
          await chatCall("allow-blocked-message", { attemptId: found.attempt_id });
          const messages = await chatCall("list", { room: sentRoom });
          if (sentRoom === currentRoom) renderMessages(messages);
          const box = document.getElementById("gg-chat-content");
          if (box && box.value.trim() === sentContent) box.value = "";
          setStatus("gg-chat-status", `Verbonden met ${roomName(sentRoom)}.`);
          finish();
        } catch (error) {
          force.disabled = false;
          force.textContent = "Bericht toch versturen";
          setStatus("gg-chat-status", error.message, true);
        }
      });
    }
    host.appendChild(popup);
    const send = document.getElementById("gg-chat-send");
    const input = document.getElementById("gg-chat-content");
    if (send) send.disabled = true;
    if (input) input.disabled = true;
    const tick = () => {
      const left = Math.max(0, Math.ceil((blockedUntil - Date.now()) / 1000));
      popup.querySelector(".gg-chat-word-popup-secs").textContent = left;
      popup.querySelector(".gg-chat-word-popup-count").textContent = left;
      if (left > 0) return setTimeout(tick, 200);
      if (canForce) {
        popup.querySelector(".gg-chat-word-popup-count").textContent = "0";
        if (input) input.disabled = false;
        if (send) send.disabled = !connected || activeMute;
        return;
      }
      popup.remove();
      if (input) { input.disabled = false; input.focus(); }
      if (send) send.disabled = !connected || activeMute;
    };
    tick();
  }

  async function sendMessage() {
    if (!joined || !connected || busy || activeMute || Date.now() < blockedUntil) return;
    const input = document.getElementById("gg-chat-content");
    const content = input.value.trim();
    if (!content) return;
    const room = currentRoom;

    // Botcommando's voor owners en staff.
    const commandPrefix = content.startsWith("/") || content.startsWith("!") ? content[0] : "";
    if (commandPrefix && isModerator) {
      const parts = content.slice(1).split(/\s+/);
      const command = (parts[0] || "").toLowerCase();
      const args = parts.slice(1).join(" ");

      // /help toont een overzicht in de chat (lokaal, geen server-call)
      if (command === "help") {
        showBotCommandHelp(commandPrefix);
        setStatus("gg-chat-status", "Commando-overzicht geopend.");
        input.value = "";
        return;
      }

      busy = true;
      document.getElementById("gg-chat-send").disabled = true;
      setStatus("gg-chat-status", `Commando ${commandPrefix}${command} wordt uitgevoerd…`);
      try {
        const result = await chatCall("bot-command", { room, command, args });
        input.value = "";
        setStatus(
          "gg-chat-status",
          result?.message || `Commando ${commandPrefix}${command} uitgevoerd.`
        );
        const messages = await chatCall("list", { room });
        if (room === currentRoom) renderMessages(messages);
      } catch (error) {
        setStatus("gg-chat-status", error.message, true);
      } finally {
        busy = false;
        document.getElementById("gg-chat-send").disabled = !connected || activeMute;
        input.focus();
      }
      return;
    }

    // Normale berichten
    busy = true;
    document.getElementById("gg-chat-send").disabled = true;
    const sentText = input.value;
    const pendingId = `pending-${Date.now()}`;
    input.value = "";
    renderMessages([
      ...currentMessages,
      {
        id: pendingId,
        room,
        nickname,
        content,
        created_at: new Date().toISOString(),
        user_id: currentUserId,
        pending_local: true,
      },
    ]);
    try {
      await chatCall("send", {
        nickname,
        room,
        content,
        replyToMessageId: replyTarget?.id || null,
      });
      setReplyTarget(null);
      const messages = await chatCall("list", { room });
      if (room === currentRoom) {
        renderMessages(messages);
        setStatus("gg-chat-status", `Verbonden met ${roomName(room)}.`);
      }
    } catch (error) {
      if (!input.value) input.value = sentText;
      if (room === currentRoom) renderMessages(currentMessages.filter((m) => m.id !== pendingId));
      if (room === currentRoom) {
        const isBlocked = error.message.startsWith("Bericht geblokkeerd:");
        if (!isBlocked) connected = false;
        const blockedWord = (/\|woord=(.*)$/.exec(error.message) || [])[1] || "";
        setStatus("gg-chat-status", error.message.replace(/\|woord=.*$/, ""), true);
        if (isBlocked) showBlockedWordPopup(blockedWord.trim(), content, room);
      }
    } finally {
      busy = false;
      document.getElementById("gg-chat-send").disabled = !connected || activeMute || Date.now() < blockedUntil;
      if (Date.now() >= blockedUntil) input.focus();
    }
  }

  async function loadBans() {
    const list = document.getElementById("gg-chat-bans");
    if (!list || !canManageBans) return;
    try {
      const bans = await chatCall("bans", { room: CHAT_ROOM });
      list.replaceChildren();
      setStatus("gg-chat-bans-status", "");
      if (!Array.isArray(bans) || !bans.length) {
        list.textContent = "Geen gebande accounts.";
        return;
      }
      bans.forEach((ban) => {
        const row = document.createElement("div");
        row.className = "gg-chat-admin-row";
        const label = document.createElement("span");
        label.textContent = ban.nickname;
        const unban = document.createElement("button");
        unban.className = "gg-chat-mod";
        unban.type = "button";
        unban.textContent = "Unban";
        unban.addEventListener("click", () => moderate("unban", ban));
        row.append(label, unban);
        list.appendChild(row);
      });
    } catch (error) {
      setStatus("gg-chat-bans-status", error.message, true);
    }
  }

  async function openOwnerSettings() {
    if (
      !isOwner &&
      !canManageUsers &&
      !canAssignRoles &&
      !canManageRooms &&
      !canManageChatRules &&
      !canManageEmojis
    )
      return;
    if (!isOwner && !canManageUsers && (canAssignRoles || canManageRooms)) {
      await openOwnerRoles();
      return;
    }
    document.getElementById("gg-chat-main").hidden = true;
    document.getElementById("gg-chat-owner-mutes-panel").hidden = true;
    document.getElementById("gg-chat-owner-themes-panel").hidden = true;
    document.getElementById("gg-chat-roles-panel").hidden = true;
    document.getElementById("gg-chat-owner-panel").hidden = false;
    document.getElementById("gg-chat-open-themes").hidden = !isOwner;
    document.getElementById("gg-chat-open-roles").hidden = !canAssignRoles && !canManageRooms;
    document.getElementById("gg-chat-open-mutes").hidden = !isOwner;
    document.getElementById("gg-chat-rules-tools").hidden = !canManageChatRules;
    document.getElementById("gg-chat-custom-emoji-tools").hidden = !canManageEmojis;
    document.getElementById("gg-chat-bot-profile-tools").hidden = !isOwner;
    document.getElementById("gg-chat-rules-editor").value = chatRules;
    document.getElementById("gg-chat-owner-description").textContent = canManageUsers
      ? "Beheer chatnamen en naamrechten voor gebruikers."
      : "Beheer chatinstellingen.";
    document.getElementById("gg-chat-owner-search").hidden = !canManageUsers;
    document.getElementById("gg-chat-user-directory").hidden = !canManageUsers;
    document.getElementById("gg-chat-owner-users").hidden = !canManageUsers;
    if (isOwner) await loadBotProfiles();
    if (canManageUsers) await loadOwnerUsers();
    if (canManageEmojis) renderOwnerCustomEmojis();
  }

  async function loadBotProfiles() {
    const status = document.getElementById("gg-chat-bot-profile-status");
    const list = document.getElementById("gg-chat-bot-profile-list");
    if (!isOwner || !status || !list) return;
    status.textContent = "Botprofielen laden…";
    list.replaceChildren();
    try {
      const profiles = await chatCall("owner-bot-profiles");
      if (!Array.isArray(profiles))
        throw new Error("De server gaf geen geldige botprofielen terug.");
      for (const profile of profiles) {
        const form = document.createElement("form");
        form.className = "gg-chat-bot-profile";
        form.dataset.botKey = profile.bot_key;
        const title = document.createElement("strong");
        title.className = "gg-chat-bot-profile-title";
        title.textContent = profile.bot_key === "counting" ? "Counting Bot" : "Systeembot";
        const preview = document.createElement("div");
        preview.className = "gg-chat-bot-profile-preview";
        if (profile.avatar_url) {
          const avatar = document.createElement("img");
          avatar.src = profile.avatar_url;
          avatar.alt = "";
          avatar.addEventListener("error", () => avatar.remove(), { once: true });
          preview.appendChild(avatar);
        } else {
          preview.textContent = "Geen profielfoto ingesteld.";
        }
        const fields = document.createElement("div");
        fields.className = "gg-chat-bot-profile-fields";
        const nameLabel = document.createElement("label");
        nameLabel.textContent = "Chatnaam";
        const nameInput = document.createElement("input");
        nameInput.name = "nickname";
        nameInput.type = "text";
        nameInput.maxLength = 24;
        nameInput.required = true;
        nameInput.value = profile.nickname;
        nameLabel.appendChild(nameInput);
        const avatarLabel = document.createElement("label");
        avatarLabel.textContent = "Profielfoto (PNG/JPG/GIF/WebP, max. 2 MB)";
        const avatarInput = document.createElement("input");
        avatarInput.name = "avatar";
        avatarInput.type = "file";
        avatarInput.accept = "image/png,image/jpeg,image/gif,image/webp";
        avatarLabel.appendChild(avatarInput);
        const bannerLabel = document.createElement("label");
        bannerLabel.textContent = "Banner (PNG/JPG/GIF/WebP, max. 4 MB)";
        const bannerInput = document.createElement("input");
        bannerInput.name = "banner";
        bannerInput.type = "file";
        bannerInput.accept = "image/png,image/jpeg,image/gif,image/webp";
        bannerLabel.appendChild(bannerInput);
        fields.append(nameLabel, avatarLabel, bannerLabel);
        const bannerPreview = document.createElement("div");
        bannerPreview.className = "gg-chat-bot-profile-banner-preview";
        if (profile.banner_url) {
          const banner = document.createElement("img");
          banner.src = profile.banner_url;
          banner.alt = "Huidige botbanner";
          banner.addEventListener("error", () => banner.remove(), { once: true });
          bannerPreview.appendChild(banner);
        }
        const clearOptions = document.createElement("div");
        clearOptions.className = "gg-chat-bot-profile-clear";
        if (profile.avatar_path) {
          const clearAvatarLabel = document.createElement("label");
          const clearAvatar = document.createElement("input");
          clearAvatar.name = "clearAvatar";
          clearAvatar.type = "checkbox";
          clearAvatarLabel.append(clearAvatar, document.createTextNode("Profielfoto verwijderen"));
          clearOptions.appendChild(clearAvatarLabel);
        }
        if (profile.banner_path) {
          const clearBannerLabel = document.createElement("label");
          const clearBanner = document.createElement("input");
          clearBanner.name = "clearBanner";
          clearBanner.type = "checkbox";
          clearBannerLabel.append(clearBanner, document.createTextNode("Banner verwijderen"));
          clearOptions.appendChild(clearBannerLabel);
        }
        const save = document.createElement("button");
        save.className = "gg-chat-button";
        save.type = "submit";
        save.textContent = "Botprofiel opslaan";
        form.append(title, preview, fields, bannerPreview, clearOptions, save);
        list.appendChild(form);
      }
      status.textContent = profiles.length
        ? "Pas de naam, profielfoto en banner van elke bot aan."
        : "Geen botprofielen gevonden.";
    } catch (error) {
      status.textContent = `Botprofielen laden mislukt: ${error.message}`;
    }
  }

  async function saveBotProfile(event) {
    if (!isOwner || !event.target.matches(".gg-chat-bot-profile")) return;
    event.preventDefault();
    const form = event.target;
    const status = document.getElementById("gg-chat-bot-profile-status");
    const submit = form.querySelector("[type=submit]");
    const readImage = async (input, maxBytes, label) => {
      const file = input.files?.[0];
      if (!file) return null;
      if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(file.type)) {
        throw new Error(`Kies een PNG-, JPG-, GIF- of WebP-afbeelding voor de ${label}.`);
      }
      if (file.size > maxBytes) {
        throw new Error(`De ${label} is te groot (maximaal ${Math.floor(maxBytes / 1048576)} MB).`);
      }
      const dataBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(reader.result.split(",")[1])
            : reject(new Error("De afbeelding kon niet worden gelezen."));
        reader.onerror = () => reject(new Error("De afbeelding kon niet worden gelezen."));
        reader.readAsDataURL(file);
      });
      return { mimeType: file.type, dataBase64 };
    };
    submit.disabled = true;
    status.textContent = "Botprofiel opslaan…";
    try {
      const result = await chatCall("owner-save-bot-profile", {
        botKey: form.dataset.botKey,
        nickname: form.elements.nickname.value.trim(),
        avatar: await readImage(form.elements.avatar, 2097152, "profielfoto"),
        banner: await readImage(form.elements.banner, 4194304, "banner"),
        clearAvatar: Boolean(form.elements.clearAvatar?.checked),
        clearBanner: Boolean(form.elements.clearBanner?.checked),
      });
      await loadBotProfiles();
      if (joined) await refreshMessages();
      await refreshCountingWindow();
      status.textContent = result?.cleanup_warning || "Botprofiel opgeslagen.";
    } catch (error) {
      status.textContent = `Botprofiel opslaan mislukt: ${error.message}`;
    } finally {
      submit.disabled = false;
    }
  }

  async function saveChatRules() {
    if (!canManageChatRules) return;
    const editor = document.getElementById("gg-chat-rules-editor");
    const button = document.getElementById("gg-chat-rules-save");
    const status = document.getElementById("gg-chat-rules-status");
    const text = editor.value.trim();
    if (!text || text.length > 5000) {
      status.textContent = "De regels moeten 1 tot 5000 tekens lang zijn.";
      return;
    }
    button.disabled = true;
    status.textContent = "Regels opslaan…";
    try {
      chatRules = await chatCall("save-chat-rules", { rules: text });
      editor.value = chatRules;
      status.textContent = "Chatregels opgeslagen.";
    } catch (error) {
      status.textContent = `Chatregels opslaan mislukt: ${error.message}`;
    } finally {
      button.disabled = false;
    }
  }

  function closeOwnerSettings() {
    document.getElementById("gg-chat-owner-panel").hidden = true;
    document.getElementById("gg-chat-owner-mutes-panel").hidden = true;
    document.getElementById("gg-chat-owner-themes-panel").hidden = true;
    document.getElementById("gg-chat-roles-panel").hidden = true;
    document.getElementById("gg-chat-main").hidden = false;
  }

  async function openOwnerMutes() {
    if (!canModerate) return;
    document.querySelector(`#${CHAT_MODAL_ID} .gg-chat-title`).textContent =
      "Gebruikers dempen";
    document.getElementById("gg-chat-main").hidden = true;
    document.getElementById("gg-chat-owner-panel").hidden = true;
    document.getElementById("gg-chat-roles-panel").hidden = true;
    document.getElementById("gg-chat-owner-mutes-panel").hidden = false;
    await loadOwnerMutes();
  }

  function closeOwnerMutes() {
    document.getElementById("gg-chat-owner-mutes-panel").hidden = true;
    if (document.getElementById(CHAT_MODAL_ID)?.dataset.view === "owner-mutes") {
      document.getElementById("gg-chat-main").hidden = false;
      document.querySelector(`#${CHAT_MODAL_ID} .gg-chat-title`).textContent = "Chat";
    } else {
      document.getElementById("gg-chat-owner-panel").hidden = false;
      document.querySelector(`#${CHAT_MODAL_ID} .gg-chat-title`).textContent =
        "Chatbeheer";
    }
  }

  async function openOwnerRoles() {
    if (!isOwner && !canAssignRoles && !canManageRooms) return;
    document.getElementById("gg-chat-main").hidden = true;
    document.getElementById("gg-chat-owner-panel").hidden = true;
    document.getElementById("gg-chat-roles-panel").hidden = false;
    document.getElementById("gg-chat-roles-back").textContent = isOwner
      ? "Terug naar gebruikers"
      : "Terug naar chat";
    document.getElementById("gg-chat-open-roles").hidden = !canAssignRoles && !canManageRooms;
    renderRoleEmojiPickers();
    if (isOwner) await loadOwnerRoleBadge();
    await loadCustomRoles();
  }

  function closeOwnerRoles() {
    document.getElementById("gg-chat-roles-panel").hidden = true;
    if (isOwner) document.getElementById("gg-chat-owner-panel").hidden = false;
    else document.getElementById("gg-chat-main").hidden = false;
  }

  function resetCustomRoleForm() {
    const form = document.getElementById("gg-chat-role-form");
    form.reset();
    document.getElementById("gg-chat-role-id").value = "";
    document.getElementById("gg-chat-role-color").value = "#ff520e";
    document.getElementById("gg-chat-role-color-2").value = "#ec4899";
    document.getElementById("gg-chat-role-effect").value = "solid";
    document.getElementById("gg-chat-role-emoji").value = "";
    renderRoleEmojiPickers();
  }

  // Admin- en Mod-badge: alleen de owner kan ze aanpassen.
  async function renderStaffBadgeForms() {
    const ownerForm = document.getElementById("gg-chat-owner-role-form");
    if (!ownerForm) return;
    let box = document.getElementById("gg-chat-staff-badges");
    if (!box) {
      box = document.createElement("div");
      box.id = "gg-chat-staff-badges";
      ownerForm.after(box);
    }
    box.hidden = !isOwner;
    box.replaceChildren();
    if (!isOwner) return;
    let settings;
    try {
      settings = await chatCall("owner-staff-badges");
    } catch (error) {
      const failed = document.createElement("div");
      failed.className = "gg-chat-owner-status";
      failed.textContent = `Admin- en Mod-badge laden mislukt: ${error.message}`;
      box.appendChild(failed);
      return;
    }
    [
      ["admin", "Admin-badge", "ADMIN", "#344256"],
      ["moderator", "Mod-badge", "MOD", "#267454"],
    ].forEach(([role, title, defaultLabel, defaultColor]) => {
      const current = settings?.[role] || {};
      const form = document.createElement("form");
      form.className = "gg-chat-role-editor";
      const heading = document.createElement("strong");
      heading.textContent = title;
      const fields = document.createElement("div");
      fields.className = "gg-chat-role-editor-fields";
      const label = document.createElement("input");
      label.type = "text";
      label.maxLength = 16;
      label.required = true;
      label.placeholder = defaultLabel;
      label.value = current.badge_label || defaultLabel;
      label.setAttribute("aria-label", `${title}tekst`);
      const color = document.createElement("input");
      color.type = "color";
      color.value = current.badge_color || defaultColor;
      color.setAttribute("aria-label", `${title}kleur`);
      const color2 = document.createElement("input");
      color2.type = "color";
      color2.value = current.badge_color_2 || defaultColor;
      color2.setAttribute("aria-label", `Tweede ${title.toLowerCase()}kleur`);
      const effect = document.createElement("select");
      effect.setAttribute("aria-label", `${title}effect`);
      [["solid", "Effen"], ["gradient", "Naamverloop"], ["rainbow", "Regenboognaam"]].forEach(([value, text]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = text;
        effect.appendChild(option);
      });
      effect.value = current.badge_effect || "solid";
      fields.append(label, color, color2, effect);
      const status = document.createElement("div");
      status.className = "gg-chat-owner-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      const actions = document.createElement("div");
      actions.className = "gg-chat-custom-role-actions";
      const save = document.createElement("button");
      save.className = "gg-chat-button";
      save.type = "submit";
      save.textContent = `${title} opslaan`;
      actions.appendChild(save);
      form.append(heading, fields, status, actions);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        save.disabled = true;
        status.textContent = `${title} opslaan…`;
        try {
          await chatCall("owner-save-staff-badge", {
            role,
            badgeLabel: label.value.trim(),
            badgeColor: color.value,
            badgeColor2: color2.value,
            badgeEffect: effect.value,
          });
          status.textContent = `${title} opgeslagen.`;
          if (joined) await refreshMessages();
        } catch (error) {
          status.textContent = `Opslaan mislukt: ${error.message}`;
        } finally {
          save.disabled = false;
        }
      });
      box.appendChild(form);
    });
  }

  async function loadOwnerRoleBadge() {
    const form = document.getElementById("gg-chat-owner-role-form");
    const status = document.getElementById("gg-chat-owner-role-status");
    form.hidden = !isOwner;
    if (!isOwner) return;
    status.textContent = "Owner-badge laden…";
    try {
      const badge = await chatCall("owner-role-badge");
      document.getElementById("gg-chat-owner-role-label").value = badge.badge_label || "OWNER";
      document.getElementById("gg-chat-owner-role-color").value = badge.badge_color || "#9a651c";
      document.getElementById("gg-chat-owner-role-color-2").value = badge.badge_color_2 || "#ec4899";
      document.getElementById("gg-chat-owner-role-effect").value = badge.badge_effect || "solid";
      document.getElementById("gg-chat-owner-role-emoji").value = badge.badge_emoji || "";
      renderRoleEmojiPickers();
      status.textContent = "";
    } catch (error) {
      status.textContent = `Owner-badge laden mislukt: ${error.message}`;
    }
  }

  async function saveOwnerRoleBadge(event) {
    event.preventDefault();
    if (!isOwner) return;
    const saveButton = document.getElementById("gg-chat-owner-role-save");
    const status = document.getElementById("gg-chat-owner-role-status");
    const settings = {
      badgeLabel: document.getElementById("gg-chat-owner-role-label").value.trim(),
      badgeEmoji: document.getElementById("gg-chat-owner-role-emoji").value,
      badgeColor: document.getElementById("gg-chat-owner-role-color").value,
      badgeColor2: document.getElementById("gg-chat-owner-role-color-2").value,
      badgeEffect: document.getElementById("gg-chat-owner-role-effect").value,
    };
    if (!settings.badgeLabel) {
      status.textContent = "Vul een badgetekst in.";
      return;
    }
    saveButton.disabled = true;
    status.textContent = "Owner-badge opslaan…";
    try {
      await chatCall("owner-save-role-badge", settings);
      status.textContent = "Owner-badge opgeslagen.";
      if (joined) await refreshMessages();
    } catch (error) {
      status.textContent = `Owner-badge opslaan mislukt: ${error.message}`;
    } finally {
      saveButton.disabled = false;
    }
  }

  async function saveCustomRole(event) {
    event.preventDefault();
    if (!isOwner) return;
    const status = document.getElementById("gg-chat-roles-status");
    const saveButton = document.getElementById("gg-chat-role-save");
    const name = document.getElementById("gg-chat-role-name").value.trim();
    const badgeLabel = document.getElementById("gg-chat-role-badge").value.trim();
    if (!name || !badgeLabel) {
      status.textContent = "Vul een rolnaam en badgetekst in.";
      return;
    }
    const permissions = Object.fromEntries(
      [...document.querySelectorAll('#gg-chat-role-form input[name="permission"]')].map((input) => [
        input.value,
        input.checked,
      ])
    );
    permissions.badge_emoji = document.getElementById("gg-chat-role-emoji").value.trim();
    permissions.badge_effect = document.getElementById("gg-chat-role-effect").value;
    permissions.badge_color_2 = document.getElementById("gg-chat-role-color-2").value;
    const roleId = document.getElementById("gg-chat-role-id").value || null;
    saveButton.disabled = true;
    status.textContent = "Rol opslaan…";
    try {
      await chatCall("owner-save-custom-role", {
        roleId,
        name,
        badgeLabel,
        badgeColor: document.getElementById("gg-chat-role-color").value,
        permissions,
      });
      resetCustomRoleForm();
      await loadCustomRoles();
      status.textContent = "Rol opgeslagen.";
    } catch (error) {
      status.textContent = `Rol opslaan mislukt: ${error.message}`;
    } finally {
      saveButton.disabled = false;
    }
  }

  let loadedRoles = [];
  function buildRoleOrderBox() {
    const box = document.getElementById("gg-chat-role-order-box");
    const status = document.getElementById("gg-chat-roles-status");
    const list = document.getElementById("gg-chat-role-order-list");
    if (!box || !list) return;
    list.replaceChildren();
    let dragged = null;
    loadedRoles.forEach((role) => {
      const li = document.createElement("li");
      li.draggable = true;
      li.dataset.roleId = role.role_id;
      const grip = document.createElement("span");
      grip.className = "grip";
      grip.textContent = "⋮⋮";
      const badge = document.createElement("span");
      badge.className = "gg-chat-role-preview";
      applyCustomRoleBadgeStyle(badge, role);
      const name = document.createElement("strong");
      name.textContent = role.name;
      const pos = document.createElement("span");
      pos.className = "pos";
      li.append(grip, badge, name, pos);
      li.addEventListener("dragstart", (event) => {
        dragged = li;
        li.classList.add("dragging");
        event.dataTransfer.effectAllowed = "move";
        try { event.dataTransfer.setData("text/plain", role.role_id); } catch (_e) {}
      });
      li.addEventListener("dragend", () => {
        li.classList.remove("dragging");
        list.querySelectorAll(".over").forEach((el) => el.classList.remove("over"));
      });
      li.addEventListener("dragover", (event) => {
        event.preventDefault();
        if (dragged && dragged !== li) li.classList.add("over");
      });
      li.addEventListener("dragleave", () => li.classList.remove("over"));
      li.addEventListener("drop", async (event) => {
        event.preventDefault();
        li.classList.remove("over");
        if (!dragged || dragged === li) return;
        const items = [...list.children];
        if (items.indexOf(dragged) < items.indexOf(li)) li.after(dragged);
        else li.before(dragged);
        renumber();
        const ids = [...list.children].map((el) => el.dataset.roleId);
        try {
          await chatCall("owner-set-role-order", { roleIds: ids });
          status.textContent = "Rollenvolgorde opgeslagen.";
          await loadCustomRoles(true);
          if (joined) await refreshMessages();
        } catch (error) {
          status.textContent = `Volgorde opslaan mislukt: ${error.message}`;
        }
      });
      list.appendChild(li);
    });
    function renumber() {
      [...list.children].forEach((el, index) => {
        el.querySelector(".pos").textContent = `#${index + 1}`;
      });
    }
    renumber();
  }

  async function loadCustomRoles(keepOrderOpen = false) {
    if (!isOwner && !canAssignRoles && !canManageRooms) return;
    const status = document.getElementById("gg-chat-roles-status");
    const list = document.getElementById("gg-chat-custom-roles");
    document.getElementById("gg-chat-role-form").hidden = !isOwner;
    document.getElementById("gg-chat-owner-role-form").hidden = !isOwner;
    list.replaceChildren();
    status.textContent = "Rollen laden…";
    try {
      const roles = await chatCall("owner-custom-roles");
      if (!Array.isArray(roles)) throw new Error("De server gaf een ongeldige rollenlijst terug.");
      const users = canAssignRoles ? await chatCall("owner-role-users") : [];
      if (!Array.isArray(users))
        throw new Error("De server gaf een ongeldige gebruikerslijst terug.");
      loadedRoles = roles;
      const orderOpen = document.getElementById("gg-chat-role-order-open");
      const orderBox = document.getElementById("gg-chat-role-order-box");
      if (orderOpen) orderOpen.hidden = !isOwner;
      if (orderBox) {
        if (!keepOrderOpen) orderBox.hidden = true;
        if (!orderBox.hidden) buildRoleOrderBox();
      }
      if (canManageRooms) renderOwnerRoomTools(roles);
      if (!roles.length) {
        status.textContent = isOwner
          ? "Er zijn nog geen eigen rollen. Maak hierboven een rol aan."
          : "Er zijn nog geen eigen rollen om toe te wijzen.";
        return;
      }
      status.textContent = "";
      roles.forEach((role) => {
        const item = document.createElement("article");
        item.className = "gg-chat-custom-role";
        const head = document.createElement("div");
        head.className = "gg-chat-custom-role-head";
        const badge = document.createElement("span");
        badge.className = "gg-chat-role-preview";
        applyCustomRoleBadgeStyle(badge, role);
        const name = document.createElement("strong");
        name.textContent = role.name;
        head.append(badge, name);

        const assigned = new Set(Array.isArray(role.user_ids) ? role.user_ids : []);
        const userSelect = document.createElement("select");
        userSelect.className = "gg-chat-role-users";
        userSelect.multiple = true;
        userSelect.hidden = !canAssignRoles || ["admin", "moderator"].includes(String(role.name || "").trim().toLowerCase());
        userSelect.setAttribute("aria-label", `Gebruikers met de rol ${role.name}`);
        users.forEach((user) => {
          const option = document.createElement("option");
          option.value = user.user_id;
          option.textContent = user.email || user.nickname || "Account";
          option.selected = assigned.has(user.user_id);
          userSelect.appendChild(option);
        });
        userSelect.addEventListener("change", async () => {
          userSelect.disabled = true;
          try {
            await chatCall("owner-set-custom-role-users", {
              roleId: role.role_id,
              userIds: [...userSelect.selectedOptions].map((option) => option.value),
            });
            status.textContent = `Toewijzing van ${role.name} opgeslagen.`;
            if (joined) await refreshMessages();
          } catch (error) {
            status.textContent = `Toewijzen mislukt: ${error.message}`;
            await loadCustomRoles();
          } finally {
            userSelect.disabled = false;
          }
        });

        const actions = document.createElement("div");
        actions.className = "gg-chat-custom-role-actions";
        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "gg-chat-mod";
        edit.textContent = "Bewerken";
        const roleKey = String(role.name || "").trim().toLowerCase();
        const fixedRole = ["member", "admin", "moderator"].includes(roleKey);
        const followsStaff = roleKey === "admin" || roleKey === "moderator";
        edit.hidden = !isOwner;
        edit.addEventListener("click", () => {
          document.getElementById("gg-chat-role-id").value = role.role_id;
          document.getElementById("gg-chat-role-name").value = role.name;
          document.getElementById("gg-chat-role-badge").value = role.badge_label;
          document.getElementById("gg-chat-role-color").value = role.badge_color;
          document.getElementById("gg-chat-role-emoji").value = role.permissions?.badge_emoji || "";
          document.getElementById("gg-chat-role-effect").value = ["solid", "gradient", "rainbow"].includes(role.permissions?.badge_effect) ? role.permissions.badge_effect : "solid";
          document.getElementById("gg-chat-role-color-2").value = /^#[0-9a-f]{6}$/i.test(role.permissions?.badge_color_2 || "") ? role.permissions.badge_color_2 : "#ec4899";
          document
            .querySelectorAll('#gg-chat-role-form input[name="permission"]')
            .forEach((input) => {
              input.checked = role.permissions?.[input.value] === true;
            });
          document.getElementById("gg-chat-role-name").focus();
        });
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "gg-chat-mod";
        remove.textContent = "Verwijderen";
        remove.hidden = !isOwner || fixedRole;
        remove.addEventListener("click", async () => {
          if (!confirm(`De rol ‘${role.name}’ en alle toewijzingen verwijderen?`)) return;
          try {
            const activeRoom = currentRoom;
            await chatCall("owner-delete-custom-role", { roleId: role.role_id });
            status.textContent = `Rol ${role.name} verwijderd.`;
            await loadCustomRoles();
            const auth = await chatCall("status");
            setAuthState(auth);
            if (joined && activeRoom !== currentRoom) await connect();
          } catch (error) {
            status.textContent = `Rol verwijderen mislukt: ${error.message}`;
          }
        });
        actions.append(edit, remove);
        if (fixedRole) {
          const note = document.createElement("span");
          note.className = "gg-chat-owner-status";
          note.textContent = followsStaff
            ? "Vaste rol: volgt automatisch wie admin of moderator is. Alleen de owner kan hem aanpassen."
            : "Vaste rol voor iedereen. Alleen de owner kan hem aanpassen, niemand kan hem verwijderen.";
          actions.append(note);
        }
        item.append(head, userSelect, actions);
        list.appendChild(item);
      });
    } catch (error) {
      status.textContent = `Rollen laden mislukt: ${error.message}`;
    }
  }

  async function loadOwnerUsers() {
    if (!isOwner && !canManageUsers) return;
    const list = document.getElementById("gg-chat-owner-users");
    const status = document.getElementById("gg-chat-owner-status");
    list.replaceChildren();
    status.textContent = "Accounts laden…";
    try {
      const [users, roles] = isOwner
        ? await Promise.all([chatCall("owner-users"), chatCall("owner-custom-roles")])
        : [await chatCall("owner-users"), []];
      ownerUsers = users;
      renderOwnerSummary(users);
      status.textContent = isOwner
        ? "Wijzig chatnamen, statussen, bio's, naamrechten en rollen van gebruikers."
        : "Wijzig chatnamen en bepaal of gebruikers die zelf mogen aanpassen.";
      users.forEach((user) => {
        const row = document.createElement("div");
        row.className = "gg-chat-owner-row";
        row.dataset.search = `${user.email || ""} ${user.nickname || ""}`.toLocaleLowerCase();
        const account = document.createElement("div");
        account.className = "gg-chat-owner-account";
        account.textContent = user.email || "Onbekend e-mailadres";
        const details = document.createElement("small");
        const updateUserDetails = () => {
          details.textContent = `${user.nickname === "—" ? "Geen chatnaam" : user.nickname || "Geen chatnaam"}${user.is_banned ? " · Geblokkeerd" : ""}${user.can_change_name === false ? " · Naam wijzigen geblokkeerd" : ""}${user.can_set_status === false ? " · Status wijzigen geblokkeerd" : ""}${user.can_set_avatar === false ? " · Profielfoto instellen geblokkeerd" : ""}`;
        };
        updateUserDetails();
        account.appendChild(details);

        const role = document.createElement("select");
        role.setAttribute("aria-label", `Rol voor ${user.email || "account"}`);
        [
          ["member", "Lid"],
          ["moderator", "Moderator"],
          ["admin", "Admin"],
          ["owner", "Owner"],
        ].forEach(([value, label]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = label;
          if (value === "owner") option.disabled = true;
          role.appendChild(option);
        });
        role.value = user.role;
        const isSelf = user.role === "owner" || user.user_id === currentUserId;
        const canAssignCustomRoles =
          isOwner && (user.user_id === currentUserId || user.role !== "owner");
        role.disabled = isSelf;
        role.hidden = !isOwner;

        const save = document.createElement("button");
        save.className = "gg-chat-mod";
        save.type = "button";
        save.textContent = "Opslaan";
        save.disabled = isSelf;
        save.hidden = !isOwner;
        save.addEventListener("click", async () => {
          role.disabled = true;
          save.disabled = true;
          status.textContent = `Rol bijwerken voor ${user.email || "account"}…`;
          try {
            await chatCall("owner-set-role", { userId: user.user_id, role: role.value });
            status.textContent = `Rol bijgewerkt voor ${user.email || "account"}.`;
            user.role = role.value;
            rolePill.className = `gg-chat-owner-pill gg-chat-owner-pill--${user.role}`;
            rolePill.textContent = roleNames[user.role] || "Lid";
          } catch (error) {
            status.textContent = `Rol wijzigen mislukt: ${error.message}`;
          } finally {
            role.disabled = isSelf;
            save.disabled = isSelf;
          }
        });
        const actions = document.createElement("div");
        actions.className = "gg-chat-owner-actions";
        const nameEditor = document.createElement("div");
        nameEditor.className = "gg-chat-owner-name-editor";
        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.maxLength = 24;
        nameInput.autocomplete = "off";
        nameInput.setAttribute("aria-label", `Chatnaam voor ${user.email || "account"}`);
        nameInput.placeholder = "Chatnaam";
        nameInput.value = user.nickname && user.nickname !== "—" ? user.nickname : "";
        const canChangeNameLabel = document.createElement("label");
        const canChangeName = document.createElement("input");
        canChangeName.type = "checkbox";
        canChangeName.checked = user.can_change_name !== false;
        canChangeNameLabel.append(canChangeName, document.createTextNode("Mag zelf wijzigen"));
        const saveName = document.createElement("button");
        saveName.className = "gg-chat-mod";
        saveName.type = "button";
        saveName.textContent = "Naam opslaan";
        saveName.addEventListener("click", async () => {
          const newName = nameInput.value.replace(/\s+/g, "");
          saveName.disabled = true;
          nameInput.disabled = true;
          canChangeName.disabled = true;
          status.textContent = `Naaminstellingen bijwerken voor ${user.email || "account"}…`;
          try {
            if (newName) await chatCall("validate-nickname", { nickname: newName });
            await chatCall("manage-user-name", {
              userId: user.user_id,
              nickname: newName || null,
              canChangeName: canChangeName.checked,
            });
            if (newName) {
              user.nickname = newName;
              nameInput.value = newName;
            }
            user.can_change_name = canChangeName.checked;
            if (user.user_id === currentUserId) {
              if (newName) {
                accountNickname = newName;
                nickname = newName;
                document.getElementById("gg-chat-nickname").value = newName;
              }
              canChangeNickname = canChangeName.checked;
            }
            updateUserDetails();
            row.dataset.search = `${user.email || ""} ${user.nickname || ""}`.toLocaleLowerCase();
            status.textContent = `Naaminstellingen opgeslagen voor ${user.email || "account"}.`;
            filterOwnerUsers();
          } catch (error) {
            status.textContent = `Naaminstellingen wijzigen mislukt: ${error.message}`;
          } finally {
            saveName.disabled = false;
            nameInput.disabled = false;
            canChangeName.disabled = false;
          }
        });
        nameEditor.append(nameInput, canChangeNameLabel, saveName);
        actions.appendChild(nameEditor);
        const profilePermissionEditor = document.createElement("div");
        profilePermissionEditor.className = "gg-chat-owner-name-editor";
        const canSetStatusLabel = document.createElement("label");
        const canSetStatusCheckbox = document.createElement("input");
        canSetStatusCheckbox.type = "checkbox";
        canSetStatusCheckbox.checked = user.can_set_status !== false;
        canSetStatusLabel.append(
          canSetStatusCheckbox,
          document.createTextNode("Mag status wijzigen")
        );
        const canSetAvatarLabel = document.createElement("label");
        const canSetAvatarCheckbox = document.createElement("input");
        canSetAvatarCheckbox.type = "checkbox";
        canSetAvatarCheckbox.checked = user.can_set_avatar !== false;
        canSetAvatarLabel.append(
          canSetAvatarCheckbox,
          document.createTextNode("Mag profielfoto instellen")
        );
        const saveProfilePermissions = document.createElement("button");
        saveProfilePermissions.className = "gg-chat-mod";
        saveProfilePermissions.type = "button";
        saveProfilePermissions.textContent = "Profielrechten opslaan";
        saveProfilePermissions.addEventListener("click", async () => {
          saveProfilePermissions.disabled = true;
          canSetStatusCheckbox.disabled = true;
          canSetAvatarCheckbox.disabled = true;
          status.textContent = `Profielrechten bijwerken voor ${user.email || "account"}…`;
          try {
            await chatCall("owner-set-profile-permissions", {
              userId: user.user_id,
              canSetStatus: canSetStatusCheckbox.checked,
              canSetAvatar: canSetAvatarCheckbox.checked,
            });
            user.can_set_status = canSetStatusCheckbox.checked;
            user.can_set_avatar = canSetAvatarCheckbox.checked;
            updateUserDetails();
            if (user.user_id === currentUserId) {
              canSetStatus = user.can_set_status;
              canSetAvatar = user.can_set_avatar;
            }
            status.textContent = `Profielrechten opgeslagen voor ${user.email || "account"}.`;
          } catch (error) {
            status.textContent = `Profielrechten wijzigen mislukt: ${error.message}`;
          } finally {
            saveProfilePermissions.disabled = false;
            canSetStatusCheckbox.disabled = false;
            canSetAvatarCheckbox.disabled = false;
          }
        });
        profilePermissionEditor.append(
          canSetStatusLabel,
          canSetAvatarLabel,
          saveProfilePermissions
        );
        actions.appendChild(profilePermissionEditor);
        const ownerProfileEditor = document.createElement("div");
        ownerProfileEditor.className = "gg-chat-owner-profile-editor";
        ownerProfileEditor.hidden = !isOwner || user.user_id === currentUserId || user.role === "owner";
        const statusLabel = document.createElement("label");
        statusLabel.textContent = "Status";
        const statusInput = document.createElement("input");
        statusInput.type = "text";
        statusInput.maxLength = 48;
        statusInput.value = user.status || "";
        statusInput.setAttribute("aria-label", `Status voor ${user.email || "account"}`);
        statusLabel.appendChild(statusInput);
        const bioLabel = document.createElement("label");
        bioLabel.textContent = "Bio";
        const bioInput = document.createElement("textarea");
        bioInput.maxLength = 500;
        bioInput.rows = 3;
        bioInput.value = user.bio || "";
        bioInput.setAttribute("aria-label", `Bio voor ${user.email || "account"}`);
        bioLabel.appendChild(bioInput);
        const saveOwnerProfile = document.createElement("button");
        saveOwnerProfile.className = "gg-chat-mod";
        saveOwnerProfile.type = "button";
        saveOwnerProfile.textContent = "Status en bio opslaan";
        saveOwnerProfile.disabled = !user.nickname || user.nickname === "—";
        saveOwnerProfile.title = saveOwnerProfile.disabled
          ? "Deze gebruiker heeft nog geen chatprofiel."
          : "";
        saveOwnerProfile.addEventListener("click", async () => {
          saveOwnerProfile.disabled = true;
          statusInput.disabled = true;
          bioInput.disabled = true;
          status.textContent = `Profiel bijwerken voor ${user.email || "account"}…`;
          try {
            await chatCall("owner-set-user-profile", {
              userId: user.user_id,
              status: statusInput.value,
              bio: bioInput.value,
            });
            user.status = statusInput.value.trim();
            user.bio = bioInput.value.trim();
            status.textContent = `Status en bio opgeslagen voor ${user.email || "account"}.`;
          } catch (error) {
            status.textContent = `Profiel wijzigen mislukt: ${error.message}`;
          } finally {
            saveOwnerProfile.disabled = !user.nickname || user.nickname === "—";
            statusInput.disabled = false;
            bioInput.disabled = false;
          }
        });
        ownerProfileEditor.append(statusLabel, bioLabel, saveOwnerProfile);
        actions.appendChild(ownerProfileEditor);
        if (roles.length) {
          const customRoles = document.createElement("div");
          customRoles.className = "gg-chat-user-custom-roles";
          customRoles.setAttribute("role", "group");
          customRoles.setAttribute(
            "aria-label",
            `Aangepaste rollen voor ${user.email || "account"}`
          );
          roles.forEach((customRole) => {
            const label = document.createElement("label");
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = customRole.role_id;
            checkbox.checked =
              Array.isArray(customRole.user_ids) && customRole.user_ids.includes(user.user_id);
            checkbox.disabled = !canAssignCustomRoles;
            label.append(checkbox, document.createTextNode(customRole.name));
            customRoles.appendChild(label);
          });
          const saveCustomRoles = document.createElement("button");
          saveCustomRoles.className = "gg-chat-mod";
          saveCustomRoles.type = "button";
          saveCustomRoles.textContent = "Aangepaste rollen opslaan";
          saveCustomRoles.disabled = !canAssignCustomRoles;
          saveCustomRoles.addEventListener("click", async () => {
            saveCustomRoles.disabled = true;
            const roleCheckboxes = [...customRoles.querySelectorAll('input[type="checkbox"]')];
            roleCheckboxes.forEach((checkbox) => {
              checkbox.disabled = true;
            });
            status.textContent = `Aangepaste rollen bijwerken voor ${user.email || "account"}…`;
            try {
              await chatCall("owner-set-user-custom-roles", {
                userId: user.user_id,
                roleIds: [...customRoles.querySelectorAll('input[type="checkbox"]:checked')].map(
                  (input) => input.value
                ),
              });
              status.textContent = `Aangepaste rollen opgeslagen voor ${user.email || "account"}.`;
              if (joined) await refreshMessages();
            } catch (error) {
              status.textContent = `Aangepaste rollen toewijzen mislukt: ${error.message}`;
            } finally {
              saveCustomRoles.disabled = !canAssignCustomRoles;
              roleCheckboxes.forEach((checkbox) => {
                checkbox.disabled = !canAssignCustomRoles;
              });
            }
          });
          actions.append(customRoles, saveCustomRoles);
        }
        if (isOwner && !isSelf && user.role !== "admin" && user.role !== "owner") {
          const ban = document.createElement("button");
          ban.className = "gg-chat-mod";
          ban.type = "button";
          ban.textContent = user.is_banned ? "Ban opheffen" : "Permanent bannen";
          ban.addEventListener("click", () =>
            ownerModerate(user, user.is_banned ? "unban" : "ban")
          );

          const mute = document.createElement("button");
          mute.className = "gg-chat-mod";
          mute.type = "button";
          mute.textContent = "Dempen";
          mute.addEventListener("click", () => ownerModerate(user, "mute"));
          actions.append(ban, mute);
        }
        const emailLine = document.createElement("span");
        emailLine.className = "gg-chat-owner-email";
        emailLine.textContent = user.email || "Onbekend e-mailadres";
        if (account.firstChild && account.firstChild.nodeType === 3) account.replaceChild(emailLine, account.firstChild);
        const roleNames = { owner: "Owner", admin: "Admin", moderator: "Mod", member: "Lid" };
        const rolePill = document.createElement("span");
        rolePill.className = `gg-chat-owner-pill gg-chat-owner-pill--${user.role}`;
        rolePill.textContent = roleNames[user.role] || "Lid";
        const statePill = document.createElement("span");
        statePill.className = "gg-chat-owner-pill gg-chat-owner-pill--bad";
        statePill.textContent = "Geband";
        statePill.hidden = !user.is_banned;
        const initialSource = (user.nickname && user.nickname !== "—" ? user.nickname : user.email || "?").trim();
        const avatar = document.createElement("div");
        avatar.className = "gg-chat-owner-avatar";
        avatar.textContent = initialSource.charAt(0).toUpperCase() || "?";
        let hue = 0;
        for (const character of String(user.user_id || user.email || "")) hue = (hue * 31 + character.charCodeAt(0)) % 360;
        avatar.style.background = `hsl(${hue} 42% 46%)`;
        const toggle = document.createElement("button");
        toggle.className = "gg-chat-mod";
        toggle.type = "button";
        toggle.textContent = "Beheren";
        toggle.setAttribute("aria-expanded", "false");
        toggle.addEventListener("click", () => {
          const open = row.classList.toggle("open");
          toggle.setAttribute("aria-expanded", String(open));
          toggle.textContent = open ? "Sluiten" : "Beheren";
        });
        const head = document.createElement("div");
        head.className = "gg-chat-owner-head";
        head.append(avatar, account, rolePill, statePill, toggle);
        if (isOwner) {
          const roleRow = document.createElement("div");
          roleRow.className = "gg-chat-owner-rolerow";
          roleRow.append(role, save);
          actions.prepend(roleRow);
        }
        row.dataset.banned = user.is_banned ? "1" : "";
        row.dataset.staff = ["owner", "admin", "moderator"].includes(user.role) ? "1" : "";
        row.dataset.noname = !user.nickname || user.nickname === "—" ? "1" : "";
        row.append(head, actions);
        list.appendChild(row);
      });
      filterOwnerUsers();
    } catch (error) {
      status.textContent = `Accounts laden mislukt: ${error.message}`;
    }
  }

  async function loadBlockedWords() {
    if (!canManageBlockedWords) return;
    const status = document.getElementById("gg-chat-blocked-word-status");
    const list = document.getElementById("gg-chat-blocked-words");
    status.textContent = "Geblokkeerde woorden laden…";
    list.replaceChildren();
    try {
      const words = await chatCall("owner-list-blocked-words");
      if (!Array.isArray(words) || !words.length) {
        status.textContent = "Er zijn nog geen geblokkeerde woorden.";
        return;
      }
      status.textContent = `${words.length} geblokkeerde woorden.`;
      words.forEach((word) => {
        const row = document.createElement("div");
        row.className = "gg-chat-blocked-word";
        const label = document.createElement("span");
        label.textContent = word.word;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "gg-chat-mod";
        remove.textContent = "Deblokkeren";
        remove.setAttribute("aria-label", `Deblokkeer ${word.word}`);
        remove.addEventListener("click", async () => {
          remove.disabled = true;
          status.textContent = `‘${word.word}’ uit het chatfilter verwijderen…`;
          try {
            await chatCall("owner-remove-blocked-word", { word: word.word });
            await loadBlockedWords();
            status.textContent = `‘${word.word}’ is niet meer geblokkeerd.`;
          } catch (error) {
            status.textContent = `Deblokkeren mislukt: ${error.message}`;
            remove.disabled = false;
          }
        });
        row.append(label, remove);
        list.appendChild(row);
      });
    } catch (error) {
      status.textContent = `Geblokkeerde woorden laden mislukt: ${error.message}`;
    }
  }

  async function loadWhitelist() {
    if (!canManageBlockedWords) return;
    const status = document.getElementById("gg-chat-whitelist-status");
    const list = document.getElementById("gg-chat-whitelist");
    if (!status || !list) return;
    status.textContent = "Whitelist laden…";
    list.replaceChildren();
    try {
      const words = await chatCall("owner-list-whitelisted-words");
      if (!Array.isArray(words) || !words.length) {
        status.textContent = "Er staan nog geen woorden op de whitelist.";
        return;
      }
      status.textContent = `${words.length} woorden op de whitelist.`;
      words.forEach((entry) => {
        const row = document.createElement("div");
        row.className = "gg-chat-blocked-word";
        const label = document.createElement("span");
        label.textContent = entry.word;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "gg-chat-mod";
        remove.textContent = "Verwijderen";
        remove.setAttribute("aria-label", `Haal ${entry.word} van de whitelist`);
        remove.addEventListener("click", async () => {
          remove.disabled = true;
          try {
            await chatCall("owner-remove-whitelisted-word", { word: entry.word });
            await loadWhitelist();
          } catch (error) {
            status.textContent = `Verwijderen mislukt: ${error.message}`;
            remove.disabled = false;
          }
        });
        row.append(label, remove);
        list.appendChild(row);
      });
    } catch (error) {
      status.textContent = `Whitelist laden mislukt: ${error.message}`;
    }
  }

  async function addWhitelistWord(event) {
    event.preventDefault();
    if (!canManageBlockedWords) return;
    const input = document.getElementById("gg-chat-whitelist-input");
    const status = document.getElementById("gg-chat-whitelist-status");
    const word = input.value.trim();
    if (!/^[a-z0-9]{1,80}$/i.test(word)) {
      status.textContent = "Gebruik alleen letters en cijfers (1 tot 80 tekens).";
      return;
    }
    try {
      await chatCall("owner-add-whitelisted-word", { word });
      input.value = "";
      await loadWhitelist();
      status.textContent = `‘${word.toLowerCase()}’ staat nu op de whitelist.`;
    } catch (error) {
      status.textContent = `Woord toevoegen mislukt: ${error.message}`;
    }
  }

  async function addBlockedWord(event) {
    event.preventDefault();
    if (!canManageBlockedWords) return;
    const input = document.getElementById("gg-chat-blocked-word-input");
    const word = input.value.trim();
    const status = document.getElementById("gg-chat-blocked-word-status");
    if (!/^[a-z0-9]{1,80}$/i.test(word)) {
      status.textContent = "Gebruik alleen letters en cijfers (1 tot 80 tekens).";
      return;
    }
    try {
      await chatCall("owner-add-blocked-word", { word });
      input.value = "";
      status.textContent = `‘${word.toLowerCase()}’ toegevoegd aan het woordfilter.`;
      await loadBlockedWords();
    } catch (error) {
      status.textContent = `Woord toevoegen mislukt: ${error.message}`;
    }
  }

  async function loadOwnerMutes() {
    if (!canModerate) return;
    const status = document.getElementById("gg-chat-mutes-status");
    const list = document.getElementById("gg-chat-owner-mutes");
    status.textContent = "Accounts laden…";
    list.replaceChildren();
    try {
      const mutes = await chatCall("muted-users");
      if (!Array.isArray(mutes))
        throw new Error("De server gaf een ongeldige lijst met dempingen terug.");
      const activeMutes = new Map(mutes.map((mute) => [mute.user_id, mute]));
      const users = isOwner
        ? await chatCall("owner-users")
        : mutes.map((mute) => ({
            user_id: mute.user_id,
            nickname: mute.nickname,
            role: "member",
          }));
      users.forEach((user) => {
        if (user.role === "owner" || user.role === "admin" || user.user_id === currentUserId)
          return;
        const activeMute = activeMutes.get(user.user_id);
        const row = document.createElement("div");
        row.className = "gg-chat-owner-mute-row";
        row.dataset.search = `${user.email || ""} ${user.nickname || ""}`.toLocaleLowerCase();
        row.dataset.muted = String(Boolean(activeMute));
        const label = document.createElement("span");
        label.textContent = isOwner
          ? `${user.email || "Onbekend e-mailadres"} · ${user.nickname || "Geen chatnaam"}`
          : user.nickname || "Onbekende gebruiker";
        if (activeMute) {
          const expires = new Date(activeMute.expires_at);
          const expiryLabel = document.createElement("small");
          expiryLabel.textContent = `Gedempt tot ${
            Number.isNaN(expires.getTime())
              ? "onbekend"
              : new Intl.DateTimeFormat("nl-BE", { dateStyle: "short", timeStyle: "short" }).format(
                  expires
                )
          }`;
          label.appendChild(expiryLabel);
        }
        if (isOwner || activeMute) {
          const action = document.createElement("button");
          action.type = "button";
          action.className = "gg-chat-mod";
          action.textContent = activeMute ? "Ontdempen" : "Dempen";
          action.addEventListener("click", async () => {
            if (activeMute) {
              if (!confirm(`De demping van ${user.email || "dit account"} opheffen?`)) return;
              action.disabled = true;
              status.textContent = `${user.email || "Account"} ontdempen…`;
              try {
                await chatCall("unmute", { userId: user.user_id });
                await loadOwnerMutes();
                status.textContent = `Demping van ${user.email || "account"} opgeheven.`;
                if (logsRequested) await loadLogs();
              } catch (error) {
                status.textContent = `Ontdempen mislukt: ${error.message}`;
                action.disabled = false;
              }
              return;
            }

            const entered = prompt(
              `Hoeveel minuten moet ${user.email || "dit account"} gedempt worden? Kies 1 tot 10080.`,
              "10"
            );
            if (entered === null) return;
            const minutes = Number(entered);
            if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10080) {
              status.textContent = "Vul een geldig aantal minuten in (1 tot 10080).";
              return;
            }
            const reason = requestModerationReason("mute", "gg-chat-mutes-status");
            if (reason === null) return;
            action.disabled = true;
            status.textContent = `${user.email || "Account"} dempen voor ${minutes} minuten…`;
            try {
              await chatCall("mute", { userId: user.user_id, minutes, reason });
              await loadOwnerMutes();
              status.textContent = `${user.email || "Account"} is ${minutes} minuten gedempt.`;
              if (logsRequested) await loadLogs();
            } catch (error) {
              status.textContent = `Dempen mislukt: ${error.message}`;
              action.disabled = false;
            }
          });
          row.append(label, action);
        } else {
          row.appendChild(label);
        }
        list.appendChild(row);
      });
      status.textContent = isOwner
        ? `${activeMutes.size} actief gedempte accounts; je kunt ook andere accounts dempen.`
        : `${activeMutes.size} actieve dempingen.`;
      filterOwnerMutes();
    } catch (error) {
      status.textContent = `Accounts laden mislukt: ${error.message}`;
    }
  }

  function filterOwnerMutes() {
    const query =
      document.getElementById("gg-chat-mutes-search")?.value.trim().toLocaleLowerCase() || "";
    const rows = [...document.querySelectorAll("#gg-chat-owner-mutes .gg-chat-owner-mute-row")];
    let visibleCount = 0;
    rows.forEach((row) => {
      const matches = !query || row.dataset.search.includes(query);
      row.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    const activeCount = rows.filter((row) => !row.hidden && row.dataset.muted === "true").length;
    document.getElementById("gg-chat-mutes-status").textContent = query
      ? `${visibleCount} overeenkomende accounts (${activeCount} actief gedempt).`
      : `${visibleCount} accounts weergegeven (${activeCount} actief gedempt).`;
  }

  function filterOwnerUsers() {
    const query =
      document.getElementById("gg-chat-owner-search")?.value.trim().toLocaleLowerCase() || "";
    const rows = [...document.querySelectorAll("#gg-chat-owner-users .gg-chat-owner-row")];
    let visibleCount = 0;
    rows.forEach((row) => {
      const matches =
        (!query || row.dataset.search.includes(query)) &&
        (ownerListFilter === "all" || Boolean(row.dataset[ownerListFilter]));
      row.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    if (rows.length && visibleCount === 0) {
      document.getElementById("gg-chat-owner-status").textContent =
        "Geen gebruikers gevonden voor deze zoekopdracht.";
    } else if (rows.length) {
      document.getElementById("gg-chat-owner-status").textContent =
        `${visibleCount} van ${rows.length} gebruikers weergegeven.`;
    }
  }

  function renderOwnerRoomTools(roles) {
    const roleSelect = document.getElementById("gg-chat-room-role");
    const roomList = document.getElementById("gg-chat-owner-rooms");
    if (!roleSelect || !roomList) return;
    roleSelect.replaceChildren();
    roles.forEach((role) => {
      const option = document.createElement("option");
      option.value = role.role_id;
      option.textContent = role.name;
      roleSelect.appendChild(option);
    });
    document.getElementById("gg-chat-room-form").hidden = !canManageRooms || !roles.length;
    document.getElementById("gg-chat-room-tools").hidden = !canManageRooms;
    roomList.replaceChildren();
    if (!roles.length) {
      document.getElementById("gg-chat-rooms-status").textContent =
        "Maak eerst een aangepaste rol om een rolruimte te kunnen maken.";
      return;
    }
    loadOwnerRooms();
  }

  async function loadOwnerRooms() {
    if (!canManageRooms) return;
    const status = document.getElementById("gg-chat-rooms-status");
    const list = document.getElementById("gg-chat-owner-rooms");
    status.textContent = "Ruimtes laden…";
    list.replaceChildren();
    try {
      const rooms = await chatCall("owner-rooms");
      if (!Array.isArray(rooms)) throw new Error("De server gaf een ongeldige ruimtelijst terug.");
      if (!rooms.length) {
        status.textContent = "Er zijn nog geen rolruimtes.";
        return;
      }
      status.textContent = "";
      rooms.forEach((room) => {
        const row = document.createElement("div");
        row.className = "gg-chat-room-item";
        const label = document.createElement("span");
        label.textContent = `${room.name} · ${room.role_name}`;
        const remove = document.createElement("button");
        remove.className = "gg-chat-mod";
        remove.type = "button";
        remove.textContent = "Verwijderen";
        remove.addEventListener("click", async () => {
          if (!confirm(`Ruimte ‘${room.name}’ en de berichten daarin verwijderen?`)) return;
          remove.disabled = true;
          try {
            const removedCurrentRoom = currentRoom === room.room_id;
            await chatCall("owner-delete-room", { roomId: room.room_id });
            await loadOwnerRooms();
            const auth = await chatCall("status");
            setAuthState(auth);
            if (removedCurrentRoom || !chatRooms.some((item) => item.room_id === currentRoom)) {
              currentRoom = CHAT_ROOM;
              document.getElementById("gg-chat-room").value = CHAT_ROOM;
              if (joined) await connect();
            }
          } catch (error) {
            status.textContent = `Ruimte verwijderen mislukt: ${error.message}`;
            remove.disabled = false;
          }
        });
        row.append(label, remove);
        list.appendChild(row);
      });
    } catch (error) {
      status.textContent = `Ruimtes laden mislukt: ${error.message}`;
    }
  }

  async function createCustomRoom(event) {
    event.preventDefault();
    if (!canManageRooms) return;
    const status = document.getElementById("gg-chat-rooms-status");
    const nameInput = document.getElementById("gg-chat-room-name");
    const submitButton = document.querySelector("#gg-chat-room-form [type='submit']");
    const name = nameInput.value.trim();
    const roleId = document.getElementById("gg-chat-room-role").value;
    if (!name) {
      status.textContent = "Vul een naam in voor de rolruimte.";
      nameInput.focus();
      return;
    }
    submitButton.disabled = true;
    status.textContent = "Rolruimte maken…";
    try {
      await chatCall("owner-create-room", { name, roleId });
      nameInput.value = "";
      await loadOwnerRooms();
      const auth = await chatCall("status");
      setAuthState(auth);
      status.textContent = "Rolruimte aangemaakt.";
    } catch (error) {
      status.textContent = `Ruimte maken mislukt: ${error.message}`;
    } finally {
      submitButton.disabled = false;
    }
  }

  async function ownerModerate(user, action) {
    if (!isOwner || user.user_id === currentUserId) return;
    if (action === "ban" && !confirm(`${user.email || "Dit account"} permanent bannen?`)) return;
    if (action === "unban" && !confirm(`De ban van ${user.email || "dit account"} opheffen?`))
      return;
    let minutes;
    let reason;
    if (action === "mute") {
      const entered = prompt("Hoeveel minuten dempen? Kies 1 tot 10080 (maximaal 7 dagen).", "10");
      if (entered === null) return;
      minutes = Number(entered);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10080) {
        setStatus("gg-chat-owner-status", "Vul een geldig aantal minuten in (1 tot 10080).", true);
        return;
      }
    }
    if (action === "mute" || action === "ban") {
      reason = requestModerationReason(action, "gg-chat-owner-status");
      if (reason === null) return;
    }
    const status = document.getElementById("gg-chat-owner-status");
    status.textContent =
      action === "mute"
        ? `Account dempen voor ${minutes} minuten…`
        : action === "ban"
          ? "Account permanent bannen…"
          : "Ban opheffen…";
    try {
      await chatCall(action, { userId: user.user_id, minutes, reason });
      const successMessage =
        action === "mute"
          ? `${user.email || "Account"} gedempt voor ${minutes} minuten.`
          : action === "ban"
            ? `${user.email || "Account"} permanent geband.`
            : `Ban opgeheven voor ${user.email || "account"}.`;
      await loadOwnerUsers();
      status.textContent = successMessage;
    } catch (error) {
      status.textContent = `Moderatie mislukt: ${error.message}`;
    }
  }

  async function loadLogs() {
    const panel = document.getElementById("gg-chat-logs");
    if (!panel || !isModerator) return;
    panel.replaceChildren();
    try {
      const logs = await chatCall("logs");
      if (!Array.isArray(logs) || !logs.length) {
        panel.textContent = "Nog geen moderatieacties.";
        return;
      }
      const labels = {
        ban: "Gebruiker geband",
        unban: "Ban opgeheven",
        mute: "Gebruiker gedempt",
        unmute: "Demping opgeheven",
        delete: "Bericht verwijderd",
        edit: "Bericht bewerkt",
        theme_create: "Nieuw thema aangemaakt",
      };
      logs.forEach((log) => {
        const entry = document.createElement("div");
        entry.className = "gg-chat-log";
        const meta = document.createElement("div");
        meta.className = "gg-chat-log-meta";
        const action = document.createElement("strong");
        action.textContent = `${labels[log.action] || "Moderatieactie"} · ${log.target_nickname}`;
        const time = document.createElement("time");
        const date = new Date(log.created_at);
        if (!Number.isNaN(date.getTime())) {
          time.dateTime = date.toISOString();
          time.textContent = new Intl.DateTimeFormat("nl-BE", {
            dateStyle: "short",
            timeStyle: "short",
          }).format(date);
        }
        meta.append(action, time);
        entry.appendChild(meta);
        if (log.message_content) {
          const message = document.createElement("p");
          message.className = "gg-chat-log-content";
          if (log.action === "edit") message.textContent = `Nieuwe tekst: ${log.message_content}`;
          else message.textContent = log.message_content;
          entry.appendChild(message);
        }
        if (log.previous_message_content) {
          const previous = document.createElement("p");
          previous.className = "gg-chat-log-content";
          previous.textContent = `Vorige tekst: ${log.previous_message_content}`;
          entry.appendChild(previous);
        }
        if (log.reason) {
          const reason = document.createElement("p");
          reason.className = "gg-chat-log-content";
          reason.textContent = `Reden: ${log.reason}`;
          entry.appendChild(reason);
        }
        panel.appendChild(entry);
      });
    } catch (error) {
      panel.textContent = `Logs laden mislukt: ${error.message}`;
    }
  }

  async function loadWordAlerts() {
    const status = document.getElementById("gg-chat-word-alert-status");
    const list = document.getElementById("gg-chat-word-alert-list");
    if (!isModerator || !status || !list) return;
    status.textContent = "Meldingen laden…";
    list.replaceChildren();
    try {
      const alerts = await chatCall("word-alerts");
      if (!Array.isArray(alerts) || alerts.length === 0) {
        status.textContent = "Geen geblokkeerde woorden gemeld.";
        return;
      }
      status.textContent = `${alerts.length} recente melding${alerts.length === 1 ? "" : "en"} (maximaal 100).`;
      alerts.forEach((alert) => {
        const row = document.createElement("article");
        row.className = "gg-chat-word-alert";
        const description = document.createElement("strong");
        description.textContent =
          alert.attempt_type === "name"
            ? `Geblokkeerde chatnaam: “${alert.nickname}”`
            : `Geblokkeerd woord: “${alert.matched_word}”`;
        const room = document.createElement("span");
        room.textContent =
          alert.attempt_type === "name"
            ? `Bevat: “${alert.matched_word}”`
            : alert.room === MOD_ROOM
              ? "Mod-chat"
              : "Algemeen";
        const actor = document.createElement("small");
        actor.textContent =
          alert.attempt_type === "name"
            ? `Naamverzoek van ${alert.user_email || "onbekende gebruiker"}`
            : `Door ${alert.nickname || "Onbekende gebruiker"}`;
        const time = document.createElement("time");
        const date = new Date(alert.created_at);
        if (!Number.isNaN(date.getTime())) {
          time.dateTime = date.toISOString();
          time.textContent = new Intl.DateTimeFormat("nl-BE", {
            dateStyle: "short",
            timeStyle: "short",
          }).format(date);
        }
        row.append(description, room, actor, time);
        if (alert.attempt_type === "name" && alert.user_id) {
          const approve = document.createElement("button");
          approve.type = "button";
          approve.className = "gg-chat-mod";
          approve.textContent = "Naam goedkeuren en toepassen";
          approve.addEventListener("click", async () => {
            approve.disabled = true;
            status.textContent = `Chatnaam ‘${alert.nickname}’ goedkeuren…`;
            try {
              const approved = await chatCall("approve-blocked-name", { attemptId: alert.id });
              if (approved?.user_id === currentUserId && typeof approved.nickname === "string") {
                accountNickname = approved.nickname;
                nickname = approved.nickname;
                waitingForNameApproval = false;
                stopNameApprovalPolling();
                document.getElementById("gg-chat-nickname").value = approved.nickname;
              }
              await loadWordAlerts();
              status.textContent = `Chatnaam ‘${alert.nickname}’ is goedgekeurd en direct toegepast.`;
              if (joined) await refreshMessages();
            } catch (error) {
              status.textContent = `Chatnaam goedkeuren mislukt: ${error.message}`;
              approve.disabled = false;
            }
          });
          row.appendChild(approve);
        }
        list.appendChild(row);
      });
    } catch (error) {
      status.textContent = `Meldingen laden mislukt: ${error.message}`;
    }
  }

  async function moderate(action, target) {
    const modal = document.getElementById(CHAT_MODAL_ID);
    if (
      action === "mute" &&
      (!canModerate ||
        modal?.dataset.view !== "chat" ||
        document.getElementById("gg-chat-main").hidden)
    ) {
      return;
    }
    if ((action === "ban" || action === "unban") && !canManageBans) return;
    if (action === "delete" && !canModerate) return;
    const promptText = {
      delete: "Dit bericht verwijderen?",
      ban: "Deze gebruiker permanent bannen?",
      unban: "De ban van deze gebruiker opheffen?",
    }[action];
    if (promptText && !confirm(promptText)) return;
    let minutes;
    let reason;
    if (action === "mute") {
      const entered = prompt("Hoeveel minuten dempen? Kies 1 tot 10080 (maximaal 7 dagen).", "10");
      if (entered === null) return;
      minutes = Number(entered);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10080) {
        setStatus("gg-chat-status", "Vul een geldig aantal minuten in (1 tot 10080).", true);
        return;
      }
    }
    if (action === "mute" || action === "ban") {
      reason = requestModerationReason(action, "gg-chat-status");
      if (reason === null) return;
    }
    try {
      await chatCall(action, {
        room: currentRoom,
        userId: target.user_id,
        messageId: target.id,
        minutes,
        reason,
      });
      setStatus(
        "gg-chat-status",
        action === "delete" ? "Bericht verwijderd." : "Moderatieactie uitgevoerd."
      );
      if ((action === "ban" || action === "unban") && requestedChatView === "bans")
        await loadBans();
      const logs = document.getElementById("gg-chat-logs");
      if (logsRequested && logs) await loadLogs();
      if (joined) await refreshMessages();
    } catch (error) {
      setStatus("gg-chat-status", error.message, true);
    }
  }

  function requestModerationReason(action, statusId) {
    const label = action === "ban" ? "ban" : "mute";
    const reason = prompt(`Geef de reden voor deze ${label} (maximaal 500 tekens):`);
    if (reason === null) return null;
    const trimmed = reason.trim();
    if (!trimmed || trimmed.length > 500) {
      setStatus(statusId, "Vul een reden in van 1 tot 500 tekens.", true);
      return null;
    }
    return trimmed;
  }

  function renderTyping(names) {
    const box = document.getElementById("gg-chat-typing");
    if (!box) return;
    box.replaceChildren();
    if (!names.length) return;
    const dots = document.createElement("span");
    dots.className = "gg-chat-typing-dots";
    dots.innerHTML = "<i></i><i></i><i></i>";
    const text = document.createElement("span");
    text.textContent =
      names.length === 1
        ? `${names[0]} is aan het typen…`
        : names.length === 2
          ? `${names[0]} en ${names[1]} zijn aan het typen…`
          : "Meerdere mensen zijn aan het typen…";
    box.append(dots, text);
  }

  function startTypingPolling() {
    if (typingTimer || typingUnavailable) return;
    typingTimer = setInterval(async () => {
      if (!joined || document.hidden || typingUnavailable) return;
      const room = currentRoom;
      try {
        const names = await chatCall("typing-list", { room });
        if (room === currentRoom && Array.isArray(names)) {
          renderTyping(names.filter((n) => typeof n === "string").slice(0, 3));
        }
      } catch {
        typingUnavailable = true;
        stopTypingPolling();
      }
    }, 2000);
  }

  function stopTypingPolling() {
    if (typingTimer) clearInterval(typingTimer);
    typingTimer = null;
    renderTyping([]);
  }

  function stopPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
    stopTypingPolling();
    stopNameApprovalPolling();
    stopRoomPresence();
  }

  function updatePresenceCount(count) {
    const container = document.getElementById("gg-chat-presence");
    const label = document.getElementById("gg-chat-presence-count");
    if (!container || !label) return;
    const validCount =
      count !== null &&
      count !== undefined &&
      count !== "" &&
      Number.isInteger(Number(count)) &&
      Number(count) >= 0;
    container.dataset.unavailable = String(!validCount);
    label.textContent = validCount ? String(Number(count)) : "—";
    container.title = validCount
      ? `${Number(count)} actieve ${Number(count) === 1 ? "gebruiker" : "gebruikers"} in deze chatruimte`
      : "Aantal actieve chatters is momenteel niet beschikbaar.";
  }

  async function refreshPresenceUsers() {
    const status = document.getElementById("gg-chat-presence-tooltip-status");
    const list = document.getElementById("gg-chat-presence-tooltip-list");
    const room = presenceRoom;
    if (!status || !list || !joined || !room) return;
    const requestId = ++presenceListRequest;
    status.textContent = "Leden laden…";
    list.replaceChildren();
    try {
      const users = await chatCall("presence-list", { room });
      if (
        requestId !== presenceListRequest ||
        !joined ||
        currentRoom !== room ||
        presenceRoom !== room
      )
        return;
      if (
        !Array.isArray(users) ||
        users.some((user) => !user || typeof user.nickname !== "string" || !user.nickname.trim())
      ) {
        throw new Error("De server gaf een ongeldige ledenlijst terug.");
      }
      for (const user of users) {
        const item = document.createElement("span");
        item.textContent = user.nickname;
        list.appendChild(item);
      }
      status.textContent = users.length ? "" : "Niemand is momenteel online.";
    } catch (error) {
      if (
        requestId === presenceListRequest &&
        joined &&
        currentRoom === room &&
        presenceRoom === room
      ) {
        status.textContent = `Ledenlijst laden mislukt: ${error.message}`;
      }
    }
  }

  function resetPresenceTooltip() {
    presenceListRequest += 1;
    const status = document.getElementById("gg-chat-presence-tooltip-status");
    const list = document.getElementById("gg-chat-presence-tooltip-list");
    if (status) status.textContent = "Verbind met een chatruimte om online leden te bekijken.";
    if (list) list.replaceChildren();
  }

  async function refreshRoomPresence(room) {
    try {
      const count = await chatCall("presence-heartbeat", {
        room,
        connectionId: presenceConnectionId,
      });
      if (joined && currentRoom === room && presenceRoom === room) updatePresenceCount(count);
    } catch (error) {
      if (joined && currentRoom === room && presenceRoom === room) updatePresenceCount(null);
      setStatus("gg-chat-auth-status", `Chatters tellen mislukt: ${error.message}`, true);
    }
  }

  function startRoomPresence() {
    stopRoomPresence();
    if (!joined || !currentUserId) return;
    presenceRoom = currentRoom;
    resetPresenceTooltip();
    updatePresenceCount(null);
    void refreshRoomPresence(presenceRoom);
    presenceTimer = setInterval(() => {
      if (joined && presenceRoom) void refreshRoomPresence(presenceRoom);
    }, 20000);
  }

  function stopRoomPresence() {
    if (presenceTimer) clearInterval(presenceTimer);
    presenceTimer = null;
    const room = presenceRoom;
    presenceRoom = "";
    resetPresenceTooltip();
    updatePresenceCount(0);
    if (!room || !currentUserId) return;
    chatCall("presence-leave", { room, connectionId: presenceConnectionId }).catch((error) => {
      updatePresenceCount(null);
      setStatus("gg-chat-auth-status", `Chatstatus bijwerken mislukt: ${error.message}`, true);
    });
  }

  function closeChat() {
    stopPolling();
    closeCounting();
    closeGuessNumber();
    closeWordSnake();
    setReplyTarget(null);
    joined = false;
    connected = false;
    const modal = document.getElementById(CHAT_MODAL_ID);
    modal?.classList.remove("open", "fullscreen");
    document.getElementById(NAME_MODAL_ID)?.classList.remove("open");
    updateConnectionControls();
    setChatSettingsOpen(false);
    updateFullscreenButton();
    logsRequested = false;
    const yalsifyModal = document.getElementById("gg-yalsify-modal");
    document.body.style.overflow = yalsifyModal?.classList.contains("gp-open") ? "hidden" : "";
  }

  document.addEventListener("gg-gridgrades-close-window", closeChat);

  function updateLogsMenuAccess() {
    const logsButton = document.getElementById("gg-chat-open-logs");
    if (logsButton) logsButton.hidden = !canModerate;
    const bansButton = document.getElementById("gg-chat-open-bans");
    if (bansButton) bansButton.hidden = !canManageBans;
    const adminButton = document.getElementById("gg-chat-open-admin");
    if (adminButton)
      adminButton.hidden = !(
        isOwner ||
        canManageUsers ||
        canAssignRoles ||
        canManageRooms ||
        canManageChatRules ||
        canManageEmojis
      );
    const mutesButton = document.getElementById("gg-chat-open-mutes-view");
    if (mutesButton) mutesButton.hidden = !canModerate;
    const wordsButton = document.getElementById("gg-chat-open-blocked-words");
    if (wordsButton) wordsButton.hidden = !canManageBlockedWords;
    const alertsButton = document.getElementById("gg-chat-open-word-alerts");
    if (alertsButton) alertsButton.hidden = !canModerate;
    const ownerMenu = document.getElementById("gg-chat-owner-menu");
    if (ownerMenu) {
      const ownerMenuLabel = ownerMenu.querySelector("#gg-chat-owner-menu-label");
      const ownerMenuTitle = isOwner ? "Owner beheer" : canModerate ? "Moderatie" : "Beheer";
      if (ownerMenuLabel && ownerMenuLabel.textContent !== ownerMenuTitle)
        ownerMenuLabel.textContent = ownerMenuTitle;
      const crownIcon = ownerMenu.querySelector("#gg-chat-owner-menu-crown");
      if (crownIcon) crownIcon.hidden = !isOwner;
      const moderationIcon = ownerMenu.querySelector("#gg-chat-owner-menu-moderation-icon");
      if (moderationIcon) moderationIcon.hidden = isOwner;
      const ownerMenuPanel = ownerMenu.querySelector(".gg-chat-topbar-menu-panel");
      if (ownerMenuPanel) ownerMenuPanel.setAttribute("aria-label", ownerMenuTitle);
      ownerMenu.hidden = !Array.from(ownerMenu.querySelectorAll(".gg-chat-topbar-menu-panel button")).some(
        (button) => !button.hidden
      );
      if (ownerMenu.hidden) ownerMenu.open = false;
    }
  }

  async function refreshLogsMenuAccess() {
    try {
      const auth = await chatCall("status");
      const hasAccess = Boolean(auth?.signedIn && !auth.isBanned);
      isAdmin = hasAccess && Boolean(auth.isAdmin);
      canModerate = hasAccess && Boolean(auth.canModerate || auth.isModerator || auth.isAdmin);
      canManageBans = hasAccess && Boolean(auth.canManageBans || auth.isAdmin);
      canAccessModChat =
        hasAccess && Boolean(auth.canAccessModChat || auth.isModerator || auth.isAdmin);
      canAssignRoles = hasAccess && Boolean(auth.canAssignRoles || auth.isOwner);
      canManageUsers = hasAccess && Boolean(auth.canManageNames || auth.isAdmin || auth.isOwner);
      canManageBlockedWords = hasAccess && Boolean(auth.canManageBlockedWords || auth.isOwner);
      canManageChatRules = hasAccess && Boolean(auth.canManageChatRules || auth.isOwner);
      canManageRooms = hasAccess && Boolean(auth.canManageRooms || auth.isOwner);
      canManageEmojis = hasAccess && Boolean(auth.canManageEmojis || auth.isOwner);
      isModerator = canModerate;
      isOwner = hasAccess && Boolean(auth.isOwner);
      isAdmin = hasAccess && Boolean(auth.isAdmin);
      canPinMessages = isAdmin || isOwner;
      badgeOptions = Array.isArray(auth.badgeOptions) ? auth.badgeOptions : [];
      selectedBadgeRole = typeof auth.badgeRole === "string" ? auth.badgeRole : "";
      updateRoomOptions(auth.rooms);
      currentUserId = auth?.signedIn ? String(auth.user?.id || "") : "";
    } catch {
      isAdmin = false;
      isModerator = false;
      isOwner = false;
      canModerate = false;
      canManageBans = false;
      canManageUsers = false;
      canAccessModChat = false;
      canAssignRoles = false;
      canManageBlockedWords = false;
      canManageChatRules = false;
      canManageRooms = false;
      canManageEmojis = false;
      canUploadBanner = false;
      canPinMessages = false;
      currentUserId = "";
    }
    updateLogsMenuAccess();
  }


  let ownerListFilter = "all";
  let adminPending = null;
  const ADMIN_NAV_ITEMS = [
    { id: "users", label: "Gebruikers", group: "Beheer", kind: "tab", tab: "users", visible: () => isOwner || canManageUsers },
    { id: "roles", label: "Rollen & kamers", kind: "roles", visible: () => isOwner || canAssignRoles || canManageRooms },
    { id: "mutes", label: "Dempen", route: "owner-mutes", visible: () => canModerate },
    { id: "bans", label: "Bans", route: "bans", visible: () => canManageBans },
    { id: "alerts", label: "Woordmeldingen", group: "Inhoud", route: "word-alerts", visible: () => canModerate },
    { id: "words", label: "Woordfilter", route: "blocked-words", words: "", visible: () => canManageBlockedWords },
    { id: "whitelist", label: "Whitelisted words", route: "blocked-words", words: "whitelist", visible: () => canManageBlockedWords },
    { id: "rules", label: "Regels", kind: "tab", tab: "rules", visible: () => isOwner || canManageChatRules },
    { id: "emoji", label: "Emoji's", kind: "tab", tab: "emoji", visible: () => isOwner || canManageEmojis },
    { id: "bots", label: "Botprofielen", kind: "tab", tab: "bots", visible: () => isOwner },
    { id: "themes", label: "Thema's", kind: "themes", visible: () => isOwner },
    { id: "day", label: "Dagoverzicht", group: "Controle", kind: "tab", tab: "day", visible: () => isOwner || canModerate },
    { id: "logs", label: "Logboek", route: "logs", visible: () => canModerate },
  ];
  const ADMIN_VIEWS = ["logs", "bans", "owner-settings", "owner-themes", "owner-mutes", "blocked-words", "word-alerts"];

  function adminNavCurrent() {
    const modal = document.getElementById(CHAT_MODAL_ID);
    const view = modal?.dataset.view || "chat";
    if (view === "logs") return "logs";
    if (view === "bans") return "bans";
    if (view === "word-alerts") return "alerts";
    if (view === "blocked-words") return modal?.dataset.wordsTab === "whitelist" ? "whitelist" : "words";
    if (view === "owner-mutes") return "mutes";
    if (view === "owner-themes") return "themes";
    if (!document.getElementById("gg-chat-owner-themes-panel")?.hidden) return "themes";
    if (!document.getElementById("gg-chat-roles-panel")?.hidden) return "roles";
    if (!document.getElementById("gg-chat-owner-mutes-panel")?.hidden) return "mutes";
    return document.getElementById("gg-chat-owner-panel")?.dataset.adminTab || "users";
  }

  function updateAdminNav() {
    const nav = document.getElementById("gg-chat-admin-nav");
    const modal = document.getElementById(CHAT_MODAL_ID);
    if (!nav || !modal) return;
    const view = modal.dataset.view || "chat";
    const items = ADMIN_NAV_ITEMS.filter((item) => item.visible());
    const show = ADMIN_VIEWS.includes(view) && items.length > 0;
    if ((modal.dataset.adminNav === "1") !== show) {
      if (show) modal.dataset.adminNav = "1";
      else delete modal.dataset.adminNav;
    }
    if (nav.hidden === show) nav.hidden = !show;
    if (!show) return;
    const signature = items.map((item) => item.id).join(",");
    if (nav.dataset.signature !== signature) {
      nav.dataset.signature = signature;
      nav.replaceChildren();
      const brand = document.createElement("div");
      brand.className = "gg-chat-admin-brand";
      brand.innerHTML = `<svg viewBox="0 0 256 256" aria-hidden="true"><path d="M40 24 L108 82 L52 126 Z" fill="#ff520e"/><path d="M216 24 L148 82 L204 126 Z" fill="#ff520e"/><path d="M54 52 L90 82 L62 104 Z" fill="#2b2f36"/><path d="M202 52 L166 82 L194 104 Z" fill="#2b2f36"/><path d="M128 70C176 70 214 92 222 128 214 176 176 220 128 236 80 220 42 176 34 128 42 92 80 70 128 70Z" fill="#ff520e"/><path d="M34 128C50 132 86 140 106 168 112 176 118 182 128 182 138 182 144 176 150 168 170 140 206 132 222 128 214 176 176 220 128 236 80 220 42 176 34 128Z" fill="#fff6ee"/><g class="eo"><ellipse cx="94" cy="128" rx="9" ry="11" fill="#2b2f36"/><ellipse cx="162" cy="128" rx="9" ry="11" fill="#2b2f36"/><circle cx="97" cy="124" r="3" fill="#fff"/><circle cx="165" cy="124" r="3" fill="#fff"/></g><g class="eh" display="none"><path d="M84 132Q94 118 104 132M152 132Q162 118 172 132" fill="none" stroke="#2b2f36" stroke-width="6" stroke-linecap="round"/></g><path d="M116 190Q128 184 140 190 134 202 128 202 122 202 116 190Z" fill="#2b2f36"/><path d="M128 202V210M128 210Q118 218 110 212M128 210Q138 218 146 212" fill="none" stroke="#2b2f36" stroke-width="4" stroke-linecap="round"/></svg><span>Beheer</span>`;
      nav.appendChild(brand);
      items.forEach((item) => {
        if (item.group) {
          const group = document.createElement("div");
          group.className = "gg-chat-admin-group";
          group.textContent = item.group;
          nav.appendChild(group);
        }
        const button = document.createElement("button");
        button.type = "button";
        button.className = "gg-chat-admin-nav-item";
        button.dataset.adminItem = item.id;
        button.textContent = item.label;
        nav.appendChild(button);
      });
      const back = document.createElement("div");
      back.className = "gg-chat-admin-nav-back";
      const backButton = document.createElement("button");
      backButton.type = "button";
      backButton.className = "gg-chat-admin-nav-item";
      backButton.dataset.adminItem = "__chat";
      backButton.textContent = "Terug naar chat";
      back.appendChild(backButton);
      nav.appendChild(back);
    }
    const current = adminNavCurrent();
    nav.querySelectorAll(".gg-chat-admin-nav-item").forEach((button) => {
      const on = button.dataset.adminItem === current;
      button.classList.toggle("on", on);
      if (on) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    const ownerPanel = document.getElementById("gg-chat-owner-panel");
    if (adminPending && view === "owner-settings" && ownerPanel && !ownerPanel.hidden) runAdminPending();
  }

  function runAdminPending() {
    const item = adminPending;
    adminPending = null;
    if (!item) return;
    const ownerPanel = document.getElementById("gg-chat-owner-panel");
    const title = document.querySelector(`#${CHAT_MODAL_ID} .gg-chat-title`);
    if (item.kind === "tab") {
      document.getElementById("gg-chat-roles-panel").hidden = true;
      document.getElementById("gg-chat-owner-mutes-panel").hidden = true;
      document.getElementById("gg-chat-owner-themes-panel").hidden = true;
      document.getElementById("gg-chat-main").hidden = true;
      ownerPanel.dataset.adminTab = item.tab;
      ownerPanel.hidden = false;
      if (item.tab === "day") loadDayOverview();
      if (title) title.textContent = "Chatbeheer";
    } else if (item.kind === "roles") {
      document.getElementById("gg-chat-owner-themes-panel").hidden = true;
      document.getElementById("gg-chat-owner-mutes-panel").hidden = true;
      openOwnerRoles();
    } else if (item.kind === "themes") {
      openOwnerThemes();
    }
    updateAdminNav();
  }

  function goAdminItem(id) {
    const modal = document.getElementById(CHAT_MODAL_ID);
    if (id === "__chat") {
      window.ggOpenGridGradesChat({ view: "chat" });
      return;
    }
    const item = ADMIN_NAV_ITEMS.find((entry) => entry.id === id);
    if (!item || !modal) return;
    if (item.route) {
      modal.dataset.wordsTab = item.words || "";
      if (modal.dataset.view !== item.route) window.ggOpenGridGradesChat({ view: item.route });
      else {
        updateAdminNav();
        if (item.route === "blocked-words") {
          loadBlockedWords();
          loadWhitelist();
        }
      }
      return;
    }
    modal.dataset.wordsTab = "";
    adminPending = item;
    if (modal.dataset.view !== "owner-settings") {
      window.ggOpenGridGradesChat({ view: "owner-settings" });
      return;
    }
    runAdminPending();
  }

  async function loadDayOverview() {
    const input = document.getElementById("gg-chat-day-input");
    const cards = document.getElementById("gg-chat-day-cards");
    const status = document.getElementById("gg-chat-day-status");
    if (!input || !cards || !status) return;
    if (!input.value) input.value = new Date().toLocaleDateString("sv-SE");
    status.textContent = "Dagoverzicht laden…";
    try {
      const data = await chatCall("owner-day-overview", { day: input.value });
      const items = [
        ["Berichten", data.messages],
        ["Actieve chatters", data.chatters],
        ["Nieuwe accounts", data.new_accounts],
        ["Logins in chat", data.logins],
      ];
      cards.replaceChildren();
      items.forEach(([label, value]) => {
        const card = document.createElement("div");
        const number = document.createElement("b");
        number.textContent = String(value ?? 0);
        card.append(number, label);
        cards.appendChild(card);
      });
      status.textContent = `Cijfers van ${input.value} (tijdzone Europe/Brussels).`;
    } catch (error) {
      status.textContent = `Dagoverzicht laden mislukt: ${error.message}`;
    }
  }

  function installNoSpaceNames() {
    if (window.__yalsifyNoSpaceNames) return;
    window.__yalsifyNoSpaceNames = true;
    document.addEventListener("input", (event) => {
      const el = event.target;
      if (!el || el.tagName !== "INPUT") return;
      const label = el.getAttribute("aria-label") || "";
      if (el.id !== "gg-chat-first-name" && el.id !== "gg-chat-profile-name-input" && !label.startsWith("Chatnaam voor")) return;
      if (/\s/.test(el.value)) el.value = el.value.replace(/\s+/g, "");
    }, true);
  }

  function initAdminNav(modal) {
    installNoSpaceNames();
    if (!modal || modal.dataset.adminNavReady) return;
    modal.dataset.adminNavReady = "1";
    modal.addEventListener("click", (event) => {
      const ownerButton = event.target.closest("#gg-chat-owner-menu > summary");
      if (ownerButton) {
        event.preventDefault();
        const menu = document.getElementById("gg-chat-owner-menu");
        if (menu) menu.open = false;
        const first = ADMIN_NAV_ITEMS.find((entry) => entry.visible());
        if (first) goAdminItem(first.id);
        return;
      }
      const item = event.target.closest("[data-admin-item]");
      if (item) goAdminItem(item.dataset.adminItem);
      const filter = event.target.closest(".gg-chat-owner-filter");
      if (filter) {
        ownerListFilter = filter.dataset.filter || "all";
        modal.querySelectorAll(".gg-chat-owner-filter").forEach((chip) => {
          chip.classList.toggle("on", chip === filter);
        });
        filterOwnerUsers();
      }
    });
    let scheduled = false;
    new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        updateAdminNav();
      });
    }).observe(modal, { attributes: true, subtree: true, attributeFilter: ["hidden", "data-view", "data-admin-tab", "data-words-tab"] });
    updateAdminNav();
  }

  function renderOwnerSummary(users) {
    const box = document.getElementById("gg-chat-owner-summary");
    if (!box) return;
    const staff = users.filter((user) => ["owner", "admin", "moderator"].includes(user.role)).length;
    const banned = users.filter((user) => user.is_banned).length;
    const noName = users.filter((user) => !user.nickname || user.nickname === "—").length;
    const cells = [
      [users.length, "accounts"],
      [staff, "staff"],
      [banned, "geband"],
      [noName, "zonder chatnaam"],
    ];
    box.replaceChildren(
      ...cells.map(([value, label]) => {
        const cell = document.createElement("div");
        const number = document.createElement("b");
        number.textContent = String(value);
        cell.append(number, document.createTextNode(label));
        return cell;
      })
    );
  }

  const menuObserver = new MutationObserver(updateLogsMenuAccess);
  menuObserver.observe(document.body, { childList: true, subtree: true });

  window.ggOpenGridGradesChat = (options = {}) => {
    document.dispatchEvent(new Event("gg-yalsify-close-window"));
    buildChat();
    rulesAcceptedForOpening = false;
    const modal = document.getElementById(CHAT_MODAL_ID);
    logsRequested = options.view === "logs";
    modal.dataset.view = [
      "logs",
      "bans",
      "owner-settings",
      "owner-themes",
      "owner-icons",
      "owner-mutes",
      "blocked-words",
      "word-alerts",
    ].includes(options.view)
      ? options.view
      : "chat";
    requestedChatView = modal.dataset.view;
    modal.querySelector(".gg-chat-title").textContent = chatTitleForView(requestedChatView);
    modal.querySelector("#gg-chat-admin-tools").hidden = true;
    modal.querySelector("#gg-chat-logs").replaceChildren();
    modal.querySelector("#gg-chat-bans-area").hidden = true;
    modal.querySelector("#gg-chat-owner-panel").hidden = true;
    modal.querySelector("#gg-chat-owner-panel").dataset.adminTab = "users";
    modal.querySelector("#gg-chat-owner-mutes-panel").hidden = true;
    modal.querySelector("#gg-chat-owner-themes-panel").hidden = true;
    modal.querySelector("#gg-chat-roles-panel").hidden = true;
    modal.querySelector("#gg-chat-blocked-words-panel").hidden = true;
    modal.querySelector("#gg-chat-main").hidden = false;
    modal.querySelector("#gg-chat-word-alerts").hidden = modal.dataset.view !== "word-alerts";
    showChatModal();
    loadChatTheme().finally(() => startChat(modal.dataset.view));
  };
  document.addEventListener("click", (event) => {
    const routes = {
      "gg-chat-open-logs": "logs",
      "gg-chat-open-bans": "bans",
      "gg-chat-open-admin": "owner-settings",
      "gg-chat-open-mutes-view": "owner-mutes",
      "gg-chat-open-blocked-words": "blocked-words",
      "gg-chat-open-word-alerts": "word-alerts",
      "gg-chat-logs-back": "chat",
      "gg-chat-bans-back": "chat",
      "gg-chat-blocked-words-back": "chat",
    };
    const button = event.target.closest(
      Object.keys(routes)
        .map((id) => `#${id}`)
        .join(",")
    );
    if (button) window.ggOpenGridGradesChat({ view: routes[button.id] });
  });
  updateMentionBadge();
  refreshLogsMenuAccess();
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (document.getElementById(NAME_MODAL_ID)?.classList.contains("open")) closeNamePicker();
    else if (document.getElementById(CHAT_MODAL_ID)?.classList.contains("open")) {
      const chatModal = document.getElementById(CHAT_MODAL_ID);
      const openMenu = chatModal.querySelector(".gg-chat-topbar-menu[open]");
      if (openMenu) openMenu.open = false;
      else closeChat();
    }
  });
})();

// Smartschool++-kleuren overnemen als de chat in Smartschool is ingesloten.
(() => {
  if (window.parent === window) return;
  const STYLE_ID = "gg-chat-ss-theme";
  const safe = (value) => (/^[#a-z0-9(),.%\s-]{1,40}$/i.test(String(value)) ? String(value) : "");
  const luminance = (color) => {
    const probe = document.createElement("span");
    probe.style.color = color;
    document.body.appendChild(probe);
    const match = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g);
    probe.remove();
    if (!match) return 1;
    const [r, g, b] = match.slice(0, 3).map(Number);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  };
  const apply = (theme) => {
    const t = {};
    for (const key of ["accent", "base00", "base01", "base02", "text"]) {
      t[key] = safe(theme?.[key]);
      if (!t[key]) return;
    }
    const dark = luminance(t.base01) < 0.5;
    document.getElementById(STYLE_ID)?.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    const vars = `--chat-ink:${t.text};--chat-muted:color-mix(in srgb,${t.text} 62%,${t.base01});--chat-line:${t.base02};--chat-surface:${t.base01};--chat-subtle:${t.base00};--chat-accent:${t.accent};--chat-accent-hover:color-mix(in srgb,${t.accent} 82%,#000);`;
    const ids = ["chat", "name", "counting", "guess-number", "word-snake"].map((n) => `gg-gridgrades-${n}`);
    ids.push("gg-chat-profile");
    const root = ids.map((id) => `html #${id},html #${id}[data-theme="dark"]`).join(",");
    const fields = ids.map((id) => `html #${id} input,html #${id} select,html #${id} textarea`).join(",");
    style.textContent = `${root}{${vars}}` +
      `${fields}{border-color:${t.base02};background-color:${t.base00};color:${t.text};}` +
      `html #gg-gridgrades-chat .gg-chat-reaction{border-color:${t.base02};background:${t.base00};color:${t.text};}` +
      `html #gg-gridgrades-chat .gg-chat-button,html #gg-gridgrades-name .gg-chat-button{color:${luminance(t.accent) > 0.62 ? "#111" : "#fff"};}`;
    document.head.appendChild(style);
  };
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    if (event.data?.type === "yalsify-chat-theme") apply(event.data.theme);
  });
  window.parent.postMessage({ type: "yalsify-chat-need-theme" }, "*");
})();
