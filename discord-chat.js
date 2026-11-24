"use strict";

(() => {
  /* ═══════════════════════════════════════
     CONFIG
  ═══════════════════════════════════════ */
  const API_URL       = "https://ckyesuxrwsavqmqverdb.supabase.co";
  const PUB_KEY       = "sb_publishable_SoLVNu7qu-GFqpb1GdePTg_P5xUR0-Z";
  const SESSION_KEY   = "yalsify_web_chat_session";
  const CHANNELS_KEY  = "yalsify_custom_channels";
  const DEFAULT_RULES = "Behandel anderen met respect.\nDeel geen persoonlijke gegevens.\nPlaats geen ongepaste inhoud.";
  const POLL_MS       = 12_000;
  const PRESENCE_MS   = 20_000;

  /* Vaste categorieën met hun vaste kanalen.
     custom:true kanalen worden uit localStorage geladen en toegevoegd. */
  const BASE_CATEGORIES = [
    {
      id: "cat-info",
      label: "Informatie",
      channels: [
        { id: "announcements", name: "aankondigingen", type: "announcement", topic: "Officiële aankondigingen van het beheerteam." },
        { id: "regels",        name: "regels",         type: "announcement", topic: "De regels van de server." },
      ],
    },
    {
      id: "cat-public",
      label: "Openbare kanalen",
      channels: [
        { id: "algemeen",      name: "algemeen",      type: "text", topic: "Algemene chat voor iedereen." },
        { id: "introductions", name: "introductions", type: "text", topic: "Stel jezelf voor aan de community!" },
        { id: "off-topic",     name: "off-topic",     type: "text", topic: "Alles buiten school." },
      ],
    },
    {
      id: "cat-school",
      label: "School",
      channels: [
        { id: "huiswerk", name: "huiswerk",       type: "text", topic: "Vragen en hulp bij huiswerk." },
        { id: "tips",     name: "tips-en-tricks", type: "text", topic: "Handige tips voor Smartschool en schoolwerk." },
      ],
    },
    {
      id: "cat-fun",
      label: "Fun",
      channels: [
        { id: "games", name: "games", type: "text", topic: "Praat over games, scores en meer." },
        { id: "memes", name: "memes", type: "text", topic: "Laat je beste memes zien." },
      ],
    },
  ];

  /* ═══════════════════════════════════════
     STATE
  ═══════════════════════════════════════ */
  let session        = null;
  let nickname       = "";
  let chatRules      = "";
  let isMuted        = false;
  let isAdmin        = false;
  let isModerator    = false;
  let isOwner        = false;
  let currentChannel = "algemeen";
  let pollTimer      = null;
  let presenceTimer  = null;
  let rulesShownAt   = 0;
  let rulesTimer     = null;
  let loading        = false;
  let oauthError     = "";

  /* Vlakke map van alle kanalen (id → meta) — wordt gevuld door buildChannelList() */
  let channelMeta = {};

  /* Categorie waaraan een nieuw kanaal wordt toegevoegd */
  let createTargetCatId = null;

  /* ═══════════════════════════════════════
     CUSTOM KANALEN (localStorage)
  ═══════════════════════════════════════ */
  function loadCustomChannels() {
    try {
      return JSON.parse(localStorage.getItem(CHANNELS_KEY) || "{}");
    } catch { return {}; }
  }

  function saveCustomChannels(data) {
    localStorage.setItem(CHANNELS_KEY, JSON.stringify(data));
  }

  /* Geeft een array van custom kanalen voor een categorie-id */
  function getCustomForCat(catId) {
    const all = loadCustomChannels();
    return Array.isArray(all[catId]) ? all[catId] : [];
  }

  function addCustomChannel(catId, channel) {
    const all = loadCustomChannels();
    if (!Array.isArray(all[catId])) all[catId] = [];
    all[catId].push(channel);
    saveCustomChannels(all);
  }

  function removeCustomChannel(catId, channelId) {
    const all = loadCustomChannels();
    if (!Array.isArray(all[catId])) return;
    all[catId] = all[catId].filter(c => c.id !== channelId);
    saveCustomChannels(all);
  }

  /* ═══════════════════════════════════════
     DOM helpers
  ═══════════════════════════════════════ */
  const $ = id => document.getElementById(id);

  function setStatus(id, msg, err = false) {
    const el = $(id);
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("error", err);
  }

  /* ═══════════════════════════════════════
     AVATAR
  ═══════════════════════════════════════ */
  const COLORS = ["#5865f2","#ed4245","#3ba55c","#faa81a","#eb459e","#1abc9c","#e67e22"];
  function avatarColor(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return COLORS[h % COLORS.length];
  }
  function avatarUrl(path) {
    if (typeof path !== "string" || !path) return "";
    return `${API_URL}/storage/v1/object/public/yalsify-chat-avatars/${path.split("/").map(encodeURIComponent).join("/")}`;
  }
  function makeAvatarEl(name, avatarPath, cls = "dc-msg-avatar") {
    const el = document.createElement("div");
    el.className = cls;
    el.style.background = avatarColor(name);
    const url = avatarUrl(avatarPath);
    if (url) {
      const img = document.createElement("img");
      img.src = url; img.alt = "";
      img.onerror = () => { img.remove(); el.textContent = name.slice(0,1).toUpperCase(); };
      el.appendChild(img);
    } else {
      el.textContent = name.slice(0,1).toUpperCase();
    }
    return el;
  }

  /* ═══════════════════════════════════════
     KANAAL SIDEBAR OPBOUWEN
  ═══════════════════════════════════════ */
  const SVG_TEXT = `<svg class="dc-channel-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h16v12H9l-5 3Z"/></svg>`;
  const SVG_ANN  = `<svg class="dc-channel-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a3 3 0 0 1 0 6M10 8v11m0-11H7a4 4 0 0 0 0 8h3m0-8h3.6a3 3 0 0 0 2.4-4.8L17 2l-7 6Z"/></svg>`;
  const SVG_DEL  = `<button class="dc-channel-delete" title="Kanaal verwijderen" aria-label="Kanaal verwijderen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>`;
  const SVG_PLUS = `<button class="dc-cat-add" title="Kanaal aanmaken" aria-label="Kanaal aanmaken"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`;
  const SVG_CHEVRON = `<svg class="dc-cat-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;

  function channelEl(ch, catId) {
    channelMeta[ch.id] = { ...ch };
    const div = document.createElement("div");
    div.className = "dc-channel";
    div.dataset.channel = ch.id;
    div.dataset.catId   = catId;
    if (ch.custom) div.dataset.custom = "true";
    div.setAttribute("role", "button");
    div.setAttribute("tabindex", "0");
    div.innerHTML = (ch.type === "announcement" ? SVG_ANN : SVG_TEXT) +
      `<span class="dc-channel-name">${ch.name}</span>` +
      (ch.custom ? SVG_DEL : "");
    div.addEventListener("click", e => {
      /* verwijder-knop */
      if (e.target.closest(".dc-channel-delete")) {
        e.stopPropagation();
        deleteChannel(catId, ch.id);
        return;
      }
      if (session) switchChannel(ch.id);
    });
    div.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") div.click();
    });
    return div;
  }

  function buildChannelList() {
    const scroll = $("dc-channel-scroll");
    scroll.replaceChildren();
    channelMeta = {};

    BASE_CATEGORIES.forEach(cat => {
      const custom = getCustomForCat(cat.id);
      const allChannels = [...cat.channels, ...custom];

      const section = document.createElement("div");
      section.className = "dc-category";
      section.id = cat.id;

      /* header */
      const header = document.createElement("div");
      header.className = "dc-category-header";
      header.innerHTML = SVG_CHEVRON +
        `<span class="dc-cat-label">${cat.label}</span>` + SVG_PLUS;

      /* inklappen */
      header.querySelector(".dc-cat-arrow").addEventListener("click", e => {
        e.stopPropagation();
        section.classList.toggle("collapsed");
      });
      header.querySelector(".dc-cat-label").addEventListener("click", () => {
        section.classList.toggle("collapsed");
      });

      /* + knop */
      const plusBtn = header.querySelector(".dc-cat-add");
      plusBtn.addEventListener("click", e => {
        e.stopPropagation();
        openCreateModal(cat.id, cat.label);
      });

      section.appendChild(header);

      const list = document.createElement("div");
      list.className = "dc-channel-list";
      list.id = "cat-list-" + cat.id;
      allChannels.forEach(ch => list.appendChild(channelEl(ch, cat.id)));
      section.appendChild(list);
      scroll.appendChild(section);
    });
  }

  /* ═══════════════════════════════════════
     KANAAL VERWIJDEREN
  ═══════════════════════════════════════ */
  function deleteChannel(catId, channelId) {
    if (!isOwner) return;
    if (!confirm(`Kanaal "#${channelMeta[channelId]?.name}" verwijderen?`)) return;
    removeCustomChannel(catId, channelId);
    buildChannelList();
    /* als dit het actieve kanaal was, switch naar algemeen */
    if (currentChannel === channelId) switchChannel("algemeen");
    else {
      /* herstel actieve markering */
      document.querySelectorAll(".dc-channel").forEach(el => {
        el.classList.toggle("active", el.dataset.channel === currentChannel);
      });
    }
  }

  /* ═══════════════════════════════════════
     KANAAL AANMAKEN MODAL
  ═══════════════════════════════════════ */
  let createModalType = "text";

  function openCreateModal(catId, catLabel) {
    if (!isOwner) return;
    createTargetCatId = catId;
    $("dc-create-cat-name").textContent = catLabel;
    $("dc-create-name").value  = "";
    $("dc-create-topic").value = "";
    setStatus("dc-create-status", "");
    createModalType = "text";
    document.querySelectorAll(".dc-modal-type-btn").forEach(b => {
      b.classList.toggle("selected", b.dataset.type === "text");
    });
    $("dc-create-modal").hidden = false;
    $("dc-create-name").focus();
  }

  function closeCreateModal() {
    $("dc-create-modal").hidden = true;
    createTargetCatId = null;
  }

  /* type knoppen in modal */
  document.querySelectorAll(".dc-modal-type-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      createModalType = btn.dataset.type;
      document.querySelectorAll(".dc-modal-type-btn").forEach(b => {
        b.classList.toggle("selected", b === btn);
      });
    });
  });

  $("dc-create-cancel").addEventListener("click", closeCreateModal);

  /* Escape sluit modal */
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("dc-create-modal").hidden) closeCreateModal();
  });

  /* Klik buiten modal sluit hem */
  $("dc-create-modal").addEventListener("click", e => {
    if (e.target === $("dc-create-modal")) closeCreateModal();
  });

  $("dc-create-submit").addEventListener("click", () => {
    if (!isOwner || !createTargetCatId) return;

    const rawName = $("dc-create-name").value.trim();
    if (!rawName) { setStatus("dc-create-status", "Vul een kanaalnaam in.", true); return; }
    if (rawName.length > 40) { setStatus("dc-create-status", "Naam mag maximaal 40 tekens zijn.", true); return; }

    /* slug: kleine letters, spaties → koppelteken, alleen a-z 0-9 en koppelteken */
    const id = rawName.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9\-]/g, "");
    if (!id) { setStatus("dc-create-status", "Gebruik letters of cijfers in de naam.", true); return; }

    /* duplicaat check */
    if (channelMeta[id]) { setStatus("dc-create-status", "Er bestaat al een kanaal met die naam.", true); return; }

    const topic = $("dc-create-topic").value.trim();
    const channel = {
      id,
      name:   id,
      type:   createModalType,
      topic:  topic || `#${id} kanaal.`,
      custom: true,
    };

    addCustomChannel(createTargetCatId, channel);
    buildChannelList();

    /* herstel actieve markering */
    document.querySelectorAll(".dc-channel").forEach(el => {
      el.classList.toggle("active", el.dataset.channel === currentChannel);
    });

    closeCreateModal();

    /* switch direct naar het nieuwe kanaal */
    if (session) switchChannel(id);
  });

  /* ═══════════════════════════════════════
     HTTP / RPC
  ═══════════════════════════════════════ */
  async function req(path, { method = "GET", token, body } = {}) {
    const headers = { apikey: PUB_KEY, "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const r = await fetch(`${API_URL}${path}`, {
      method, headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await r.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); }
      catch { throw new Error("Ongeldig antwoord van server."); }
    }
    if (!r.ok) {
      const e = new Error(data?.msg || data?.message || data?.error_description || data?.error || `Serverfout (${r.status}).`);
      e.status = r.status;
      throw e;
    }
    return data;
  }

  async function rpc(name, args = {}) {
    if (!session) throw new Error("Niet aangemeld.");
    return req(`/rest/v1/rpc/${name}`, { method: "POST", token: session.access_token, body: args });
  }

  /* ═══════════════════════════════════════
     SESSIE
  ═══════════════════════════════════════ */
  function saveSession(s) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
  function readSession() {
    try {
      const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      return s?.access_token && s?.refresh_token ? s : null;
    } catch { sessionStorage.removeItem(SESSION_KEY); return null; }
  }

  async function getSession() {
    const s = readSession();
    if (!s) return null;
    if (Number(s.expires_at) > Math.floor(Date.now() / 1000) + 60) return s;
    try {
      const r = await req("/auth/v1/token?grant_type=refresh_token", {
        method: "POST", body: { refresh_token: s.refresh_token },
      });
      if (!r?.access_token) throw new Error("Vernieuwen mislukt.");
      const updated = {
        access_token:  r.access_token,
        refresh_token: r.refresh_token,
        expires_at:    Math.floor(Date.now() / 1000) + Number(r.expires_in || 3600),
      };
      saveSession(updated);
      return updated;
    } catch (e) {
      if (e.status === 400 || e.status === 401) { sessionStorage.removeItem(SESSION_KEY); return null; }
      throw e;
    }
  }

  /* ═══════════════════════════════════════
     OAUTH
  ═══════════════════════════════════════ */
  function consumeOAuth() {
    const p = new URLSearchParams(location.hash.slice(1));
    const at = p.get("access_token"), rt = p.get("refresh_token");
    const err = p.get("error_description") || p.get("error");
    if (!at && !err) return;
    if (err) oauthError = err;
    if (at && rt) {
      saveSession({ access_token: at, refresh_token: rt,
        expires_at: Math.floor(Date.now() / 1000) + Number(p.get("expires_in") || 3600) });
    }
    history.replaceState(null, "", location.pathname);
  }

  function beginOAuth(provider) {
    if (location.protocol !== "https:") {
      setStatus("dc-auth-status", "Aanmelden werkt zodra de site via HTTPS bereikbaar is.", true);
      return;
    }
    const url = new URL(`${API_URL}/auth/v1/authorize`);
    url.searchParams.set("provider", provider);
    url.searchParams.set("redirect_to", `${location.origin}${location.pathname}`);
    url.searchParams.set("flow_type", "implicit");
    location.assign(url.toString());
  }

  /* ═══════════════════════════════════════
     BERICHTEN RENDEREN
  ═══════════════════════════════════════ */
  function formatTime(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const isToday = d.toDateString() === new Date().toDateString();
    return isToday
      ? d.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString("nl-BE", { day: "numeric", month: "short" }) + " " +
        d.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  function renderMessages(msgs) {
    const wrap = $("dc-messages");
    wrap.replaceChildren();
    if (!Array.isArray(msgs) || !msgs.length) return;

    const ordered = [...msgs].reverse();
    let lastAuthor = null, lastDate = null;

    ordered.forEach(msg => {
      const msgDate = new Date(msg.created_at).toDateString();
      if (msgDate !== lastDate) {
        const sep = document.createElement("div");
        sep.className = "dc-day-sep";
        sep.textContent = formatDate(msg.created_at);
        wrap.appendChild(sep);
        lastDate = msgDate;
        lastAuthor = null;
      }

      const authorName = typeof msg.nickname === "string" && msg.nickname ? msg.nickname : "Gebruiker";
      const grouped = authorName === lastAuthor;
      lastAuthor = authorName;

      const row = document.createElement("div");
      row.className = "dc-msg " + (grouped ? "grouped" : "first");

      if (grouped) {
        const th = document.createElement("div");
        th.className = "dc-msg-time-hover";
        th.textContent = new Date(msg.created_at).toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });
        row.appendChild(th);
      } else {
        row.appendChild(makeAvatarEl(authorName, msg.avatar_path, "dc-msg-avatar"));
      }

      const body = document.createElement("div");
      body.className = "dc-msg-body";

      if (!grouped) {
        const hd = document.createElement("div");
        hd.className = "dc-msg-header";
        const au = document.createElement("span");
        au.className = "dc-msg-author";
        au.textContent = authorName;
        hd.appendChild(au);
        if (msg.is_owner || msg.is_admin || msg.is_moderator) {
          const badge = document.createElement("span");
          badge.className = "dc-msg-badge " + (msg.is_owner ? "owner" : msg.is_admin ? "admin" : "mod");
          badge.textContent = msg.is_owner ? "Owner" : msg.is_admin ? "Admin" : "Mod";
          hd.appendChild(badge);
        }
        const tm = document.createElement("span");
        tm.className = "dc-msg-time";
        tm.textContent = formatTime(msg.created_at);
        hd.appendChild(tm);
        body.appendChild(hd);
      }

      const content = document.createElement("p");
      content.className = "dc-msg-content";
      content.textContent = typeof msg.content === "string" ? msg.content : "";
      body.appendChild(content);
      row.appendChild(body);
      wrap.appendChild(row);
    });

    const w = $("dc-messages-wrap");
    w.scrollTop = w.scrollHeight;
  }

  /* ═══════════════════════════════════════
     BERICHTEN LADEN
  ═══════════════════════════════════════ */
  async function loadMessages(quiet = false) {
    if (loading) return;
    loading = true;
    if (!quiet) $("dc-loading").hidden = false;
    try {
      const data = await rpc("chat_list_messages", { p_room: currentChannel });
      renderMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      if (!quiet) setStatus("dc-compose-status", e.message, true);
      if (e.status === 401) { session = null; showAuth(); }
    } finally {
      loading = false;
      $("dc-loading").hidden = true;
    }
  }

  /* ═══════════════════════════════════════
     PRESENCE
  ═══════════════════════════════════════ */
  async function refreshPresence() {
    try {
      const data = await rpc("chat_presence_list", { p_room: currentChannel });
      const list = Array.isArray(data) ? data : [];
      $("dc-online-count").textContent = list.length;
      const container = $("dc-online-list");
      container.replaceChildren();
      list.forEach(user => {
        const name = user.nickname || "Gebruiker";
        const item = document.createElement("div");
        item.className = "dc-member";
        const av = makeAvatarEl(name, user.avatar_path, "dc-member-avatar");
        const dot = document.createElement("div");
        dot.className = "dc-member-status";
        av.appendChild(dot);
        const nm = document.createElement("div");
        nm.className = "dc-member-name";
        nm.textContent = name;
        item.append(av, nm);
        container.appendChild(item);
      });
    } catch { /* stil falen */ }
  }

  /* ═══════════════════════════════════════
     POLLING
  ═══════════════════════════════════════ */
  function startPolling() {
    stopPolling();
    pollTimer     = setInterval(() => { if (session) loadMessages(true); }, POLL_MS);
    presenceTimer = setInterval(() => { if (session) refreshPresence(); }, PRESENCE_MS);
  }
  function stopPolling() {
    clearInterval(pollTimer);
    clearInterval(presenceTimer);
    pollTimer = presenceTimer = null;
  }

  /* ═══════════════════════════════════════
     KANAAL WISSELEN
  ═══════════════════════════════════════ */
  const ICON_TOPBAR = {
    text: `<svg class="dc-topbar-channel-icon" id="dc-topbar-icon" viewBox="0 0 24 24" fill="none" stroke="#949ba4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4.5h16v12H9l-5 3Z"/></svg>`,
    announcement: `<svg class="dc-topbar-channel-icon" id="dc-topbar-icon" viewBox="0 0 24 24" fill="none" stroke="#949ba4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a3 3 0 0 1 0 6M10 8v11m0-11H7a4 4 0 0 0 0 8h3m0-8h3.6a3 3 0 0 0 2.4-4.8L17 2l-7 6Z"/></svg>`,
  };

  function switchChannel(id) {
    const meta = channelMeta[id];
    if (!meta) return;
    currentChannel = id;

    /* actief markeren */
    document.querySelectorAll(".dc-channel").forEach(el => {
      el.classList.toggle("active", el.dataset.channel === id);
    });

    /* topbar */
    $("dc-topbar-icon").outerHTML = ICON_TOPBAR[meta.type] || ICON_TOPBAR.text;
    $("dc-topbar-name").textContent  = meta.name;
    $("dc-topbar-topic").textContent = meta.topic || "";

    /* welkomst */
    $("dc-welcome-title").textContent = "# " + meta.name;
    $("dc-welcome-desc").innerHTML = `Dit is het begin van het <strong>#${meta.name}</strong> kanaal.`;
    $("dc-welcome-icon").innerHTML = meta.type === "announcement"
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="#dcddde" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a3 3 0 0 1 0 6M10 8v11m0-11H7a4 4 0 0 0 0 8h3m0-8h3.6a3 3 0 0 0 2.4-4.8L17 2l-7 6Z"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="#dcddde" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4.5h16v12H9l-5 3Z"/></svg>`;

    /* compose placeholder */
    $("dc-compose-input").placeholder = `Stuur een bericht naar #${meta.name}`;

    /* announcement read-only */
    const isAnn = meta.type === "announcement";
    const canWrite = !isAnn || isAdmin || isOwner;
    $("dc-readonly-bar").hidden = canWrite;
    $("dc-compose-wrap").hidden = !canWrite || isMuted;
    $("dc-muted-bar").hidden    = !isMuted;

    /* berichten opnieuw laden */
    $("dc-messages").replaceChildren();
    if (session) loadMessages();
  }

  /* ═══════════════════════════════════════
     VIEWS: auth / naam / regels / chat
  ═══════════════════════════════════════ */
  function showAuth() {
    stopPolling();
    $("dc-auth-overlay").hidden  = false;
    $("dc-name-overlay").hidden  = true;
    $("dc-rules-overlay").hidden = true;
    const httpsOk = location.protocol === "https:";
    document.querySelectorAll("[data-auth]").forEach(b => { b.disabled = !httpsOk; });
    setStatus("dc-auth-status",
      oauthError ? oauthError :
      httpsOk    ? "Je bent nog niet aangemeld." :
                   "Aanmelden is beschikbaar zodra de site via HTTPS bereikbaar is.",
      Boolean(oauthError)
    );
    oauthError = "";
  }

  function showNameScreen() {
    $("dc-auth-overlay").hidden  = true;
    $("dc-name-overlay").hidden  = false;
    $("dc-rules-overlay").hidden = true;
  }

  function showRules() {
    $("dc-auth-overlay").hidden  = true;
    $("dc-name-overlay").hidden  = true;
    $("dc-rules-overlay").hidden = false;
    $("dc-rules-body").textContent = chatRules.trim() || DEFAULT_RULES;
    const btn = $("dc-rules-accept");
    btn.disabled = true;
    rulesShownAt = Date.now();
    clearInterval(rulesTimer);
    const tick = () => {
      const rem = Math.max(0, Math.ceil((rulesShownAt + 5000 - Date.now()) / 1000));
      if (rem > 0) {
        $("dc-rules-countdown").textContent = `Je kunt de regels over ${rem} seconden accepteren.`;
      } else {
        btn.disabled = false;
        $("dc-rules-countdown").textContent = "Je kunt nu accepteren en deelnemen.";
        clearInterval(rulesTimer);
      }
    };
    tick();
    rulesTimer = setInterval(tick, 200);
  }

  function enterRoom() {
    $("dc-auth-overlay").hidden  = true;
    $("dc-name-overlay").hidden  = true;
    $("dc-rules-overlay").hidden = true;

    /* user bar */
    $("dc-user-name").textContent = nickname;
    $("dc-user-tag").textContent  = isOwner ? "Owner" : isAdmin ? "Admin" : isModerator ? "Moderator" : "";
    const av = $("dc-user-avatar");
    av.textContent = nickname.slice(0,1).toUpperCase();
    av.style.background = avatarColor(nickname);

    /* owner = body klasse voor CSS hooks (+ knopjes, verwijder-knopjes) */
    if (isOwner || isAdmin) document.body.classList.add("is-owner");

    /* muted */
    $("dc-muted-bar").hidden    = !isMuted;
    $("dc-compose-wrap").hidden = isMuted;
    if (!isMuted) {
      $("dc-compose-send").disabled  = false;
      $("dc-compose-input").disabled = false;
    }

    switchChannel(currentChannel);
    startPolling();
    refreshPresence();
  }

  /* ═══════════════════════════════════════
     INITIALISATIE
  ═══════════════════════════════════════ */
  async function init() {
    buildChannelList();
    $("dc-loading").hidden = false;
    try {
      session = await getSession();
      if (!session) return showAuth();

      const user = await req("/auth/v1/user", { token: session.access_token });
      if (!user?.id) throw new Error("Chatsessie kon niet worden gecontroleerd.");
      if (!user.email_confirmed_at && !user.confirmed_at) throw new Error("Bevestig eerst je e-mailadres.");

      const banned = await rpc("chat_is_banned");
      if (banned === true) throw new Error("Dit account heeft geen toegang tot de chat.");

      const settings = await rpc("chat_get_name_settings");
      nickname    = typeof settings?.nickname   === "string" ? settings.nickname   : "";
      chatRules   = typeof settings?.chat_rules === "string" ? settings.chat_rules : "";
      isMuted     = settings?.is_muted     === true;
      isAdmin     = settings?.is_admin     === true;
      isModerator = settings?.is_moderator === true;
      isOwner     = settings?.is_owner     === true;

      if (!nickname) return showNameScreen();
      showRules();
    } catch (e) {
      if (e.status === 401) session = null;
      showAuth();
      setStatus("dc-auth-status", e.message, true);
    } finally {
      $("dc-loading").hidden = true;
    }
  }

  /* ═══════════════════════════════════════
     EVENT LISTENERS
  ═══════════════════════════════════════ */

  /* OAuth */
  document.querySelectorAll("[data-auth]").forEach(btn => {
    btn.addEventListener("click", () => beginOAuth(btn.dataset.auth));
  });

  /* Naam */
  $("dc-name-submit").addEventListener("click", async () => {
    const name = $("dc-name-input").value.trim();
    if (!name || name.length > 24) { setStatus("dc-name-status", "Kies een naam van 1 tot 24 tekens.", true); return; }
    $("dc-name-submit").disabled = true;
    setStatus("dc-name-status", "");
    try {
      session = await getSession();
      if (!session) return showAuth();
      const valid = await rpc("chat_validate_nickname", { p_nickname: name, p_room: "algemeen" });
      if (valid !== true) throw new Error("Deze naam bevat een woord dat niet is toegestaan.");
      const saved = await rpc("chat_save_own_name", { p_nickname: name });
      nickname = typeof saved === "string" ? saved : name;
      const settings = await rpc("chat_get_name_settings");
      chatRules = typeof settings?.chat_rules === "string" ? settings.chat_rules : "";
      isMuted   = settings?.is_muted === true;
      showRules();
    } catch (e) {
      setStatus("dc-name-status", e.message, true);
    } finally {
      $("dc-name-submit").disabled = false;
    }
  });
  $("dc-name-input").addEventListener("keydown", e => { if (e.key === "Enter") $("dc-name-submit").click(); });

  /* Regels */
  $("dc-rules-accept").addEventListener("click", async () => {
    if ($("dc-rules-accept").disabled || Date.now() - rulesShownAt < 5000) return;
    clearInterval(rulesTimer);
    session = await getSession();
    if (!session) return showAuth();
    enterRoom();
  });

  /* Berichten sturen */
  $("dc-compose-form").addEventListener("submit", async e => {
    e.preventDefault();
    const input   = $("dc-compose-input");
    const content = input.value.trim();
    if (!content || content.length > 1000 || isMuted) return;
    const btn = $("dc-compose-send");
    btn.disabled = true;
    setStatus("dc-compose-status", "");
    try {
      session = await getSession();
      if (!session) return showAuth();
      const result = await rpc("chat_send_message", {
        p_room: currentChannel, p_nickname: nickname, p_content: content,
      });
      if (result === null) throw new Error("Bericht geblokkeerd: bevat een verboden woord.");
      input.value = "";
      await loadMessages(true);
    } catch (err) {
      setStatus("dc-compose-status", err.message, true);
    } finally {
      btn.disabled = isMuted;
      input.focus();
    }
  });

  /* Uitloggen */
  $("dc-logout-btn").addEventListener("click", async () => {
    stopPolling();
    const s = readSession();
    sessionStorage.removeItem(SESSION_KEY);
    session = null; nickname = "";
    document.body.classList.remove("is-owner");
    showAuth();
    setStatus("dc-auth-status", "Je bent uitgelogd.");
    if (s) { try { await req("/auth/v1/logout", { method: "POST", token: s.access_token }); } catch {} }
  });

  /* Leden sidebar toggle */
  $("dc-members-toggle").addEventListener("click", () => {
    const sidebar = $("dc-members-sidebar");
    sidebar.classList.toggle("hidden");
    const open = !sidebar.classList.contains("hidden");
    $("dc-members-toggle").classList.toggle("active", open);
    $("dc-members-toggle").setAttribute("aria-pressed", String(open));
  });

  /* ═══════════════════════════════════════
     START
  ═══════════════════════════════════════ */
  consumeOAuth();
  init();
})();
