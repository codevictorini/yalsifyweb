"use strict";
/*
 * chat-loader.js — laadt chat.js en schakelt het onderhoudsscherm uit
 * vóórdat de code uitvoert. Als chat.js later permanent zonder
 * onderhoudscode op main staat, kan dit bestand weer vervangen worden
 * door een gewone <script src="chat.js"> -tag.
 */
(() => {
  const SRC = "chat.js?v=20261227";

  const applyPatch = (text) => text
    .replace("chatMaintenanceEnabled = true", "chatMaintenanceEnabled = false")
    .replace("if (chatMaintenanceEnabled)", "if (false)");

  let src = "";
  try {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", SRC, false); // synchroon, zodat chat.js vóór chat-launcher.js klaar is
    xhr.send();
    if (xhr.status >= 200 && xhr.status < 400 && xhr.responseText) {
      src = xhr.responseText;
    }
  } catch (e) {
    /* val terug op de gewone script-tag hieronder */
  }

  if (src && src.indexOf("ggOpenGridGradesChat") !== -1) {
    const script = document.createElement("script");
    script.textContent = applyPatch(src);
    document.documentElement.appendChild(script);
    script.remove();
    return;
  }

  // Fallback: chat.js normaal laden als het ophalen mislukt.
  const fallback = document.createElement("script");
  fallback.src = SRC;
  fallback.defer = true;
  document.documentElement.appendChild(fallback);
})();
