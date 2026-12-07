const CHAT_API_URL = "https://ckyesuxrwsavqmqverdb.supabase.co";
const CHAT_PUBLISHABLE_KEY = "sb_publishable_SoLVNu7qu-GFqpb1GdePTg_P5xUR0-Z";
const CHAT_SESSION_KEY = "yalsify_chat_google_session";
const LEGACY_CHAT_SESSION_KEY = "yalsify_chat_email_session";
const CHAT_ROOM = "algemeen";
const YALSIFY_MINIGAMES = ["snake", "flappy-bird", "tetris", "2048", "memory"];
const YALSIFY_WHATS_NEW_KEY = "yalsify_whats_new_pending";
let yalsifyWhatsNewOpening = false;

chrome.runtime.onInstalled.addListener((details) => {
  if (
    details.reason === "update" &&
    details.previousVersion !== chrome.runtime.getManifest().version
  ) {
    chrome.storage.local.set({
      [YALSIFY_WHATS_NEW_KEY]: {
        version: chrome.runtime.getManifest().version,
        previousVersion: details.previousVersion || "",
      },
    });
  }

  chrome.storage.local.remove(["yalsify_chat_session", LEGACY_CHAT_SESSION_KEY]);
  if (!chrome.declarativeContent?.onPageChanged) return;
  chrome.declarativeContent.onPageChanged.removeRules(undefined, () => {
    chrome.declarativeContent.onPageChanged.addRules([
      {
        conditions: [
          new chrome.declarativeContent.PageStateMatcher({
            pageUrl: { hostContains: ".smartschool.be" },
          }),
        ],
        actions: [new chrome.declarativeContent.ShowPageAction()],
      },
    ]);
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "yalsify-pomodoro-complete") {
    const focusDone = message.phase === "focus";
    chrome.notifications.create(
      `yalsify-pomodoro-${Date.now()}`,
      {
        type: "basic",
        iconUrl: chrome.runtime.getURL("icon_48.png"),
        title: focusDone ? "Focusblok afgerond" : "Pauze afgerond",
        message: focusDone
          ? "Goed gewerkt. Tijd voor een pauze."
          : "Pauze voorbij. Klaar voor een nieuw focusblok?",
      },
      () => void chrome.runtime.lastError
    );
    sendResponse({ notified: true });
    return false;
  }

  if (message?.type !== "yalsify-open-whats-new-if-pending") return false;
  if (yalsifyWhatsNewOpening) {
    sendResponse({ opened: false });
    return false;
  }

  yalsifyWhatsNewOpening = true;
  chrome.storage.local.get(YALSIFY_WHATS_NEW_KEY, (result) => {
    const update = result[YALSIFY_WHATS_NEW_KEY];
    if (!update?.version) {
      yalsifyWhatsNewOpening = false;
      sendResponse({ opened: false });
      return;
    }

    chrome.storage.local.remove(YALSIFY_WHATS_NEW_KEY, () => {
      yalsifyWhatsNewOpening = false;
      sendResponse({ update });
    });
  });
  return true;
});

function chatStorageGet(key) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(key, (result) => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve(result);
    });
  });
}

function chatStorageSet(values) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(values, () => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve();
    });
  });
}

function chatStorageRemove(key) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove(key, () => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve();
    });
  });
}

async function chatValidateNickname(value) {
  const nickname = typeof value === "string" ? value.trim() : "";
  if (!nickname || nickname.length > 24) {
    throw new Error("Je naam moet 1 tot 24 tekens lang zijn.");
  }
}

async function chatFetch(path, { method = "GET", session, body, prefer } = {}) {
  const headers = {
    apikey: CHAT_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
  };
  if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  if (prefer) headers.Prefer = prefer;

  const response = await fetch(`${CHAT_API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const responseBody = await response.text();
  let data = null;
  if (responseBody) {
    try {
      data = JSON.parse(responseBody);
    } catch {
      throw new Error("De chatserver gaf een ongeldig antwoord.");
    }
  }
  if (!response.ok) {
    const error = new Error(
      data?.msg ||
        data?.message ||
        data?.error_description ||
        data?.error ||
        `Chatserverfout (${response.status}).`
    );
    error.status = response.status;
    throw error;
  }
  return data;
}

async function chatEmojiStorageRequest(path, { method, session, body, mimeType } = {}) {
  const response = await fetch(`${CHAT_API_URL}${path}`, {
    method,
    headers: {
      apikey: CHAT_PUBLISHABLE_KEY,
      Authorization: `Bearer ${session.access_token}`,
      ...(mimeType ? { "Content-Type": mimeType } : { "Content-Type": "application/json" }),
    },
    body,
  });
  const responseText = await response.text();
  if (!response.ok) {
    let message = "";
    try {
      const error = JSON.parse(responseText);
      message = error.message || error.error || "";
    } catch {
      message = responseText;
    }
    if (
      message.toLowerCase().includes("bucket not found") &&
      path.includes("/yalsify-chat-banners")
    ) {
      throw new Error(
        "De Supabase-bucket yalsify-chat-banners ontbreekt. Voer sectie 2b uit sql/yalsify.sql uit in de SQL Editor van hetzelfde Supabase-project als de extensie."
      );
    }
    throw new Error(message || `Emoji-opslagfout (${response.status}).`);
  }
}

function chatEmojiExtension(mimeType) {
  return (
    {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/gif": "gif",
      "image/webp": "webp",
    }[mimeType] || ""
  );
}

function chatValidateEmojiFile(bytes, mimeType) {
  const startsWith = (...signature) => signature.every((byte, index) => bytes[index] === byte);
  const valid =
    mimeType === "image/png"
      ? startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
      : mimeType === "image/jpeg"
        ? startsWith(0xff, 0xd8, 0xff)
        : mimeType === "image/gif"
          ? startsWith(0x47, 0x49, 0x46, 0x38) &&
            (bytes[4] === 0x37 || bytes[4] === 0x39) &&
            bytes[5] === 0x61
          : mimeType === "image/webp"
            ? startsWith(0x52, 0x49, 0x46, 0x46) &&
              bytes[8] === 0x57 &&
              bytes[9] === 0x45 &&
              bytes[10] === 0x42 &&
              bytes[11] === 0x50
            : false;
  if (!valid) throw new Error("Het bestandstype komt niet overeen met de afbeelding.");
}

function chatPublicStorageUrl(bucket, objectPath) {
  return `${CHAT_API_URL}/storage/v1/object/public/${bucket}/${objectPath.split("/").map(encodeURIComponent).join("/")}`;
}

async function chatGetSession() {
  const stored = await chatStorageGet(CHAT_SESSION_KEY);
  const session = stored[CHAT_SESSION_KEY];
  if (session?.access_token && session.expires_at > Math.floor(Date.now() / 1000) + 60) {
    return session;
  }

  if (session?.refresh_token) {
    try {
      const refreshed = await chatFetch("/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        body: { refresh_token: session.refresh_token },
      });
      if (!refreshed?.access_token || !refreshed?.refresh_token) {
        throw new Error("De chatsessie kon niet worden vernieuwd.");
      }
      const updated = {
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        expires_at: Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 3600),
      };
      await chatStorageSet({ [CHAT_SESSION_KEY]: updated });
      return updated;
    } catch (error) {
      if (error.status !== 400 && error.status !== 401) throw error;
    }
  }

  await chatStorageRemove(CHAT_SESSION_KEY);
  return null;
}

async function chatRequireSession() {
  const session = await chatGetSession();
  if (!session) throw new Error("Log in om de chat te gebruiken.");
  return session;
}

async function chatOAuthAuth(provider) {
  const providerName =
    provider === "google"
      ? "Google"
      : provider === "github"
        ? "GitHub"
        : provider === "discord"
          ? "Discord"
          : "";
  if (!providerName) throw new Error("Deze aanmeldmethode wordt niet ondersteund.");

  const redirectUrl = chrome.identity.getRedirectURL();
  const authorizeUrl = new URL(`${CHAT_API_URL}/auth/v1/authorize`);
  authorizeUrl.searchParams.set("provider", provider);
  authorizeUrl.searchParams.set("redirect_to", redirectUrl);
  authorizeUrl.searchParams.set("flow_type", "implicit");

  const callbackUrl = await new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      { url: authorizeUrl.toString(), interactive: true },
      (resultUrl) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (!resultUrl) {
          reject(new Error(`${providerName}-aanmelding werd niet voltooid.`));
        } else {
          resolve(resultUrl);
        }
      }
    );
  });
  const callback = new URL(callbackUrl);
  const expectedRedirect = new URL(redirectUrl);
  if (
    callback.origin !== expectedRedirect.origin ||
    callback.pathname !== expectedRedirect.pathname
  ) {
    throw new Error(`${providerName}-aanmelding stuurde terug naar een onverwachte URL.`);
  }

  const params = new URLSearchParams(callback.hash.slice(1));
  const error = params.get("error") || callback.searchParams.get("error");
  if (error) {
    throw new Error(
      params.get("error_description") ||
        callback.searchParams.get("error_description") ||
        error ||
        `${providerName}-aanmelding is mislukt.`
    );
  }
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  if (!accessToken || !refreshToken) {
    throw new Error(
      `Geen sessie ontvangen van ${providerName}. Controleer de Supabase OAuth-instellingen.`
    );
  }

  const session = {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: Math.floor(Date.now() / 1000) + Number(params.get("expires_in") || 3600),
  };
  await chatStorageRemove(LEGACY_CHAT_SESSION_KEY);
  await chatStorageSet({ [CHAT_SESSION_KEY]: session });
  return chatGetStatus(session);
}

async function chatGetStatus(session) {
  if (!session) return { signedIn: false };
  const user = await chatFetch("/auth/v1/user", { session });
  if (!user?.id) {
    await chatStorageRemove(CHAT_SESSION_KEY);
    return { signedIn: false };
  }
  if (!user.email_confirmed_at && !user.confirmed_at) {
    await chatStorageRemove(CHAT_SESSION_KEY);
    throw new Error(
      "Google heeft het e-mailadres van dit account niet bevestigd. Chatten is niet mogelijk."
    );
  }
  const admin = await chatFetch("/rest/v1/rpc/chat_is_admin", {
    method: "POST",
    session,
    body: {},
  });
  const moderator = await chatFetch("/rest/v1/rpc/chat_is_moderator", {
    method: "POST",
    session,
    body: {},
  });
  const owner = await chatFetch("/rest/v1/rpc/chat_is_owner", {
    method: "POST",
    session,
    body: {},
  });
  const banned = await chatFetch("/rest/v1/rpc/chat_is_banned", {
    method: "POST",
    session,
    body: {},
  });
  const roleContext = await chatFetch("/rest/v1/rpc/chat_get_role_context", {
    method: "POST",
    session,
    body: {},
  });
  const nameSettings = await chatFetch("/rest/v1/rpc/chat_get_name_settings", {
    method: "POST",
    session,
    body: {},
  });
  const rooms =
    banned === true
      ? []
      : await chatFetch("/rest/v1/rpc/chat_list_rooms", {
          method: "POST",
          session,
          body: {},
        });
  return {
    signedIn: true,
    user: { id: user.id, email: user.email || "" },
    isAdmin: admin === true,
    isModerator: moderator === true,
    isOwner: owner === true,
    isBanned: banned === true,
    canModerate: roleContext?.can_moderate === true,
    canManageBans: roleContext?.can_manage_bans === true,
    canAccessModChat: roleContext?.can_access_mod_chat === true,
    canAssignRoles: roleContext?.can_assign_roles === true,
    canManageNames: roleContext?.can_manage_names === true,
    canManageBlockedWords: roleContext?.can_manage_blocked_words === true,
    canManageChatRules: roleContext?.can_manage_chat_rules === true,
    canManageRooms: roleContext?.can_manage_rooms === true,
    canManageEmojis: roleContext?.can_manage_emojis === true,
    canManageBanner: roleContext?.can_manage_banner === true,
    nickname: typeof nameSettings?.nickname === "string" ? nameSettings.nickname : "",
    avatarUrl:
      typeof nameSettings?.avatar_path === "string" && nameSettings.avatar_path
        ? `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-avatars/${nameSettings.avatar_path.split("/").map(encodeURIComponent).join("/")}`
        : "",
    canChangeName: nameSettings?.can_change_name !== false,
    canSetStatus: nameSettings?.can_set_status !== false,
    canSetAvatar: nameSettings?.can_set_avatar !== false,
    chatRules: typeof nameSettings?.chat_rules === "string" ? nameSettings.chat_rules : "",
    isMuted: nameSettings?.is_muted === true,
    muteReason: typeof nameSettings?.mute_reason === "string" ? nameSettings.mute_reason : "",
    muteExpiresAt:
      typeof nameSettings?.mute_expires_at === "string" ? nameSettings.mute_expires_at : "",
    banReason: typeof nameSettings?.ban_reason === "string" ? nameSettings.ban_reason : "",
    showVerifiedBadge: nameSettings?.show_verified_badge === true,
    badgeOptions: Array.isArray(roleContext?.badge_options) ? roleContext.badge_options : [],
    badgeRole: typeof roleContext?.badge_role === "string" ? roleContext.badge_role : "",
    rooms: Array.isArray(rooms) ? rooms : [],
  };
}

async function chatSignOut() {
  const session = await chatGetSession();
  await chatStorageRemove(CHAT_SESSION_KEY);
  if (session) {
    await chatFetch("/auth/v1/logout", { method: "POST", session });
  }
  return { signedIn: false };
}

function chatMinigameEntries(entries) {
  return Array.isArray(entries)
    ? entries.map((entry) => ({
        ...entry,
        avatarUrl:
          typeof entry?.avatarPath === "string" && entry.avatarPath
            ? `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-avatars/${entry.avatarPath.split("/").map(encodeURIComponent).join("/")}`
            : "",
      }))
    : entries;
}

async function chatHandleRequest(message) {
  if (message.action === "oauth-login") return chatOAuthAuth(message.provider);
  if (message.action === "google-login") return chatOAuthAuth("google");
  if (message.action === "logout") return chatSignOut();
  if (message.action === "status") return chatGetStatus(await chatGetSession());
  if (message.action === "profile-themes-get") {
    return chatFetch("/rest/v1/rpc/yalsify_profile_themes_get", { method: "POST", body: {} });
  }
  if (message.action === "owner-profile-themes-list") {
    return chatFetch("/rest/v1/rpc/yalsify_profile_themes_owner_list", {
      method: "POST",
      session: await chatRequireSession(),
      body: {},
    });
  }
  if (message.action === "owner-profile-themes-save") {
    const id = typeof message.id === "string" ? message.id : "";
    const name = typeof message.name === "string" ? message.name.trim() : "";
    const navigation = typeof message.navigation === "string" ? message.navigation : "";
    const background = typeof message.background === "string" ? message.background : "";
    const font = typeof message.font === "string" ? message.font : "";
    if (id.length > 80 || !name || name.length > 32 || /[\x00-\x1f\x7f]/.test(name)) {
      throw new Error("De themanaam is ongeldig.");
    }
    if (!/^#[0-9a-f]{6}$/i.test(navigation) || !/^#[0-9a-f]{6}$/i.test(background)) {
      throw new Error("Kies geldige kleuren voor het thema.");
    }
    if (!["system", "arial", "georgia", "verdana", "trebuchet", "times", "monospace"].includes(font)) {
      throw new Error("Kies een geldig lettertype.");
    }
    if (typeof message.isVisible !== "boolean") throw new Error("Kies of het thema zichtbaar is.");
    return chatFetch("/rest/v1/rpc/yalsify_profile_themes_owner_save", {
      method: "POST",
      session: await chatRequireSession(),
      body: {
        p_id: id,
        p_name: name,
        p_navigation: navigation,
        p_background: background,
        p_font: font,
        p_is_visible: message.isVisible,
      },
    });
  }
  if (message.action === "owner-profile-themes-delete") {
    const id = typeof message.id === "string" ? message.id : "";
    if (!/^[a-z0-9-]{1,80}$/.test(id)) throw new Error("Dit thema is ongeldig.");
    return chatFetch("/rest/v1/rpc/yalsify_profile_themes_owner_delete", {
      method: "POST",
      session: await chatRequireSession(),
      body: { p_id: id },
    });
  }
  if (message.action === "own-name") {
    return chatFetch("/rest/v1/rpc/chat_get_name_settings", {
      method: "POST",
      session: await chatRequireSession(),
      body: {},
    });
  }
  if (message.action === "mention-unread") {
    return chatFetch("/rest/v1/rpc/chat_unread_mention_count", {
      method: "POST",
      session: await chatRequireSession(),
      body: {},
    });
  }
  if (message.action === "mention-notification") {
    if (!Number.isInteger(message.count) || message.count < 1) {
      throw new Error("Ongeldig aantal chatvermeldingen.");
    }
    await chatRequireSession();
    return new Promise((resolve, reject) => {
      chrome.notifications.create(
        "yalsify-chat-mentions",
        {
          type: "basic",
          iconUrl: chrome.runtime.getURL("icon_48.png"),
          title: "Je bent genoemd in Yalsify",
          message:
            message.count === 1
              ? "Je hebt een nieuwe chatvermelding."
              : `Je hebt ${message.count} nieuwe chatvermeldingen.`,
        },
        (notificationId) => {
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else resolve(notificationId);
        }
      );
    });
  }
  if (message.action === "mention-options" || message.action === "mention-read") {
    const session = await chatRequireSession();
    const rpc =
      message.action === "mention-options"
        ? "chat_list_mention_options"
        : "chat_mark_mentions_read";
    return chatFetch(`/rest/v1/rpc/${rpc}`, {
      method: "POST",
      session,
      body: {},
    });
  }
  if (message.action === "community-icons") {
    const icons = await chatFetch("/rest/v1/rpc/yalsify_community_icons_get", {
      method: "POST",
      body: {},
    });
    return Array.isArray(icons)
      ? icons.map((icon) => ({
          name: icon.name,
          image_url: `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-emoji/${encodeURIComponent(icon.object_path)}`,
        }))
      : [];
  }
  if (message.action === "minigame-leaderboard-get") {
    const game = message.game;
    if (!YALSIFY_MINIGAMES.includes(game)) throw new Error("Kies een geldige minigame.");
    return chatMinigameEntries(await chatFetch("/rest/v1/rpc/yalsify_minigame_leaderboard_get", {
      method: "POST",
      body: { p_game: game },
    }));
  }
  if (message.action === "minigame-leaderboard-submit") {
    const game = message.game;
    const name = typeof message.name === "string" ? message.name : "";
    const score = Number(message.score);
    if (!YALSIFY_MINIGAMES.includes(game)) throw new Error("Kies een geldige minigame.");
    if (
      !name.trim() ||
      name.length > 20 ||
      /[\x00-\x1f\x7f]/.test(name) ||
      !Number.isSafeInteger(score) ||
      score < 0 ||
      score > 1000000000 ||
      (game === "memory" && score === 0)
    ) {
      throw new Error("De score of spelersnaam is ongeldig.");
    }
    return chatMinigameEntries(await chatFetch("/rest/v1/rpc/yalsify_minigame_leaderboard_submit", {
      method: "POST",
      session: await chatRequireSession(),
      body: { p_game: game, p_player_name: name, p_score: score },
    }));
  }
  if (message.action === "minigame-owner-status") {
    const session = await chatGetSession();
    if (!session) return false;
    return (await chatFetch("/rest/v1/rpc/chat_has_permission", {
        method: "POST",
        session,
        body: { p_permission: "manage_minigames" },
    })) === true;
  }
  if (message.action === "minigame-owner-tools-get") {
    const game = message.game;
    const name = typeof message.name === "string" ? message.name : "";
    if (!YALSIFY_MINIGAMES.includes(game)) throw new Error("Kies een geldige minigame.");
    if (name.length > 20 || /[\x00-\x1f\x7f]/.test(name)) {
      throw new Error("De spelersnaam is ongeldig.");
    }
    return chatFetch("/rest/v1/rpc/yalsify_minigame_owner_tools_get", {
      method: "POST",
      session: await chatRequireSession(),
      body: { p_game: game, p_player_name: name },
    });
  }
  if (message.action === "minigame-owner-score-set") {
    const game = message.game;
    const name = typeof message.name === "string" ? message.name : "";
    const score = Number(message.score);
    if (!YALSIFY_MINIGAMES.includes(game)) throw new Error("Kies een geldige minigame.");
    if (
      !name.trim() ||
      name.length > 20 ||
      /[\x00-\x1f\x7f]/.test(name) ||
      !Number.isSafeInteger(score) ||
      score < 0 ||
      score > 1000000000 ||
      (game === "memory" && score === 0)
    ) {
      throw new Error("De score of spelersnaam is ongeldig.");
    }
    return chatFetch("/rest/v1/rpc/yalsify_minigame_owner_score_set", {
      method: "POST",
      session: await chatRequireSession(),
      body: { p_game: game, p_player_name: name, p_score: score },
    });
  }
  if (
    message.action === "minigame-owner-ban-player" ||
    message.action === "minigame-owner-unban-player"
  ) {
    const name = typeof message.name === "string" ? message.name : "";
    if (!name.trim() || name.length > 20 || /[\x00-\x1f\x7f]/.test(name)) {
      throw new Error("De spelersnaam moet 1 tot 20 geldige tekens bevatten.");
    }
    const rpc =
      message.action === "minigame-owner-ban-player"
        ? "yalsify_minigame_owner_ban_player"
        : "yalsify_minigame_owner_unban_player";
    return chatFetch(`/rest/v1/rpc/${rpc}`, {
      method: "POST",
      session: await chatRequireSession(),
      body: { p_player_name: name },
    });
  }
  const session = await chatRequireSession();
  if (message.action === "role-positions") {
    return chatFetch("/rest/v1/rpc/chat_role_positions", { method: "POST", session, body: {} });
  }

  if (message.action === "profile-get") {
    const userId = typeof message.userId === "string" ? message.userId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      throw new Error("Ongeldig chataccount.");
    }
    const profile = await chatFetch("/rest/v1/rpc/chat_get_public_profile", {
      method: "POST",
      session,
      body: { p_user_id: userId },
    });
    if (profile && typeof profile === "object") {
      profile.banner_path = await chatFetch("/rest/v1/rpc/chat_get_public_banner_path", {
        method: "POST",
        session,
        body: { p_user_id: userId },
      });
    }
    if (profile && typeof profile.avatar_path === "string" && profile.avatar_path) {
      profile.avatar_url = `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-avatars/${profile.avatar_path.split("/").map(encodeURIComponent).join("/")}`;
    }
    if (profile && typeof profile.banner_path === "string" && profile.banner_path) {
      profile.banner_url = `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-banners/${profile.banner_path.split("/").map(encodeURIComponent).join("/")}`;
    }
    return profile;
  }
  if (message.action === "bot-profile-get") {
    const botKey = typeof message.botKey === "string" ? message.botKey : "";
    const profile = await chatFetch("/rest/v1/rpc/chat_get_bot_profile", {
      method: "POST",
      session,
      body: { p_bot_key: botKey },
    });
    if (profile && typeof profile.avatar_path === "string" && profile.avatar_path) {
      profile.avatar_url = chatPublicStorageUrl("yalsify-chat-avatars", profile.avatar_path);
    }
    if (profile && typeof profile.banner_path === "string" && profile.banner_path) {
      profile.banner_url = chatPublicStorageUrl("yalsify-chat-banners", profile.banner_path);
    }
    return profile;
  }
  if (message.action === "profile-save") {
    const fontFamilies = ["system", "arial", "georgia", "verdana", "trebuchet", "monospace"];
    if (
      typeof message.status !== "string" ||
      typeof message.profileColor !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(message.profileColor) ||
      typeof message.profileBackgroundColor !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(message.profileBackgroundColor) ||
      !fontFamilies.includes(message.fontFamily)
    ) {
      throw new Error("Controleer je status, profielkleuren en lettertype.");
    }
    if (message.status.length > 48) {
      throw new Error("Je status mag maximaal 48 tekens zijn.");
    }
    return chatFetch("/rest/v1/rpc/chat_save_own_public_profile", {
      method: "POST",
      session,
      body: {
        p_status: message.status.trim(),
        p_profile_color: message.profileColor,
        p_profile_background_color: message.profileBackgroundColor,
        p_font_family: message.fontFamily,
      },
    });
  }
  const room = typeof message.room === "string" ? message.room : CHAT_ROOM;
  if (
    room !== CHAT_ROOM &&
    room !== "mod" &&
    room !== "counting" &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(room)
  ) {
    throw new Error("Ongeldige chatruimte.");
  }
  if (message.action === "counting-state") {
    return chatFetch("/rest/v1/rpc/chat_counting_state", {
      method: "POST",
      session,
      body: {},
    });
  }
  if (message.action === "counting-submit") {
    if (!Number.isSafeInteger(message.number) || message.number < 1) {
      throw new Error("Vul een geldig positief heel getal in.");
    }
    return chatFetch("/rest/v1/rpc/chat_counting_submit", {
      method: "POST",
      session,
      body: { p_number: message.number },
    });
  }
  if (message.action === "guess-number-state") {
    return chatFetch("/rest/v1/rpc/chat_guess_number_state", {
      method: "POST",
      session,
      body: {},
    });
  }
  if (message.action === "guess-number-submit") {
    if (!Number.isSafeInteger(message.number) || message.number < 1 || message.number > 100) {
      throw new Error("Vul een geldig heel getal van 1 tot 100 in.");
    }
    return chatFetch("/rest/v1/rpc/chat_guess_number_submit", {
      method: "POST",
      session,
      body: { p_number: message.number },
    });
  }
  if (message.action === "guess-number-messages") {
    const rows = await chatFetch("/rest/v1/rpc/chat_guess_number_messages", {
      method: "POST",
      session,
      body: {},
    });
    const listed = Array.isArray(rows)
      ? rows.reverse().map((row) => ({
          ...row,
          avatar_url:
            typeof row.avatar_path === "string" && row.avatar_path
              ? chatPublicStorageUrl("yalsify-chat-avatars", row.avatar_path)
              : "",
        }))
      : [];
    // Geblokkeerde berichten zijn alleen voor moderators zichtbaar; anderen krijgen een fout (genegeerd).
    try {
      const pending = await chatFetch("/rest/v1/rpc/chat_list_pending_blocked_messages", {
        method: "POST",
        session,
        body: { p_room: room },
      });
      if (Array.isArray(pending) && pending.length) {
        pending.forEach((item) => {
          listed.push({
            id: `blocked-${item.id}`,
            blocked_pending: true,
            attempt_id: item.id,
            room: item.room,
            nickname: item.nickname,
            content: item.content,
            matched_word: item.matched_word,
            user_id: item.user_id,
            created_at: item.created_at,
          });
        });
        listed.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      }
    } catch (_error) {
      /* geen moderator */
    }
    return listed;
  }

  if (message.action === "allow-blocked-message") {
    const attemptId = Number(message.attemptId);
    if (!Number.isInteger(attemptId) || attemptId <= 0) {
      throw new Error("Het geblokkeerde bericht kon niet worden bepaald.");
    }
    return chatFetch("/rest/v1/rpc/chat_allow_blocked_message", {
      method: "POST",
      session,
      body: { p_attempt_id: attemptId },
    });
  }
  if (message.action === "word-snake-state") {
    return chatFetch("/rest/v1/rpc/chat_word_snake_state", {
      method: "POST",
      session,
      body: {},
    });
  }
  if (message.action === "word-snake-submit") {
    if (typeof message.word !== "string" || !/^\p{L}{2,24}$/u.test(message.word.trim())) {
      throw new Error("Vul een woord van 2 tot 24 letters in.");
    }
    return chatFetch("/rest/v1/rpc/chat_word_snake_submit", {
      method: "POST",
      session,
      body: { p_word: message.word.trim() },
    });
  }
  if (message.action === "word-snake-messages") {
    const rows = await chatFetch("/rest/v1/rpc/chat_word_snake_messages", {
      method: "POST",
      session,
      body: {},
    });
    return Array.isArray(rows)
      ? rows.reverse().map((row) => ({
          ...row,
          avatar_url:
            typeof row.avatar_path === "string" && row.avatar_path
              ? chatPublicStorageUrl("yalsify-chat-avatars", row.avatar_path)
              : "",
        }))
      : [];
  }
  if (message.action === "typing" || message.action === "typing-list") {
    return chatFetch(
      `/rest/v1/rpc/${message.action === "typing" ? "chat_set_typing" : "chat_get_typing"}`,
      { method: "POST", session, body: { p_room: room } }
    );
  }
  if (message.action === "presence-list") {
    return chatFetch("/rest/v1/rpc/chat_list_room_presence", {
      method: "POST",
      session,
      body: { p_room: room },
    });
  }
  if (message.action === "presence-heartbeat" || message.action === "presence-leave") {
    const connectionId = typeof message.connectionId === "string" ? message.connectionId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(connectionId)) {
      throw new Error("Ongeldige chatverbinding.");
    }
    const rpc =
      message.action === "presence-heartbeat"
        ? "chat_update_room_presence"
        : "chat_leave_room_presence";
    return chatFetch(`/rest/v1/rpc/${rpc}`, {
      method: "POST",
      session,
      body: { p_room: room, p_connection_id: connectionId },
    });
  }

  if (message.action === "validate-nickname") {
    await chatValidateNickname(message.nickname);
    const valid = await chatFetch("/rest/v1/rpc/chat_validate_nickname", {
      method: "POST",
      session,
      body: { p_nickname: message.nickname.trim(), p_room: room },
    });
    if (valid !== true) {
      throw new Error(
        "Deze chatnaam bevat een geblokkeerd woord. Er is een melding naar de moderators gestuurd."
      );
    }

    return { valid: true };
  }

  if (message.action === "save-name") {
    const nickname = typeof message.nickname === "string" ? message.nickname.trim() : "";
    await chatValidateNickname(nickname);
    const validName = await chatFetch("/rest/v1/rpc/chat_validate_nickname", {
      method: "POST",
      session,
      body: { p_nickname: nickname, p_room: room },
    });
    if (validName !== true) {
      throw new Error(
        "Je chatnaam bevat een geblokkeerd woord. Er is een melding naar de moderators gestuurd."
      );
    }
    return chatFetch("/rest/v1/rpc/chat_save_own_name", {
      method: "POST",
      session,
      body: { p_nickname: nickname },
    });
  }

  if (message.action === "set-verified-badge") {
    if (typeof message.enabled !== "boolean")
      throw new Error("Ongeldige verified-badge-instelling.");
    return chatFetch("/rest/v1/rpc/chat_set_verified_badge", {
      method: "POST",
      session,
      body: { p_enabled: message.enabled },
    });
  }

  if (message.action === "upload-banner") {
    const mimeType = typeof message.mimeType === "string" ? message.mimeType : "";
    const extension = chatEmojiExtension(mimeType);
    const dataBase64 = typeof message.dataBase64 === "string" ? message.dataBase64 : "";
    if (!extension) throw new Error("Alleen PNG, JPG, GIF en WebP zijn toegestaan.");
    if (!dataBase64 || dataBase64.length > 5592405 || !/^[A-Za-z0-9+/]+={0,2}$/.test(dataBase64)) {
      throw new Error("De banner mag maximaal 4 MB groot zijn.");
    }
    let decoded;
    try {
      decoded = atob(dataBase64);
    } catch {
      throw new Error("De afbeelding bevat ongeldige data.");
    }
    if (!decoded.length || decoded.length > 4194304)
      throw new Error("De banner mag maximaal 4 MB groot zijn.");
    const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
    chatValidateEmojiFile(bytes, mimeType);
    const user = await chatFetch("/auth/v1/user", { session });
    if (
      typeof user?.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)
    ) {
      throw new Error("Je account kon niet worden gecontroleerd.");
    }
    const objectPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
    await chatEmojiStorageRequest(`/storage/v1/object/yalsify-chat-banners/${objectPath}`, {
      method: "POST",
      session,
      body: new Blob([bytes], { type: mimeType }),
      mimeType,
    });
    let oldPath;
    try {
      oldPath = await chatFetch("/rest/v1/rpc/chat_set_own_banner", {
        method: "POST",
        session,
        body: { p_object_path: objectPath },
      });
    } catch (error) {
      try {
        await chatEmojiStorageRequest("/storage/v1/object/yalsify-chat-banners", {
          method: "DELETE",
          session,
          body: JSON.stringify({ prefixes: [objectPath] }),
        });
      } catch (cleanupError) {
        throw new Error(
          `${error.message} Upload kon niet worden opgeruimd: ${cleanupError.message}`
        );
      }
      throw error;
    }
    let cleanupWarning = "";
    if (typeof oldPath === "string" && oldPath.startsWith(`${user.id}/`)) {
      try {
        await chatEmojiStorageRequest("/storage/v1/object/yalsify-chat-banners", {
          method: "DELETE",
          session,
          body: JSON.stringify({ prefixes: [oldPath] }),
        });
      } catch (cleanupError) {
        cleanupWarning = `Nieuwe banner is opgeslagen, maar de vorige kon niet worden verwijderd: ${cleanupError.message}`;
      }
    }
    return {
      banner_url: `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-banners/${objectPath}`,
      cleanup_warning: cleanupWarning,
    };
  }

  if (message.action === "delete-banner") {
    const user = await chatFetch("/auth/v1/user", { session });
    if (
      typeof user?.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)
    ) {
      throw new Error("Je account kon niet worden gecontroleerd.");
    }
    const oldPath = await chatFetch("/rest/v1/rpc/chat_set_own_banner", {
      method: "POST",
      session,
      body: { p_object_path: null },
    });
    if (typeof oldPath === "string" && oldPath.startsWith(`${user.id}/`)) {
      try {
        await chatEmojiStorageRequest("/storage/v1/object/yalsify-chat-banners", {
          method: "DELETE",
          session,
          body: JSON.stringify({ prefixes: [oldPath] }),
        });
      } catch {
        // Opruimen mislukt, banner is al verwijderd uit het profiel
      }
    }
    return { deleted: true };
  }

  if (message.action === "upload-avatar") {
    const mimeType = typeof message.mimeType === "string" ? message.mimeType : "";
    const extension = chatEmojiExtension(mimeType);
    const dataBase64 = typeof message.dataBase64 === "string" ? message.dataBase64 : "";
    if (!extension) throw new Error("Alleen PNG, JPG, GIF en WebP zijn toegestaan.");
    if (!dataBase64 || dataBase64.length > 2796204 || !/^[A-Za-z0-9+/]+={0,2}$/.test(dataBase64)) {
      throw new Error("De afbeelding mag maximaal 2 MB groot zijn.");
    }
    let decoded;
    try {
      decoded = atob(dataBase64);
    } catch {
      throw new Error("De afbeelding bevat ongeldige data.");
    }
    if (!decoded.length || decoded.length > 2097152)
      throw new Error("De afbeelding mag maximaal 2 MB groot zijn.");
    const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
    chatValidateEmojiFile(bytes, mimeType);
    const user = await chatFetch("/auth/v1/user", { session });
    if (
      typeof user?.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)
    ) {
      throw new Error("Je account kon niet worden gecontroleerd.");
    }
    const objectPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
    await chatEmojiStorageRequest(`/storage/v1/object/yalsify-chat-avatars/${objectPath}`, {
      method: "POST",
      session,
      body: new Blob([bytes], { type: mimeType }),
      mimeType,
    });
    let oldPath;
    try {
      oldPath = await chatFetch("/rest/v1/rpc/chat_set_own_avatar", {
        method: "POST",
        session,
        body: { p_object_path: objectPath },
      });
    } catch (error) {
      try {
        await chatEmojiStorageRequest("/storage/v1/object/yalsify-chat-avatars", {
          method: "DELETE",
          session,
          body: JSON.stringify({ prefixes: [objectPath] }),
        });
      } catch (cleanupError) {
        throw new Error(
          `${error.message} Upload kon niet worden opgeruimd: ${cleanupError.message}`
        );
      }
      throw error;
    }
    let cleanupWarning = "";
    if (typeof oldPath === "string" && oldPath.startsWith(`${user.id}/`)) {
      try {
        await chatEmojiStorageRequest("/storage/v1/object/yalsify-chat-avatars", {
          method: "DELETE",
          session,
          body: JSON.stringify({ prefixes: [oldPath] }),
        });
      } catch (cleanupError) {
        cleanupWarning = `Nieuwe foto is opgeslagen, maar de vorige foto kon niet worden verwijderd: ${cleanupError.message}`;
      }
    }
    return {
      image_url: `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-avatars/${objectPath}`,
      cleanup_warning: cleanupWarning,
    };
  }

  if (message.action === "custom-emojis") {
    const emojis = await chatFetch("/rest/v1/rpc/chat_list_custom_emojis", {
      method: "POST",
      session,
      body: {},
    });
    return Array.isArray(emojis)
      ? emojis.map((emoji) => ({
          emoji_id: emoji.emoji_id,
          name: emoji.name,
          image_url: `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-emoji/${encodeURIComponent(emoji.object_path)}`,
        }))
      : [];
  }
  if (message.action === "owner-bot-profiles") {
    const profiles = await chatFetch("/rest/v1/rpc/chat_list_bot_profiles", {
      method: "POST",
      session,
      body: {},
    });
    return Array.isArray(profiles)
      ? profiles.map((profile) => ({
          ...profile,
          avatar_url: profile.avatar_path
            ? chatPublicStorageUrl("yalsify-chat-avatars", profile.avatar_path)
            : "",
          banner_url: profile.banner_path
            ? chatPublicStorageUrl("yalsify-chat-banners", profile.banner_path)
            : "",
        }))
      : [];
  }

  if (message.action === "owner-save-bot-profile") {
    const botKey = typeof message.botKey === "string" ? message.botKey : "";
    const nickname = typeof message.nickname === "string" ? message.nickname.trim() : "";
    if (!["system", "counting"].includes(botKey)) throw new Error("Ongeldig botprofiel.");
    if (!nickname || nickname.length > 24)
      throw new Error("Een botnaam moet 1 tot 24 tekens lang zijn.");
    if (typeof message.clearAvatar !== "boolean" || typeof message.clearBanner !== "boolean") {
      throw new Error("Ongeldige botprofielinstellingen.");
    }

    const profiles = await chatFetch("/rest/v1/rpc/chat_list_bot_profiles", {
      method: "POST",
      session,
      body: {},
    });
    const current = Array.isArray(profiles)
      ? profiles.find((profile) => profile.bot_key === botKey)
      : null;
    if (!current) throw new Error("Dit botprofiel bestaat niet.");
    const user = await chatFetch("/auth/v1/user", { session });
    if (
      typeof user?.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)
    ) {
      throw new Error("Je account kon niet worden gecontroleerd.");
    }

    const uploaded = [];
    const uploadImage = async (image, bucket, maxBytes, label) => {
      if (image == null) return null;
      if (!image || typeof image.mimeType !== "string" || typeof image.dataBase64 !== "string") {
        throw new Error(`Ongeldige ${label}.`);
      }
      const extension = chatEmojiExtension(image.mimeType);
      if (!extension)
        throw new Error(`Alleen PNG, JPG, GIF en WebP zijn toegestaan voor de ${label}.`);
      if (
        !image.dataBase64 ||
        image.dataBase64.length > Math.ceil((maxBytes * 4) / 3) + 4 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(image.dataBase64)
      ) {
        throw new Error(`De ${label} is te groot of bevat ongeldige data.`);
      }
      let decoded;
      try {
        decoded = atob(image.dataBase64);
      } catch {
        throw new Error(`De ${label} bevat ongeldige data.`);
      }
      if (!decoded.length || decoded.length > maxBytes) throw new Error(`De ${label} is te groot.`);
      const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
      chatValidateEmojiFile(bytes, image.mimeType);
      const objectPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
      await chatEmojiStorageRequest(`/storage/v1/object/${bucket}/${objectPath}`, {
        method: "POST",
        session,
        body: new Blob([bytes], { type: image.mimeType }),
        mimeType: image.mimeType,
      });
      uploaded.push({ bucket, objectPath });
      return objectPath;
    };

    const cleanupUploads = async () => {
      const errors = [];
      for (const file of uploaded) {
        try {
          await chatEmojiStorageRequest(`/storage/v1/object/${file.bucket}`, {
            method: "DELETE",
            session,
            body: JSON.stringify({ prefixes: [file.objectPath] }),
          });
        } catch (error) {
          errors.push(error.message);
        }
      }
      return errors;
    };

    let avatarPath = message.clearAvatar ? null : current.avatar_path;
    let bannerPath = message.clearBanner ? null : current.banner_path;
    try {
      const avatarUpload = await uploadImage(
        message.avatar,
        "yalsify-chat-avatars",
        2097152,
        "profielfoto"
      );
      const bannerUpload = await uploadImage(
        message.banner,
        "yalsify-chat-banners",
        4194304,
        "banner"
      );
      if (avatarUpload) avatarPath = avatarUpload;
      if (bannerUpload) bannerPath = bannerUpload;
    } catch (error) {
      const cleanupErrors = await cleanupUploads();
      if (cleanupErrors.length)
        throw new Error(`${error.message} Upload opruimen mislukt: ${cleanupErrors.join("; ")}`);
      throw error;
    }

    let saved;
    try {
      saved = await chatFetch("/rest/v1/rpc/chat_save_bot_profile", {
        method: "POST",
        session,
        body: {
          p_bot_key: botKey,
          p_nickname: nickname,
          p_avatar_path: avatarPath,
          p_banner_path: bannerPath,
        },
      });
    } catch (error) {
      const cleanupErrors = await cleanupUploads();
      if (cleanupErrors.length)
        throw new Error(`${error.message} Upload opruimen mislukt: ${cleanupErrors.join("; ")}`);
      throw error;
    }

    const cleanupWarnings = [];
    for (const [bucket, oldPath, newPath] of [
      ["yalsify-chat-avatars", saved?.previous_avatar_path, avatarPath],
      ["yalsify-chat-banners", saved?.previous_banner_path, bannerPath],
    ]) {
      if (typeof oldPath !== "string" || oldPath === newPath || !oldPath.startsWith(`${user.id}/`))
        continue;
      try {
        await chatEmojiStorageRequest(`/storage/v1/object/${bucket}`, {
          method: "DELETE",
          session,
          body: JSON.stringify({ prefixes: [oldPath] }),
        });
      } catch (error) {
        cleanupWarnings.push(error.message);
      }
    }
    return {
      nickname,
      avatar_url: avatarPath ? chatPublicStorageUrl("yalsify-chat-avatars", avatarPath) : "",
      banner_url: bannerPath ? chatPublicStorageUrl("yalsify-chat-banners", bannerPath) : "",
      cleanup_warning: cleanupWarnings.length
        ? `Botprofiel opgeslagen, maar oude afbeeldingen konden niet worden verwijderd: ${cleanupWarnings.join("; ")}`
        : "",
    };
  }

  if (message.action === "owner-upload-emoji") {
    const name = typeof message.name === "string" ? message.name.trim().toLowerCase() : "";
    const mimeType = typeof message.mimeType === "string" ? message.mimeType : "";
    const extension = chatEmojiExtension(mimeType);
    const dataBase64 = typeof message.dataBase64 === "string" ? message.dataBase64 : "";
    if (!/^[a-z0-9_]{2,24}$/.test(name)) {
      throw new Error("De emojinaam moet 2 tot 24 letters, cijfers of underscores bevatten.");
    }
    if (!extension) throw new Error("Alleen PNG, JPG, GIF en WebP zijn toegestaan.");
    if (!dataBase64 || dataBase64.length > 2796204 || !/^[A-Za-z0-9+/]+={0,2}$/.test(dataBase64)) {
      throw new Error("De afbeelding mag maximaal 2 MB groot zijn.");
    }
    let decoded;
    try {
      decoded = atob(dataBase64);
    } catch {
      throw new Error("De afbeelding bevat ongeldige data.");
    }
    if (!decoded.length || decoded.length > 2097152) {
      throw new Error("De afbeelding mag maximaal 2 MB groot zijn.");
    }
    const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
    chatValidateEmojiFile(bytes, mimeType);
    const objectPath = `${crypto.randomUUID()}.${extension}`;
    const blob = new Blob([bytes], { type: mimeType });
    await chatEmojiStorageRequest(`/storage/v1/object/yalsify-chat-emoji/${objectPath}`, {
      method: "POST",
      session,
      body: blob,
      mimeType,
    });
    try {
      const emojiId = await chatFetch("/rest/v1/rpc/chat_add_custom_emoji", {
        method: "POST",
        session,
        body: { p_name: name, p_object_path: objectPath, p_mime_type: mimeType },
      });
      return {
        emoji_id: emojiId,
        name,
        image_url: `${CHAT_API_URL}/storage/v1/object/public/yalsify-chat-emoji/${objectPath}`,
      };
    } catch (error) {
      try {
        await chatEmojiStorageRequest("/storage/v1/object/yalsify-chat-emoji", {
          method: "DELETE",
          session,
          body: JSON.stringify({ prefixes: [objectPath] }),
        });
      } catch (cleanupError) {
        throw new Error(
          `${error.message} Upload kon niet worden opgeruimd: ${cleanupError.message}`
        );
      }
      throw error;
    }
  }

  if (message.action === "badge-visibility") {
    return chatFetch("/rest/v1/rpc/chat_get_badge_visibility", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "set-badge-visibility") {
    if (typeof message.hidden !== "boolean") throw new Error("Ongeldige badge-instelling.");
    return chatFetch("/rest/v1/rpc/chat_set_badge_visibility", {
      method: "POST",
      session,
      body: { p_hidden: message.hidden },
    });
  }

  if (message.action === "owner-users") {
    return chatFetch("/rest/v1/rpc/chat_list_users", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "manage-user-name") {
    const userId = typeof message.userId === "string" ? message.userId : "";
    const nickname = typeof message.nickname === "string" ? message.nickname.trim() : null;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      throw new Error("Ongeldig gebruikersaccount.");
    }
    if (message.nickname !== null && typeof message.nickname !== "string") {
      throw new Error("Ongeldige chatnaam.");
    }
    if (nickname !== null && (!nickname || nickname.length > 24)) {
      throw new Error("Een chatnaam moet 1 tot 24 tekens lang zijn.");
    }
    if (typeof message.canChangeName !== "boolean") {
      throw new Error("Kies of de gebruiker de naam zelf mag wijzigen.");
    }
    return chatFetch("/rest/v1/rpc/chat_manage_user_name", {
      method: "POST",
      session,
      body: {
        p_user_id: userId,
        p_nickname: nickname,
        p_can_change_name: message.canChangeName,
      },
    });
  }

  if (message.action === "owner-set-profile-permissions") {
    const userId = typeof message.userId === "string" ? message.userId : "";
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) ||
      typeof message.canSetStatus !== "boolean" ||
      typeof message.canSetAvatar !== "boolean"
    ) {
      throw new Error("Kies geldige profielrechten voor een chataccount.");
    }
    return chatFetch("/rest/v1/rpc/chat_manage_user_profile_permissions", {
      method: "POST",
      session,
      body: {
        p_user_id: userId,
        p_can_set_status: message.canSetStatus,
        p_can_set_avatar: message.canSetAvatar,
      },
    });
  }

  if (message.action === "owner-list-whitelisted-words") {
    return chatFetch("/rest/v1/rpc/chat_list_whitelisted_words", { method: "POST", session, body: {} });
  }

  if (message.action === "owner-add-whitelisted-word" || message.action === "owner-remove-whitelisted-word") {
    const word = typeof message.word === "string" ? message.word.trim().toLowerCase() : "";
    if (!/^[a-z0-9]{1,80}$/.test(word)) {
      throw new Error("Gebruik alleen letters en cijfers (1 tot 80 tekens).");
    }
    return chatFetch(
      `/rest/v1/rpc/${message.action === "owner-add-whitelisted-word" ? "chat_add_whitelisted_word" : "chat_remove_whitelisted_word"}`,
      { method: "POST", session, body: { p_word: word } }
    );
  }

  if (message.action === "owner-day-overview") {
    const day = typeof message.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(message.day) ? message.day : null;
    return chatFetch("/rest/v1/rpc/chat_day_overview", { method: "POST", session, body: { p_day: day } });
  }

  if (message.action === "owner-list-blocked-words") {
    return chatFetch("/rest/v1/rpc/chat_list_blocked_words", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "owner-add-blocked-word") {
    const word = typeof message.word === "string" ? message.word.trim().toLowerCase() : "";
    if (!/^[a-z0-9]{1,80}$/.test(word)) {
      throw new Error("Gebruik alleen letters en cijfers (1 tot 80 tekens).");
    }
    return chatFetch("/rest/v1/rpc/chat_add_blocked_word", {
      method: "POST",
      session,
      body: { p_word: word },
    });
  }

  if (message.action === "owner-remove-blocked-word") {
    const word = typeof message.word === "string" ? message.word.trim().toLowerCase() : "";
    if (!/^[a-z0-9]{1,80}$/.test(word)) {
      throw new Error("Ongeldig filterwoord.");
    }
    return chatFetch("/rest/v1/rpc/chat_remove_blocked_word", {
      method: "POST",
      session,
      body: { p_word: word },
    });
  }

  if (message.action === "approve-blocked-name") {
    const attemptId = Number(message.attemptId);
    if (!Number.isSafeInteger(attemptId) || attemptId < 1) {
      throw new Error("Ongeldige naam-melding.");
    }
    return chatFetch("/rest/v1/rpc/chat_approve_blocked_name", {
      method: "POST",
      session,
      body: { p_attempt_id: attemptId },
    });
  }

  if (message.action === "owner-set-role") {
    const userId = typeof message.userId === "string" ? message.userId : "";
    const role = typeof message.role === "string" ? message.role : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
      throw new Error("Ongeldig gebruikersaccount.");
    }
    if (!["member", "moderator", "admin"].includes(role)) {
      throw new Error("Ongeldige rol.");
    }
    return chatFetch("/rest/v1/rpc/chat_set_user_role", {
      method: "POST",
      session,
      body: { p_user_id: userId, p_role: role },
    });
  }

  if (message.action === "set-badge-role") {
    const role = typeof message.role === "string" ? message.role : "";
    if (
      !["owner", "admin", "moderator"].includes(role) &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(role)
    ) {
      throw new Error("Ongeldige rolbadge.");
    }
    return chatFetch("/rest/v1/rpc/chat_set_badge_role", {
      method: "POST",
      session,
      body: { p_role: role },
    });
  }

  if (message.action === "owner-set-role-order") {
    const ids = Array.isArray(message.roleIds) ? message.roleIds : [];
    if (!ids.length || ids.some((id) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id)))) {
      throw new Error("Ongeldige rolvolgorde.");
    }
    return chatFetch("/rest/v1/rpc/chat_set_role_order", { method: "POST", session, body: { p_role_ids: ids } });
  }

  if (message.action === "owner-custom-roles") {
    return chatFetch("/rest/v1/rpc/chat_list_custom_roles", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "owner-staff-badges") {
    return chatFetch("/rest/v1/rpc/chat_staff_badge_get", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "owner-save-staff-badge") {
    const badgeLabel = typeof message.badgeLabel === "string" ? message.badgeLabel.trim() : "";
    if (
      !["admin", "moderator"].includes(message.role) ||
      !badgeLabel ||
      badgeLabel.length > 16 ||
      typeof message.badgeColor !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(message.badgeColor) ||
      typeof message.badgeColor2 !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(message.badgeColor2) ||
      !["solid", "gradient", "rainbow"].includes(message.badgeEffect)
    ) {
      throw new Error("Ongeldige badge-instellingen.");
    }
    return chatFetch("/rest/v1/rpc/chat_staff_badge_save", {
      method: "POST",
      session,
      body: {
        p_role: message.role,
        p_badge_label: badgeLabel,
        p_badge_color: message.badgeColor,
        p_badge_color_2: message.badgeColor2,
        p_badge_effect: message.badgeEffect,
      },
    });
  }

  if (message.action === "owner-role-badge") {
    return chatFetch("/rest/v1/rpc/chat_owner_role_badge_get", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "owner-save-role-badge") {
    const badgeLabel = typeof message.badgeLabel === "string" ? message.badgeLabel.trim() : "";
    const badgeEmoji = typeof message.badgeEmoji === "string" ? message.badgeEmoji : "";
    if (
      !badgeLabel ||
      badgeLabel.length > 16 ||
      (badgeEmoji && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(badgeEmoji)) ||
      typeof message.badgeColor !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(message.badgeColor) ||
      typeof message.badgeColor2 !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(message.badgeColor2) ||
      !["solid", "gradient", "rainbow"].includes(message.badgeEffect)
    ) {
      throw new Error("Ongeldige Owner-badge-instellingen.");
    }
    return chatFetch("/rest/v1/rpc/chat_owner_role_badge_save", {
      method: "POST",
      session,
      body: {
        p_badge_label: badgeLabel,
        p_badge_color: message.badgeColor,
        p_badge_color_2: message.badgeColor2,
        p_badge_effect: message.badgeEffect,
        p_badge_emoji: badgeEmoji || null,
      },
    });
  }

  if (message.action === "owner-role-users") {
    return chatFetch("/rest/v1/rpc/chat_list_role_users", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "owner-rooms") {
    return chatFetch("/rest/v1/rpc/chat_list_owner_rooms", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "owner-create-room") {
    const roleId = typeof message.roleId === "string" ? message.roleId : "";
    const name = typeof message.name === "string" ? message.name.trim() : "";
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roleId) ||
      !name ||
      name.length > 40
    ) {
      throw new Error("Vul een geldige ruimtenaam en rol in.");
    }
    return chatFetch("/rest/v1/rpc/chat_create_role_room", {
      method: "POST",
      session,
      body: { p_name: name, p_role_id: roleId },
    });
  }

  if (message.action === "owner-delete-room") {
    const roomId = typeof message.roomId === "string" ? message.roomId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roomId)) {
      throw new Error("Ongeldige chatruimte.");
    }
    return chatFetch("/rest/v1/rpc/chat_delete_role_room", {
      method: "POST",
      session,
      body: { p_room_id: roomId },
    });
  }

  if (message.action === "owner-set-user-custom-roles") {
    const userId = typeof message.userId === "string" ? message.userId : "";
    const roleIds = message.roleIds;
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) ||
      !Array.isArray(roleIds) ||
      roleIds.some(
        (roleId) =>
          typeof roleId !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roleId)
      )
    ) {
      throw new Error("Ongeldige roltoewijzing.");
    }
    return chatFetch("/rest/v1/rpc/chat_set_user_custom_roles", {
      method: "POST",
      session,
      body: { p_user_id: userId, p_role_ids: roleIds },
    });
  }

  if (message.action === "owner-save-custom-role") {
    const roleId =
      message.roleId === null ? null : typeof message.roleId === "string" ? message.roleId : "";
    if (roleId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roleId)) {
      throw new Error("Ongeldige rol.");
    }
    const name = typeof message.name === "string" ? message.name.trim() : "";
    const badgeLabel = typeof message.badgeLabel === "string" ? message.badgeLabel.trim() : "";
    if (
      !name ||
      name.length > 32 ||
      !badgeLabel ||
      badgeLabel.length > 16 ||
      typeof message.badgeColor !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(message.badgeColor) ||
      !message.permissions ||
      typeof message.permissions !== "object" ||
      Array.isArray(message.permissions)
    ) {
      throw new Error("Vul de rolinstellingen volledig in.");
    }
    const allowedPermissions = [
      "moderate_chat",
      "manage_bans",
      "access_mod_chat",
      "assign_roles",
      "manage_names",
      "manage_blocked_words",
      "manage_chat_rules",
      "manage_rooms",
      "manage_emojis",
      "manage_banner",
      "manage_minigames",
      "badge_emoji",
      "badge_effect",
      "badge_color_2",
    ];
    if (
      typeof message.permissions.badge_emoji !== "string" ||
      (message.permissions.badge_emoji.length > 8 &&
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(message.permissions.badge_emoji)) ||
      !["solid", "gradient", "rainbow"].includes(message.permissions.badge_effect) ||
      typeof message.permissions.badge_color_2 !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(message.permissions.badge_color_2)
    ) {
      throw new Error("Ongeldige badge-instellingen.");
    }
    const permissions = {};
    for (const key of allowedPermissions) {
      if (["badge_emoji", "badge_effect", "badge_color_2"].includes(key)) {
        permissions[key] = message.permissions[key];
      } else {
        if (typeof message.permissions[key] !== "boolean")
          throw new Error("Ongeldige rolmachtiging.");
        permissions[key] = message.permissions[key];
      }
    }
    return chatFetch("/rest/v1/rpc/chat_save_custom_role", {
      method: "POST",
      session,
      body: {
        p_role_id: roleId,
        p_name: name,
        p_badge_label: badgeLabel,
        p_badge_color: message.badgeColor,
        p_permissions: permissions,
      },
    });
  }

  if (message.action === "owner-set-custom-role-users") {
    const roleId = typeof message.roleId === "string" ? message.roleId : "";
    const userIds = message.userIds;
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roleId) ||
      !Array.isArray(userIds) ||
      userIds.some(
        (id) =>
          typeof id !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
      )
    ) {
      throw new Error("Ongeldige roltoewijzing.");
    }
    return chatFetch("/rest/v1/rpc/chat_set_custom_role_users", {
      method: "POST",
      session,
      body: { p_role_id: roleId, p_user_ids: userIds },
    });
  }

  if (message.action === "owner-delete-custom-role") {
    const roleId = typeof message.roleId === "string" ? message.roleId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roleId)) {
      throw new Error("Ongeldige rol.");
    }
    return chatFetch("/rest/v1/rpc/chat_delete_custom_role", {
      method: "POST",
      session,
      body: { p_role_id: roleId },
    });
  }

  if (message.action === "list") {
    const rows = await chatFetch("/rest/v1/rpc/chat_list_messages", {
      method: "POST",
      session,
      body: { p_room: room },
    });
    return Array.isArray(rows)
      ? rows.reverse().map((row) => ({
          ...row,
          avatar_url:
            typeof row.avatar_path === "string" && row.avatar_path
              ? chatPublicStorageUrl("yalsify-chat-avatars", row.avatar_path)
              : "",
        }))
      : [];
  }

  if (message.action === "report-message") {
    const messageId = typeof message.messageId === "string" ? message.messageId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(messageId)) {
      throw new Error("Het bericht kon niet worden bepaald.");
    }
    return chatFetch("/rest/v1/rpc/chat_report_message", {
      method: "POST",
      session,
      body: { p_message_id: messageId },
    });
  }

  if (message.action === "send") {
    const nickname = typeof message.nickname === "string" ? message.nickname.trim() : "";
    const content = typeof message.content === "string" ? message.content.trim() : "";
    const replyToMessageId = message.replyToMessageId == null ? null : message.replyToMessageId;
    if (
      replyToMessageId !== null &&
      (typeof replyToMessageId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(replyToMessageId))
    ) {
      throw new Error("Het bericht waarop je wilt antwoorden is ongeldig.");
    }
    await chatValidateNickname(nickname);
    if (!content || content.length > 1000)
      throw new Error("Een bericht moet 1 tot 1000 tekens lang zijn.");
    // Parallel: naamcontrole en woordfilter tegelijk (sneller verzenden).
    const validNicknamePromise = chatFetch("/rest/v1/rpc/chat_validate_nickname", {
      method: "POST",
      session,
      body: { p_nickname: nickname, p_room: room },
    });
    const precheckPromise = chatFetch("/rest/v1/rpc/chat_precheck_message", {
      method: "POST",
      session,
      body: {
        p_room: room,
        p_nickname: nickname,
        p_content: content,
        p_reply_to_message_id: replyToMessageId,
        p_record: true,
      },
    }).catch((error) => {
      if (error.status !== 404 && error.status !== 400) throw error;
      return null;
    });
    const validNickname = await validNicknamePromise;
    if (validNickname !== true) {
      precheckPromise.catch(() => {});
      throw new Error(
        "Je chatnaam bevat een geblokkeerd woord. Er is een melding naar de moderators gestuurd."
      );
    }
    const precheck = await precheckPromise;
    if (typeof precheck === "string" && precheck) {
      throw new Error(
        "Bericht geblokkeerd: het bevat een woord dat niet is toegestaan. Alleen moderators zien dit bericht." + "|woord=" + precheck
      );
    }
    const sent = await chatFetch(
      `/rest/v1/rpc/${replyToMessageId ? "chat_send_message_with_reply" : "chat_send_message"}`,
      {
        method: "POST",
        session,
        body: replyToMessageId
          ? {
              p_room: room,
              p_nickname: nickname,
              p_content: content,
              p_reply_to_message_id: replyToMessageId,
            }
          : { p_room: room, p_nickname: nickname, p_content: content },
      }
    );
    if (sent === null) {
      try {
        await chatFetch("/rest/v1/rpc/chat_save_blocked_message", {
          method: "POST",
          session,
          body: { p_room: room, p_content: content, p_reply_to_message_id: replyToMessageId },
        });
      } catch (_error) {
        /* melding blijft zonder tekst */
      }
      throw new Error(
        "Bericht geblokkeerd: het bevat een woord dat niet is toegestaan. Alleen moderators zien dit bericht."
      );
    }
    return { sent: true };
  }

  if (message.action === "react") {
    const messageId = typeof message.messageId === "string" ? message.messageId : "";
    const emoji = typeof message.emoji === "string" ? message.emoji : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(messageId)) {
      throw new Error("Het bericht kon niet worden bepaald.");
    }
    return chatFetch("/rest/v1/rpc/chat_toggle_message_reaction", {
      method: "POST",
      session,
      body: { p_message_id: messageId, p_emoji: emoji },
    });
  }

  if (message.action === "pinned-list") {
    return chatFetch("/rest/v1/rpc/chat_list_pinned_messages", {
      method: "POST",
      session,
      body: { p_room: room },
    });
  }

  if (message.action === "pin-message") {
    const messageId = typeof message.messageId === "string" ? message.messageId : "";
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(messageId) ||
      typeof message.pinned !== "boolean"
    ) {
      throw new Error("Ongeldig vastgemaakt bericht.");
    }
    return chatFetch("/rest/v1/rpc/chat_set_message_pin", {
      method: "POST",
      session,
      body: { p_message_id: messageId, p_pinned: message.pinned },
    });
  }

  if (message.action === "word-alerts") {
    return chatFetch("/rest/v1/rpc/chat_list_blocked_word_attempts", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "delete") {
    if (typeof message.messageId !== "string" || !message.messageId) {
      throw new Error("Het bericht kon niet worden bepaald.");
    }
    return chatFetch("/rest/v1/rpc/chat_delete_message", {
      method: "POST",
      session,
      body: { p_message_id: message.messageId },
    });
  }

  if (message.action === "edit") {
    const messageId = typeof message.messageId === "string" ? message.messageId : "";
    const content = typeof message.content === "string" ? message.content.trim() : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(messageId)) {
      throw new Error("Het bericht kon niet worden bepaald.");
    }
    if (!content || content.length > 1000)
      throw new Error("Een bericht moet 1 tot 1000 tekens lang zijn.");
    let editCheck = null;
    try {
      editCheck = await chatFetch("/rest/v1/rpc/chat_precheck_message", {
        method: "POST",
        session,
        body: { p_room: "algemeen", p_nickname: "", p_content: content, p_record: false },
      });
    } catch (error) {
      if (error.status !== 404 && error.status !== 400) throw error;
    }
    if (typeof editCheck === "string" && editCheck) {
      throw new Error("Bewerken geblokkeerd: het bevat een woord dat niet is toegestaan.");
    }
    const edited = await chatFetch("/rest/v1/rpc/chat_edit_own_message", {
      method: "POST",
      session,
      body: { p_message_id: messageId, p_content: content },
    });
    if (edited !== true) {
      throw new Error(
        "Bericht geblokkeerd: het bevat een woord dat niet is toegestaan. Alleen moderators zien dit bericht."
      );
    }
    return { edited: true };
  }

  if (
    message.action === "ban" ||
    message.action === "mute" ||
    message.action === "unban" ||
    message.action === "unmute"
  ) {
    const targetUserId = typeof message.userId === "string" ? message.userId : "";
    if (!targetUserId) throw new Error("De chatgebruiker kon niet worden bepaald.");
    if (
      message.action === "mute" &&
      (!Number.isInteger(message.minutes) || message.minutes < 1 || message.minutes > 10080)
    ) {
      throw new Error("Een demping moet 1 minuut tot 7 dagen duren.");
    }
    if (message.action === "mute" || message.action === "ban") {
      if (
        typeof message.reason !== "string" ||
        !message.reason.trim() ||
        message.reason.trim().length > 500
      ) {
        throw new Error("Een reden van 1 tot 500 tekens is verplicht.");
      }
    }
    const rpc = {
      ban: ["chat_ban_user", { p_user_id: targetUserId, p_reason: message.reason }],
      mute: [
        "chat_mute_user",
        { p_user_id: targetUserId, p_minutes: message.minutes, p_reason: message.reason },
      ],
      unban: ["chat_unban_user", { p_user_id: targetUserId }],
      unmute: ["chat_unmute_user", { p_user_id: targetUserId }],
    }[message.action];
    return chatFetch(`/rest/v1/rpc/${rpc[0]}`, {
      method: "POST",
      session,
      body: rpc[1],
    });
  }

  if (message.action === "save-chat-rules") {
    if (typeof message.rules !== "string") throw new Error("De chatregels ontbreken.");
    return chatFetch("/rest/v1/rpc/chat_save_rules", {
      method: "POST",
      session,
      body: { p_rules: message.rules },
    });
  }

  if (message.action === "bans") {
    return chatFetch("/rest/v1/rpc/chat_list_bans", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "muted-users") {
    return chatFetch("/rest/v1/rpc/chat_list_mutes", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "logs") {
    return chatFetch("/rest/v1/rpc/chat_list_moderation_logs", {
      method: "POST",
      session,
      body: {},
    });
  }

  if (message.action === "room-settings") {
    return chatFetch("/rest/v1/rpc/chat_get_room_settings", {
      method: "POST",
      session,
      body: { p_room: room },
    });
  }

  if (message.action === "bot-command") {
    // Verwerkt botcommando's ingevoerd door owners/staff in de chat
    const command = typeof message.command === "string" ? message.command.trim().toLowerCase() : "";
    const args = typeof message.args === "string" ? message.args.trim() : "";
    const validCommands = [
      "mute",
      "unmute",
      "ban",
      "unban",
      "warn",
      "kick",
      "slow",
      "slowoff",
      "clear",
      "help",
    ];
    if (!command || !validCommands.includes(command)) {
      throw new Error(
        `Onbekend commando: /${command}. Beschikbare commando's: ${validCommands.map((c) => "/" + c).join(", ")}`
      );
    }
    return chatFetch("/rest/v1/rpc/chat_bot_command", {
      method: "POST",
      session,
      body: { p_room: room, p_command: command, p_args: args },
    });
  }

  throw new Error("Onbekende chatbewerking.");
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target !== "yalsify-chat") return;
  let senderUrl;
  try {
    senderUrl = new URL(sender.url);
  } catch {
    sendResponse({ error: "Chat is alleen beschikbaar op Smartschool." });
    return;
  }
  if (
    senderUrl.protocol !== "https:" ||
    (senderUrl.hostname !== "smartschool.be" && !senderUrl.hostname.endsWith(".smartschool.be"))
  ) {
    sendResponse({ error: "Chat is alleen beschikbaar op Smartschool." });
    return;
  }

  chatHandleRequest(message)
    .then((data) => sendResponse({ data }))
    .catch((error) => sendResponse({ error: error.message || "Chatverzoek mislukt." }));
  return true;
});
