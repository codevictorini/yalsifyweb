"use strict";

(() => {
  const total = document.getElementById("extension-stats-total");
  const note = document.getElementById("extension-stats-note");
  const detail = document.getElementById("extension-stats-detail");
  if (!total || !note || !detail) return;

  const format = new Intl.NumberFormat("nl-BE");

  fetch("extension-stats.json", { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("Cijfers zijn nog niet beschikbaar.");
      return response.json();
    })
    .then((stats) => {
      if (!Number.isSafeInteger(stats.totalUsers) || !Array.isArray(stats.extensions)) {
        throw new Error("Cijfers zijn nog niet beschikbaar.");
      }

      const updated = new Date(stats.syncedAt);
      if (Number.isNaN(updated.getTime()) || Date.now() - updated.getTime() > 36 * 60 * 60 * 1000) {
        throw new Error("De gebruikscijfers zijn niet recent genoeg.");
      }

      total.textContent = format.format(stats.totalUsers);
      detail.textContent = stats.extensions
        .map((extension) => `${extension.name}: ${format.format(extension.users)}`)
        .join(" · ");

      const updatedText = ` Dagelijks bijgewerkt; laatste update ${new Intl.DateTimeFormat("nl-BE", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(updated)}.`;
      note.textContent = `Actieve gebruikers in de voorbije 7 dagen, opgeteld per extensie. Wie meerdere extensies gebruikt, kan meerdere keren meetellen.${updatedText}`;
    })
    .catch(() => {
      total.textContent = "—";
      note.textContent = "De gebruikscijfers zijn tijdelijk niet beschikbaar.";
    });
})();
