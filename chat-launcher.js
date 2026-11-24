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
        #${CHAT_IFRAME_ID} {
          position: fixed; inset: 0; z-index: 1000000;
          display: flex; align-items: center; justify-content: center;
          padding: 20px;
          background: rgba(15, 20, 30, .6);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          animation: gg-fade-in .15s ease;
        }
        @keyframes gg-fade-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes gg-slide-up { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: translateY(0) } }
        #${CHAT_IFRAME_ID} .gg-chat-frame-shell {
          position: relative;
          width: min(1000px, 100%);
          height: min(720px, calc(100vh - 40px));
          display: flex; flex-direction: column;
          overflow: hidden;
          border-radius: 12px;
          background: #ffffff;
          box-shadow: 0 32px 80px rgba(0, 0, 0, .36), 0 0 0 1px rgba(0,0,0,.08);
          animation: gg-slide-up .18s ease;
        }
        #${CHAT_IFRAME_ID} .gg-chat-frame-topbar {
          display: flex; align-items: center; justify-content: space-between;
          height: 48px; padding: 0 16px; flex-shrink: 0;
          background: #ffffff;
          border-bottom: 1px solid #e8e6e0;
        }
        #${CHAT_IFRAME_ID} .gg-chat-frame-title {
          font-family: system-ui, -apple-system, sans-serif;
          font-size: 14px; font-weight: 600; color: #1a1a1a;
          display: flex; align-items: center; gap: 8px;
        }
        #${CHAT_IFRAME_ID} .gg-chat-frame-title svg {
          width: 16px; height: 16px; flex-shrink: 0;
          fill: none; stroke: #6b6b6b; stroke-width: 1.8;
          stroke-linecap: round; stroke-linejoin: round;
        }
        #${CHAT_IFRAME_ID} .gg-chat-frame-actions { display: flex; gap: 4px; }
        #${CHAT_IFRAME_ID} .gg-chat-frame-btn {
          width: 32px; height: 32px; border-radius: 6px;
          border: 1px solid #e8e6e0; background: #ffffff;
          color: #6b6b6b; cursor: pointer;
          display: grid; place-items: center;
          font-family: system-ui, sans-serif;
          transition: background .1s, border-color .1s, color .1s;
        }
        #${CHAT_IFRAME_ID} .gg-chat-frame-btn:hover {
          background: #f5f3ef; border-color: #d0cdc6; color: #1a1a1a;
        }
        #${CHAT_IFRAME_ID} .gg-chat-frame-btn svg {
          width: 15px; height: 15px;
          fill: none; stroke: currentColor; stroke-width: 2;
          stroke-linecap: round; stroke-linejoin: round;
        }
        #${CHAT_IFRAME_ID} .gg-chat-frame-btn.close:hover {
          background: #fff0f0; border-color: #fca5a5; color: #dc2626;
        }
        #${CHAT_IFRAME_ID} iframe {
          flex: 1; min-height: 0; width: 100%; border: 0; display: block;
        }
        #${CHAT_IFRAME_ID}.fullscreen .gg-chat-frame-shell {
          width: 100%; height: 100%; border-radius: 0;
          max-width: none; max-height: none;
        }
        @media (max-width: 600px) {
          #${CHAT_IFRAME_ID} { padding: 0; align-items: flex-end; }
          #${CHAT_IFRAME_ID} .gg-chat-frame-shell {
            width: 100%; height: 92dvh; border-radius: 16px 16px 0 0;
            animation: gg-slide-up .2s ease;
          }
        }
      `;
      document.head.appendChild(style);

      container = document.createElement("div");
      container.id = CHAT_IFRAME_ID;
      container.setAttribute("role", "dialog");
      container.setAttribute("aria-modal", "true");
      container.setAttribute("aria-label", "Chat");

      const shell = document.createElement("div");
      shell.className = "gg-chat-frame-shell";

      /* topbar */
      const topbar = document.createElement("div");
      topbar.className = "gg-chat-frame-topbar";

      const title = document.createElement("div");
      title.className = "gg-chat-frame-title";
      title.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h16v12H9l-5 3Z"/></svg> Chat`;

      const actions = document.createElement("div");
      actions.className = "gg-chat-frame-actions";

      /* fullscreen knop */
      const fsBtn = document.createElement("button");
      fsBtn.type = "button";
      fsBtn.className = "gg-chat-frame-btn";
      fsBtn.setAttribute("aria-label", "Volledig scherm");
      fsBtn.title = "Volledig scherm";
      fsBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`;
      let isFullscreen = false;
      fsBtn.addEventListener("click", () => {
        isFullscreen = !isFullscreen;
        container.classList.toggle("fullscreen", isFullscreen);
        fsBtn.innerHTML = isFullscreen
          ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>`
          : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`;
      });

      /* sluit knop */
      const close = document.createElement("button");
      close.type = "button";
      close.className = "gg-chat-frame-btn close";
      close.setAttribute("aria-label", "Chat sluiten");
      close.title = "Sluiten";
      close.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`;
      close.addEventListener("click", closeChatIframe);

      actions.append(fsBtn, close);
      topbar.append(title, actions);

      const iframe = document.createElement("iframe");
      iframe.src = CHAT_IFRAME_SRC;
      iframe.title = "Chat";
      iframe.allow = "clipboard-read; clipboard-write";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";

      shell.append(topbar, iframe);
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