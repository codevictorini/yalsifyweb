"use strict";

(() => {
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
  const isModerationPage = ["/mod", "/mod.html"].includes(location.pathname.replace(/\/$/, ""));
  if (location.hash === "#chat" || isModerationPage) openChat(isModerationPage ? "mod" : "chat");
})();