"use strict";

(() => {
  const API_URL = "https://ckyesuxrwsavqmqverdb.supabase.co";
  const SESSION_KEY = "yalsify_chat_google_session";
  const memoryStorage = new Map();
  const storageListeners = new Set();
  const nativeChrome = window.chrome || {};

  function readStored(key) {
    try {
      const value = localStorage.getItem(`yalsify_web_${key}`);
      if (value !== null) return JSON.parse(value);
    } catch {
      return memoryStorage.get(key);
    }
    return memoryStorage.get(key);
  }

  function writeStored(values) {
    Object.entries(values).forEach(([key, value]) => {
      memoryStorage.set(key, value);
      try {
        localStorage.setItem(`yalsify_web_${key}`, JSON.stringify(value));
      } catch {
        memoryStorage.set(key, value);
      }
    });
    if (SESSION_KEY in values) shareSessionWithParent(values[SESSION_KEY]);
  }

  // In het Smartschool-venster: geef de sessie door aan de extensie.
  function shareSessionWithParent(session) {
    if (window.parent === window) return;
    const valid = session?.access_token && session?.refresh_token;
    // Alleen naar Smartschool sturen, nooit naar een andere pagina die dit venster insluit.
    let parentOrigin = "";
    try {
      parentOrigin = location.ancestorOrigins?.[0] || new URL(document.referrer).origin;
    } catch {
      return;
    }
    let host = "";
    try { host = new URL(parentOrigin).hostname; } catch { return; }
    if (host !== "smartschool.be" && !host.endsWith(".smartschool.be")) return;
    window.parent.postMessage(
      { type: "yalsify-chat-session-update", session: valid ? session : null },
      parentOrigin
    );
  }

  function notifyStorageChanged(changes) {
    if (!Object.keys(changes).length) return;
    storageListeners.forEach((listener) => listener(changes, "local"));
  }

  function removeStored(keys) {
    const names = Array.isArray(keys) ? keys : [keys];
    if (names.includes(SESSION_KEY)) shareSessionWithParent(null);
    names.forEach((key) => {
      memoryStorage.delete(key);
      try {
        localStorage.removeItem(`yalsify_web_${key}`);
      } catch {
        return;
      }
    });
  }

  function getStored(keys, callback) {
    let names = [];
    let defaults = {};
    if (typeof keys === "string") names = [keys];
    else if (Array.isArray(keys)) names = keys;
    else if (keys && typeof keys === "object") {
      defaults = keys;
      names = Object.keys(keys);
    }
    const result = {};
    names.forEach((key) => {
      const value = readStored(key);
      result[key] = value === undefined ? defaults[key] : value;
    });
    queueMicrotask(() => callback?.(result));
  }

  function setStored(values, callback) {
    try {
      const changes = {};
      Object.entries(values).forEach(([key, value]) => {
        const oldValue = readStored(key);
        if (JSON.stringify(oldValue) !== JSON.stringify(value)) {
          changes[key] = { oldValue, newValue: value };
        }
      });
      writeStored(values);
      queueMicrotask(() => {
        notifyStorageChanged(changes);
        callback?.();
      });
    } catch (error) {
      nativeChrome.runtime.lastError = { message: error.message };
      queueMicrotask(() => {
        callback?.();
        nativeChrome.runtime.lastError = null;
      });
    }
  }

  function removeStoredWithNotification(keys) {
    const names = Array.isArray(keys) ? keys : [keys];
    const changes = {};
    names.forEach((key) => {
      const oldValue = readStored(key);
      if (oldValue !== undefined) changes[key] = { oldValue };
    });
    removeStored(names);
    queueMicrotask(() => notifyStorageChanged(changes));
  }

  async function handleAiRequest(message) {
    const provider = typeof message.provider === "string" ? message.provider : "";
    const storedKeys = readStored("yalsify_ai_api_keys") || {};
    const storedProvider = readStored("yalsify_ai_provider");
    const providerFromSettings = storedProvider === "groq" || storedProvider === "gemini"
      ? storedProvider
      : typeof storedKeys.groq === "string" && storedKeys.groq
        ? "groq"
        : "gemini";
    if (message.action === "ai-provider-get") return { provider: providerFromSettings };
    if (!["gemini", "groq"].includes(provider)) throw new Error("Kies een ondersteunde AI-provider.");
    if (message.action === "ai-provider-save") {
      writeStored({ yalsify_ai_provider: provider });
      notifyStorageChanged({ yalsify_ai_provider: { oldValue: storedProvider, newValue: provider } });
      return { provider };
    }
    if (message.action === "ai-key-status") {
      return { configured: typeof storedKeys[provider] === "string" && storedKeys[provider].length > 0 };
    }
    if (message.action === "ai-key-save") {
      const apiKey = typeof message.apiKey === "string" ? message.apiKey.trim() : "";
      const valid = {
        gemini: /^AIza[A-Za-z0-9_-]{20,100}$/,
        groq: /^gsk_[A-Za-z0-9_-]{20,250}$/,
      }[provider].test(apiKey);
      if (!valid) throw new Error(`Voer een geldige ${provider === "gemini" ? "Gemini" : "Groq"}-API-sleutel in.`);
      const keys = { ...storedKeys, [provider]: apiKey };
      writeStored({ yalsify_ai_api_keys: keys, yalsify_ai_provider: provider });
      notifyStorageChanged({
        yalsify_ai_api_keys: { oldValue: storedKeys, newValue: keys },
        yalsify_ai_provider: { oldValue: storedProvider, newValue: provider },
      });
      return { configured: true };
    }
    if (message.action === "ai-key-remove") {
      const keys = { ...storedKeys };
      delete keys[provider];
      writeStored({ yalsify_ai_api_keys: keys });
      notifyStorageChanged({ yalsify_ai_api_keys: { oldValue: storedKeys, newValue: keys } });
      return { configured: false };
    }
    if (message.action !== "ai-chat") throw new Error("Onbekende AI-bewerking.");

    if (!Array.isArray(message.messages) || message.messages.length < 1 || message.messages.length > 10) {
      throw new Error("Een gesprek mag maximaal 10 berichten meesturen.");
    }
    let totalLength = 0;
    let previousRole = "";
    const messages = message.messages.map((item) => {
      const role = item?.role;
      const content = typeof item?.content === "string" ? item.content.trim() : "";
      if (!["user", "assistant"].includes(role) || !content || content.length > 1600) {
        throw new Error("Ongeldig AI-chatbericht.");
      }
      totalLength += content.length;
      previousRole = role;
      return { role, content };
    });
    if (previousRole !== "user" || totalLength > 7000) throw new Error("Dit AI-chatbericht is te lang.");

    const apiKey = storedKeys[provider];
    if (typeof apiKey !== "string" || !apiKey) {
      throw new Error(`Sla eerst je ${provider === "gemini" ? "Gemini" : "Groq"}-API-sleutel op.`);
    }
    const override = typeof message.model === "string" ? message.model.trim() : "";
    const validModel = provider === "groq" ? /^[A-Za-z0-9._/-]{1,150}$/ : /^[A-Za-z0-9._-]{1,120}$/;
    if (override && !validModel.test(override)) throw new Error("Het model-ID bevat ongeldige tekens.");

    const isGemini = provider === "gemini";
    const model = override || (isGemini ? "gemini-2.5-flash" : "openai/gpt-oss-20b");
    const systemPrompt = "Je bent de studiehulp in Yalsify. Antwoord in het Nederlands, duidelijk en vriendelijk. Help leerlingen vooral door uitleg, voorbeelden en stappen te geven. Je hebt geen toegang tot Smartschool, cijfers of privégegevens. Verzin geen feiten; zeg het als je iets niet zeker weet.";
    const response = await fetch(
      isGemini
        ? `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
        : "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: isGemini
          ? { "x-goog-api-key": apiKey, "Content-Type": "application/json" }
          : { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(isGemini
          ? {
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: messages.map((item) => ({
                role: item.role === "assistant" ? "model" : "user",
                parts: [{ text: item.content }],
              })),
              generationConfig: { maxOutputTokens: 1200 },
            }
          : {
              model,
              max_completion_tokens: 500,
              messages: [{ role: "system", content: systemPrompt }, ...messages],
            }),
        signal: AbortSignal.timeout(30000),
      }
    );
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const name = isGemini ? "Gemini" : "Groq";
      if (response.status === 401 || response.status === 403) throw new Error(`${name} heeft deze API-sleutel geweigerd.`);
      if (response.status === 429) throw new Error(`${name} heeft de limiet of het tegoed van deze sleutel bereikt.`);
      throw new Error(data?.error?.message || `Fout bij ${name} (${response.status}).`);
    }
    const reply = isGemini
      ? data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("")
      : data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) throw new Error("De AI gaf geen antwoord terug.");
    return { reply: reply.trim() };
  }

  function buildOAuthUrl(provider) {
    if (!["google", "github", "discord"].includes(provider)) throw new Error("Deze aanmeldmethode wordt niet ondersteund.");
    const url = new URL(`${API_URL}/auth/v1/authorize`);
    url.searchParams.set("provider", provider);
    url.searchParams.set("redirect_to", "https://codevictorini.github.io/yalsifyweb/index.html");
    url.searchParams.set("flow_type", "implicit");
    return url.toString();
  }

  nativeChrome.runtime = {
    ...(nativeChrome.runtime || {}),
    lastError: null,
    onInstalled: { addListener() {} },
    onMessage: { addListener() {} },
    getURL: (path) => new URL(path, location.href).toString(),
    getManifest: () => ({ version: "web" }),
    sendMessage(message, callback) {
      if (message?.type === "yalsify-pomodoro-complete") {
        const focusDone = message.phase === "focus";
        nativeChrome.notifications.create(
          `yalsify-pomodoro-${Date.now()}`,
          {
            title: focusDone ? "Focusblok afgerond" : "Pauze afgerond",
            message: focusDone
              ? "Goed gewerkt. Tijd voor een pauze."
              : "Pauze voorbij. Klaar voor een nieuw focusblok?",
          }
        );
        callback?.({ notified: true });
        return;
      }
      if (typeof message?.action === "string" && message.action.startsWith("ai-")) {
        handleAiRequest(message)
          .then((data) => callback?.({ data }))
          .catch((error) => callback?.({ error: error.message || "AI-verzoek mislukt." }));
        return;
      }
      if (message?.target !== "yalsify-chat") {
        callback?.({ error: "Onbekend Yalsify-verzoek." });
        return;
      }
      if (message.action === "oauth-login" || message.action === "google-login") {
        try {
          const provider = message.action === "google-login" ? "google" : message.provider;
          if (window.parent !== window) {
            // Inside the Smartschool popup: the extension does the sign-in and sends the session back.
            pendingOAuth = callback;
            clearTimeout(pendingOAuthTimer);
            pendingOAuthTimer = setTimeout(() => {
              pendingOAuth?.({ error: "Aanmelden duurde te lang. Probeer het opnieuw." });
              pendingOAuth = null;
            }, 180000);
            window.parent.postMessage({ type: "yalsify-chat-oauth", provider }, "*");
            return;
          }
          const authorizeUrl = buildOAuthUrl(provider);
          location.assign(authorizeUrl);
        } catch (error) {
          callback?.({ error: error.message });
        }
        return;
      }
      if (typeof window.chatHandleRequest !== "function") {
        callback?.({ error: "De Yalsify-chatserver is nog niet gestart." });
        return;
      }
      window.chatHandleRequest(message)
        .then((data) => callback?.({ data }))
        .catch((error) => callback?.({ error: error.message || "Chatverzoek mislukt." }));
    },
  };
  nativeChrome.storage = {
    ...(nativeChrome.storage || {}),
    local: {
      get: getStored,
      set: setStored,
      remove(keys, callback) {
        removeStoredWithNotification(keys);
        queueMicrotask(() => callback?.());
      },
    },
  };
  nativeChrome.storage.onChanged = {
    addListener(listener) {
      storageListeners.add(listener);
    },
    removeListener(listener) {
      storageListeners.delete(listener);
    },
  };
  nativeChrome.notifications = {
    ...(nativeChrome.notifications || {}),
    create(id, options, callback) {
      if (typeof options === "function") callback = options;
      else if (typeof options?.title === "string" && typeof options?.message === "string") {
        window.dispatchEvent(new CustomEvent("yalsify-web-notification", {
          detail: { title: options.title, message: options.message },
        }));
      }
      callback?.(id || "yalsify-web-notification");
    },
  };
  window.chrome = nativeChrome;

  // Framed inside Smartschool: receive the session from the extension.
  let pendingOAuth = null;
  let pendingOAuthTimer = null;
  if (window.parent !== window) {
    window.addEventListener("message", (event) => {
      if (event.source !== window.parent) return;
      const data = event.data;
      if (data?.type === "yalsify-chat-session" && data.session?.access_token && data.session?.refresh_token) {
        const session = {
          access_token: String(data.session.access_token),
          refresh_token: String(data.session.refresh_token),
          expires_at: Number(data.session.expires_at) || Math.floor(Date.now() / 1000) + 3600,
        };
        writeStored({ [SESSION_KEY]: session });
        clearTimeout(pendingOAuthTimer);
        location.reload();
      } else if (data?.type === "yalsify-chat-oauth-error") {
        clearTimeout(pendingOAuthTimer);
        pendingOAuth?.({ error: String(data.message || "Aanmelden is niet gelukt.") });
        pendingOAuth = null;
      }
    });
    if (!readStored(SESSION_KEY)) window.parent.postMessage({ type: "yalsify-chat-need-session" }, "*");
    else shareSessionWithParent(readStored(SESSION_KEY));
  }

  const callbackParams = new URLSearchParams(location.hash.slice(1));
  const accessToken = callbackParams.get("access_token");
  const refreshToken = callbackParams.get("refresh_token");
  if (accessToken && refreshToken) {
    const session = {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: Math.floor(Date.now() / 1000) + Number(callbackParams.get("expires_in") || 3600),
    };
    writeStored({ [SESSION_KEY]: session });
    history.replaceState(null, "", `${location.pathname}#chat`);
  } else if (callbackParams.has("error") || callbackParams.has("error_description")) {
    const message = callbackParams.get("error_description") || callbackParams.get("error");
    history.replaceState(null, "", `${location.pathname}#chat`);
    window.addEventListener("DOMContentLoaded", () => {
      const status = document.getElementById("gg-chat-auth-status");
      if (status) {
        status.textContent = message;
        status.classList.add("error");
      }
    }, { once: true });
  }
})();
