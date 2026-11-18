"use strict";

(() => {
  function launchChat() {
    const status = document.getElementById("chat-bootstrap-status");
    const retry = document.getElementById("chat-bootstrap-retry");
    const bootstrap = document.getElementById("chat-bootstrap");
    const view = window.location.pathname.replace(/\/$/, "") === "/mod" ? "mod" : "chat";
    const open = () => {
      if (typeof window.ggOpenGridGradesChat !== "function") {
        status.textContent = "De chat kon niet worden gestart. Herlaad de pagina en probeer opnieuw.";
        retry.hidden = false;
        return;
      }
      try {
        window.ggOpenGridGradesChat({ view });
        const modal = document.getElementById("gg-gridgrades-chat");
        if (!modal) throw new Error("Chatvenster niet beschikbaar.");
        const fullscreenButton = modal.querySelector(".gg-chat-fullscreen");
        if (!modal.classList.contains("fullscreen")) fullscreenButton?.click();
        bootstrap.hidden = true;
      } catch (error) {
        status.textContent = error.message || "De chat kon niet worden gestart.";
        retry.hidden = false;
      }
    };
    retry.addEventListener("click", open);
    open();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", launchChat, { once: true });
  } else {
    launchChat();
  }
})();