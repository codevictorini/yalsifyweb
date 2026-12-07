"use strict";

(() => {
  function showError(message) {
    const status = document.getElementById("dashboard-status");
    if (status) status.textContent = message;
  }

  function openChat(view = "chat") {
    const status = document.getElementById("dashboard-status");
    if (status) status.textContent = "";

    if (typeof window.ggOpenGridGradesChat !== "function") {
      showError("De chat kon niet worden geladen. Herlaad de pagina en probeer opnieuw.");
      return;
    }
    try {
      window.ggOpenGridGradesChat({ view });
    } catch (error) {
      showError("Chat openen mislukt: " + error.message);
    }
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest('[data-yalsify-feature="chat"]')) {
      openChat();
    }
  });

  const viewMatch = /^#view-([a-z-]+)$/.exec(location.hash);
  if (location.hash === "#chat") openChat();
  else if (viewMatch) openChat(viewMatch[1]);
})();
