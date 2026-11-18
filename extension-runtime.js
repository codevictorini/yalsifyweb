"use strict";

(() => {
  const API_URL = "https://ckyesuxrwsavqmqverdb.supabase.co";
  const SESSION_KEY = "yalsify_chat_google_session";
  const memoryStorage = new Map();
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
  }

  function removeStored(keys) {
    const names = Array.isArray(keys) ? keys : [keys];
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
      writeStored(values);
      queueMicrotask(() => callback?.());
    } catch (error) {
      nativeChrome.runtime.lastError = { message: error.message };
      queueMicrotask(() => {
        callback?.();
        nativeChrome.runtime.lastError = null;
      });
    }
  }

  function buildOAuthUrl(provider) {
    if (!["google", "github", "discord"].includes(provider)) throw new Error("Deze aanmeldmethode wordt niet ondersteund.");
    const url = new URL(`${API_URL}/auth/v1/authorize`);
    url.searchParams.set("provider", provider);
    url.searchParams.set("redirect_to", "https://yals.netlify.app/index.html");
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
      if (message?.target !== "yalsify-chat") {
        callback?.({ error: "Onbekend Yalsify-verzoek." });
        return;
      }
      if (message.action === "oauth-login" || message.action === "google-login") {
        try {
          const provider = message.action === "google-login" ? "google" : message.provider;
          location.assign(buildOAuthUrl(provider));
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
        removeStored(keys);
        queueMicrotask(() => callback?.());
      },
    },
  };
  nativeChrome.notifications = {
    ...(nativeChrome.notifications || {}),
    create(id, options, callback) {
      if (typeof options === "function") callback = options;
      callback?.(id || "yalsify-web-notification");
    },
  };
  window.chrome = nativeChrome;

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
