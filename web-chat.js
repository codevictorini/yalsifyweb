"use strict";

(() => {
  const API_URL = "https://ckyesuxrwsavqmqverdb.supabase.co";
  const PUBLISHABLE_KEY = "sb_publishable_SoLVNu7qu-GFqpb1GdePTg_P5xUR0-Z";
  const SESSION_KEY = "yalsify_web_chat_session";
  const ROOM = "algemeen";
  const DEFAULT_RULES = "Behandel anderen met respect. Deel geen persoonlijke gegevens en plaats geen ongepaste inhoud.";
  const stateIds = ["web-chat-auth", "web-chat-name", "web-chat-rules-gate", "web-chat-room"];
  let nickname = "";
  let chatRules = "";
  let isMuted = false;
  let rulesAccepted = false;
  let rulesShownAt = 0;
  let rulesTimer = null;
  let pollingTimer = null;
  let loadingMessages = false;
  let oauthError = "";

  function element(id) {
    return document.getElementById(id);
  }

  function setStatus(id, message, isError = false) {
    const target = element(id);
    if (!target) return;
    target.textContent = message;
    target.classList.toggle("error", isError);
  }

  function showState(stateId) {
    stateIds.forEach((id) => { element(id).hidden = id !== stateId; });
  }

  async function request(path, { method = "GET", token, body } = {}) {
    const headers = { apikey: PUBLISHABLE_KEY, "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("De chatserver gaf een ongeldig antwoord.");
      }
    }
    if (!response.ok) {
      const error = new Error(data?.msg || data?.message || data?.error_description || data?.error || `Chatserverfout (${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function saveSession(session) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function readSession() {
    try {
      const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      return session?.access_token && session?.refresh_token ? session : null;
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
  }

  async function currentSession() {
    const session = readSession();
    if (!session) return null;
    if (Number(session.expires_at) > Math.floor(Date.now() / 1000) + 60) return session;
    try {
      const refreshed = await request("/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        body: { refresh_token: session.refresh_token },
      });
      if (!refreshed?.access_token || !refreshed?.refresh_token) throw new Error("De chatsessie kon niet worden vernieuwd.");
      const updated = {
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        expires_at: Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 3600),
      };
      saveSession(updated);
      return updated;
    } catch (error) {
      if (error.status !== 400 && error.status !== 401) throw error;
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
  }

  async function rpc(name, session, args = {}) {
    return request(`/rest/v1/rpc/${name}`, { method: "POST", token: session.access_token, body: args });
  }

  function consumeOAuthCallback() {
    const params = new URLSearchParams(location.hash.slice(1));
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const error = params.get("error_description") || params.get("error");
    if (!accessToken && !error) return;
    if (error) oauthError = error;
    if (accessToken && refreshToken) {
      saveSession({
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_at: Math.floor(Date.now() / 1000) + Number(params.get("expires_in") || 3600),
      });
    } else if (!error) {
      oauthError = "De aanmelding gaf geen geldige chatsessie terug.";
    }
    history.replaceState(null, "", `${location.pathname}#chat`);
  }

  function beginOAuth(provider) {
    if (location.protocol !== "https:") {
      setStatus("web-chat-auth-status", "Aanmelden werkt zodra de site via HTTPS is gepubliceerd.", true);
      return;
    }
    const redirectUrl = `${location.origin}${location.pathname}`;
    const authorizeUrl = new URL(`${API_URL}/auth/v1/authorize`);
    authorizeUrl.searchParams.set("provider", provider);
    authorizeUrl.searchParams.set("redirect_to", redirectUrl);
    authorizeUrl.searchParams.set("flow_type", "implicit");
    location.assign(authorizeUrl.toString());
  }

  function stopPolling() {
    if (pollingTimer) window.clearInterval(pollingTimer);
    if (rulesTimer) window.clearInterval(rulesTimer);
    pollingTimer = null;
    rulesTimer = null;
  }

  function showRules() {
    showState("web-chat-rules-gate");
    element("web-chat-rules").textContent = chatRules.trim() || DEFAULT_RULES;
    const button = element("web-chat-rules-accept");
    button.disabled = true;
    rulesShownAt = Date.now();
    const countdown = () => {
      const remaining = Math.max(0, Math.ceil((rulesShownAt + 5000 - Date.now()) / 1000));
      if (remaining > 0) {
        setStatus("web-chat-rules-status", `Je kunt de regels over ${remaining} seconden accepteren.`);
        return;
      }
      button.disabled = false;
      setStatus("web-chat-rules-status", "Je kunt nu accepteren en deelnemen.");
      window.clearInterval(rulesTimer);
      rulesTimer = null;
    };
    countdown();
    rulesTimer = window.setInterval(countdown, 200);
  }

  function avatarUrl(path) {
    if (typeof path !== "string" || !path) return "";
    return `${API_URL}/storage/v1/object/public/yalsify-chat-avatars/${path.split("/").map(encodeURIComponent).join("/")}`;
  }

  function renderMessages(messages) {
    const list = element("web-chat-messages");
    const wasNearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 90;
    list.replaceChildren();
    const ordered = Array.isArray(messages) ? [...messages].reverse() : [];
    if (!ordered.length) {
      const empty = document.createElement("li");
      empty.className = "web-chat-status";
      empty.textContent = "Nog geen berichten. Begin het gesprek.";
      list.appendChild(empty);
    }
    ordered.forEach((message) => {
      const row = document.createElement("li");
      row.className = "web-chat-message";
      const avatar = document.createElement("span");
      avatar.className = "web-chat-avatar";
      const authorName = typeof message.nickname === "string" && message.nickname ? message.nickname : "Gebruiker";
      const url = avatarUrl(message.avatar_path);
      if (url) {
        const image = document.createElement("img");
        image.src = url;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => { avatar.textContent = authorName.slice(0, 1).toLocaleUpperCase(); });
        avatar.appendChild(image);
      } else {
        avatar.textContent = authorName.slice(0, 1).toLocaleUpperCase();
      }
      const body = document.createElement("div");
      const head = document.createElement("div");
      head.className = "web-chat-message-head";
      const author = document.createElement("strong");
      author.textContent = authorName;
      head.appendChild(author);
      if (message.is_admin || message.is_moderator || message.is_owner) {
        const badge = document.createElement("span");
        badge.textContent = message.is_owner ? "Owner" : message.is_admin ? "Admin" : "Moderator";
        badge.className = "web-chat-status";
        head.appendChild(badge);
      }
      const timestamp = new Date(message.created_at);
      if (!Number.isNaN(timestamp.getTime())) {
        const time = document.createElement("time");
        time.dateTime = timestamp.toISOString();
        time.textContent = new Intl.DateTimeFormat("nl-BE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(timestamp);
        head.appendChild(time);
      }
      const content = document.createElement("p");
      content.className = "web-chat-message-copy";
      content.textContent = typeof message.content === "string" ? message.content : "";
      body.append(head, content);
      row.append(avatar, body);
      list.appendChild(row);
    });
    if (wasNearBottom) list.scrollTop = list.scrollHeight;
  }

  async function loadMessages(session, quiet = false) {
    if (loadingMessages) return;
    loadingMessages = true;
    if (!quiet) setStatus("web-chat-room-status", "Berichten laden…");
    try {
      const messages = await rpc("chat_list_messages", session, { p_room: ROOM });
      renderMessages(messages);
      setStatus("web-chat-room-status", isMuted ? "Je account is tijdelijk gedempt." : `${messages.length} recente berichten`);
    } catch (error) {
      setStatus("web-chat-room-status", error.message, true);
      if (error.status === 401) {
        sessionStorage.removeItem(SESSION_KEY);
        showState("web-chat-auth");
      }
    } finally {
      loadingMessages = false;
    }
  }

  async function enterRoom(session) {
    showState("web-chat-room");
    const input = element("web-chat-message-input");
    const send = element("web-chat-send");
    input.disabled = isMuted;
    send.disabled = isMuted;
    if (isMuted) setStatus("web-chat-room-status", "Je account is tijdelijk gedempt.");
    await loadMessages(session);
    if (!pollingTimer) pollingTimer = window.setInterval(() => {
      if (location.hash !== "#chat") return stopPolling();
      const activeSession = readSession();
      if (activeSession) void loadMessages(activeSession, true);
    }, 12000);
  }

  async function startChat() {
    if (location.hash !== "#chat") return;
    stopPolling();
    rulesAccepted = false;
    showState("web-chat-auth");
    const session = await currentSession();
    if (!session) {
      document.querySelectorAll("[data-web-auth]").forEach((button) => {
        button.disabled = location.protocol !== "https:";
        button.onclick = () => beginOAuth(button.dataset.webAuth);
      });
      setStatus("web-chat-auth-status", oauthError || (location.protocol === "https:" ? "Je bent nog niet aangemeld." : "Aanmelden wordt beschikbaar zodra de site op HTTPS staat."), Boolean(oauthError));
      oauthError = "";
      return;
    }
    try {
      const user = await request("/auth/v1/user", { token: session.access_token });
      if (!user?.id) throw new Error("Je chatsessie kon niet worden gecontroleerd.");
      if (!user.email_confirmed_at && !user.confirmed_at) throw new Error("Bevestig eerst je e-mailadres bij je aanmeldprovider.");
      const isBanned = await rpc("chat_is_banned", session);
      if (isBanned === true) throw new Error("Dit account heeft geen toegang tot de chat.");
      const settings = await rpc("chat_get_name_settings", session);
      nickname = typeof settings?.nickname === "string" ? settings.nickname : "";
      chatRules = typeof settings?.chat_rules === "string" ? settings.chat_rules : "";
      isMuted = settings?.is_muted === true;
      if (!nickname) {
        showState("web-chat-name");
        setStatus("web-chat-name-status", "Kies een naam van maximaal 24 tekens.");
        return;
      }
      showRules();
    } catch (error) {
      if (error.status === 401) sessionStorage.removeItem(SESSION_KEY);
      showState("web-chat-auth");
      setStatus("web-chat-auth-status", error.message, true);
    }
  }

  element("web-chat-name-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = element("web-chat-name-input").value.trim();
    if (!name || name.length > 24) {
      setStatus("web-chat-name-status", "Je naam moet 1 tot 24 tekens lang zijn.", true);
      return;
    }
    const session = await currentSession();
    if (!session) return startChat();
    const button = event.currentTarget.querySelector("button");
    button.disabled = true;
    try {
      const valid = await rpc("chat_validate_nickname", session, { p_nickname: name, p_room: ROOM });
      if (valid !== true) throw new Error("Deze naam bevat een woord dat niet is toegestaan.");
      const saved = await rpc("chat_save_own_name", session, { p_nickname: name });
      nickname = typeof saved === "string" ? saved : name;
      const settings = await rpc("chat_get_name_settings", session);
      chatRules = typeof settings?.chat_rules === "string" ? settings.chat_rules : "";
      isMuted = settings?.is_muted === true;
      showRules();
    } catch (error) {
      setStatus("web-chat-name-status", error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  element("web-chat-rules-accept").addEventListener("click", async (event) => {
    if (event.currentTarget.disabled || Date.now() - rulesShownAt < 5000) return;
    rulesAccepted = true;
    const session = await currentSession();
    if (!session) return startChat();
    await enterRoom(session);
  });

  element("web-chat-compose").addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = element("web-chat-message-input");
    const content = input.value.trim();
    if (!content || content.length > 1000 || isMuted) return;
    const session = await currentSession();
    if (!session) return startChat();
    const button = element("web-chat-send");
    button.disabled = true;
    setStatus("web-chat-room-status", "Bericht verzenden…");
    try {
      const sent = await rpc("chat_send_message", session, { p_room: ROOM, p_nickname: nickname, p_content: content });
      if (sent === null) throw new Error("Bericht geblokkeerd: het bevat een woord dat niet is toegestaan.");
      input.value = "";
      await loadMessages(session, true);
    } catch (error) {
      setStatus("web-chat-room-status", error.message, true);
    } finally {
      button.disabled = isMuted;
      input.focus();
    }
  });

  element("web-chat-refresh").addEventListener("click", async () => {
    const session = await currentSession();
    if (session) await loadMessages(session);
    else await startChat();
  });

  element("web-chat-logout").addEventListener("click", async () => {
    const session = readSession();
    stopPolling();
    sessionStorage.removeItem(SESSION_KEY);
    showState("web-chat-auth");
    setStatus("web-chat-auth-status", "Je bent uitgelogd.");
    if (session) {
      try {
        await request("/auth/v1/logout", { method: "POST", token: session.access_token });
      } catch {
        setStatus("web-chat-auth-status", "Je bent lokaal uitgelogd; de chatsessie kon niet op de server worden gesloten.", true);
      }
    }
  });

  consumeOAuthCallback();
  window.addEventListener("hashchange", () => {
    if (location.hash === "#chat") void startChat();
    else stopPolling();
  });
  window.addEventListener("pagehide", stopPolling);
  if (location.hash === "#chat") void startChat();
})();