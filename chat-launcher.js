"use strict";

(() => {
  const CHAT_IFRAME_ID = "gg-yalsify-chat-frame";
  const CHAT_IFRAME_SRC = "https://yalsify.vercel.app/#chat";

  function closeChatIframe() {
    const container = document.getElementById(CHAT_IFRAME_ID);
    if (container) container.remove();
    if (window.top === window && location.hash === "#chat") {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function openChatIframe() {
    if (window.top !== window) return openChat("chat");
    let container = document.getElementById(CHAT_IFRAME_ID);
    if (!container) {
      const style = document.createElement("style");
      style.dataset.yalsifyChatIframe = "true";
      style.textContent = `
        #${CHAT_IFRAME_ID} { position:fixed;inset:0;z-index:1000000;display:grid;place-items:center;padding:18px;background:rgba(38,50,70,.48);backdrop-filter:blur(3px); }
        #${CHAT_IFRAME_ID} .gg-chat-frame-shell { position:relative;width:min(1120px,100%);height:min(760px,calc(100vh - 36px));overflow:hidden;border:1px solid #ded8cb;border-radius:8px;background:#fff;box-shadow:0 24px 70px rgba(38,50,70,.28); }
        #${CHAT_IFRAME_ID} iframe { width:100%;height:100%;border:0;display:block; }
        #${CHAT_IFRAME_ID} .gg-chat-frame-close { position:absolute;z-index:2;top:10px;right:10px;width:38px;height:38px;border:1px solid #ded8cb;border-radius:50%;background:#fff;color:#263246;font-size:22px;line-height:1;cursor:pointer;box-shadow:0 4px 14px rgba(38,50,70,.12); }
        #${CHAT_IFRAME_ID} .gg-chat-frame-close:hover { background:#edf1f8;color:#315fbd; }
        @media (max-width:640px) { #${CHAT_IFRAME_ID} { padding:0 } #${CHAT_IFRAME_ID} .gg-chat-frame-shell { width:100%;height:100%;border:0;border-radius:0 } }
      `;
      document.head.appendChild(style);

      container = document.createElement("div");
      container.id = CHAT_IFRAME_ID;
      container.setAttribute("role", "dialog");
      container.setAttribute("aria-modal", "true");
      container.setAttribute("aria-label", "Yalsify-communitychat");

      const shell = document.createElement("div");
      shell.className = "gg-chat-frame-shell";
      const close = document.createElement("button");
      close.type = "button";
      close.className = "gg-chat-frame-close";
      close.setAttribute("aria-label", "Chat sluiten");
      close.textContent = "×";
      close.addEventListener("click", closeChatIframe);
      const iframe = document.createElement("iframe");
      iframe.src = CHAT_IFRAME_SRC;
      iframe.title = "Yalsify-communitychat";
      iframe.allow = "clipboard-read; clipboard-write";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      shell.append(close, iframe);
      container.appendChild(shell);
      container.addEventListener("click", (event) => {
        if (event.target === container) closeChatIframe();
      });
      document.body.appendChild(container);
      close.focus();
    }
  }

  function showError(message, view) {
    const status = document.getElementById("dashboard-status") || document.getElementById("chat-bootstrap-status");
    const retry = document.getElementById("chat-bootstrap-retry");
    if (status) status.textContent = message;
    if (retry) {
      retry.hidden = false;
      retry.onclick = () => openChat(view);
    }
  }

  function openChat(view = "chat") {
    if (view === "chat" && window.top === window) {
      openChatIframe();
      if (location.hash !== "#chat") history.replaceState(null, "", `${location.pathname}#chat`);
      return;
    }
    if (typeof window.ggOpenGridGradesChat !== "function") {
      showError("De chat kon niet worden geladen. Herlaad de pagina en probeer opnieuw.", view);
      return;
    }
    try {
      window.ggOpenGridGradesChat({ view });
      const modal = document.getElementById("gg-gridgrades-chat");
      if (!modal) throw new Error("Chatvenster niet beschikbaar.");
      const fullscreenButton = modal.querySelector(".gg-chat-fullscreen");
      if (!modal.classList.contains("fullscreen")) fullscreenButton?.click();
      const bootstrap = document.getElementById("chat-bootstrap");
      if (bootstrap) bootstrap.hidden = true;
    } catch (error) {
      showError(`Chat openen mislukt: ${error.message}`, view);
    }
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest('[data-yalsify-feature="chat"]')) {
      const status = document.getElementById("dashboard-status");
      if (status) status.textContent = "";
      openChat();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.getElementById(CHAT_IFRAME_ID)) {
      closeChatIframe();
    }
  });
  window.addEventListener("hashchange", () => {
    if (window.top === window && location.hash !== "#chat") closeChatIframe();
  });
  const isModerationPage = ["/mod", "/mod.html"].includes(location.pathname.replace(/\/$/, ""));
  if (location.hash === "#chat" || isModerationPage) openChat(isModerationPage ? "mod" : "chat");
})();