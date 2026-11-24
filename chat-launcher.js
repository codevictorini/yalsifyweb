"use strict";

(() => {
  function showError(message) {
    const status = document.getElementById("dashboard-status");
    if (status) status.textContent = message;
  }

  function openChat() {
    const status = document.getElementById("dashboard-status");
    if (status) status.textContent = "";

    if (typeof window.ggOpenGridGradesChat !== "function") {
      showError("De chat kon niet worden geladen. Herlaad de pagina en probeer opnieuw.");
      return;
    }
    try {
      window.ggOpenGridGradesChat({ view: "chat" });
    } catch (error) {
      showError("Chat openen mislukt: " + error.message);
    }
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest('[data-yalsify-feature="chat"]')) {
      openChat();
    }
  });

  if (location.hash === "#chat") openChat();
})();
