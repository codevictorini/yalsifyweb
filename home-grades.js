"use strict";

(() => {
  const averageElement = document.getElementById("home-grade-average");
  const countElement = document.getElementById("home-grade-count");
  const statusElement = document.getElementById("home-grade-status");
  if (!averageElement || !countElement || !statusElement) return;

  function readLocalPayload() {
    try {
      const payload = JSON.parse(localStorage.getItem("yalsifyGrades") || "null");
      if (
        payload?.format === "yalsify-grades" &&
        payload.version === 1 &&
        Array.isArray(payload.grades)
      ) {
        return payload;
      }
    } catch (error) {
      console.error("Yalsify kon lokaal opgeslagen punten niet lezen:", error);
    }
    return null;
  }

  function calculateAverage(payload) {
    if (!Array.isArray(payload?.grades)) return null;
    let total = 0;
    let weight = 0;
    let count = 0;
    payload.grades.forEach((grade) => {
      if (!grade || typeof grade !== "object") return;
      const match = typeof grade.score === "string"
        ? grade.score.match(/^([\d,.]+)\/([\d,.]+)$/)
        : null;
      if (match) {
        const numerator = Number.parseFloat(match[1].replace(",", "."));
        const denominator = Number.parseFloat(match[2].replace(",", "."));
        if (Number.isFinite(numerator) && Number.isFinite(denominator) && denominator > 0) {
          total += numerator * 100;
          weight += denominator;
          count += 1;
          return;
        }
      }
      if (typeof grade.percent === "number" && Number.isFinite(grade.percent)) {
        total += grade.percent;
        weight += 1;
        count += 1;
      }
    });
    return count && weight > 0 ? { percent: total / weight, count } : null;
  }

  async function loadAverage() {
    statusElement.textContent = "Punten ophalen…";
    try {
      const extensionPayload = typeof window.yalsifyRequestExtensionGrades === "function"
        ? await window.yalsifyRequestExtensionGrades()
        : null;
      const payload = extensionPayload || readLocalPayload();
      const result = calculateAverage(payload);
      if (!result) {
        averageElement.textContent = "—";
        countElement.textContent = "Nog geen resultaten";
        statusElement.textContent = "Open Smartschool met de extensie; daarna verschijnen je punten hier vanzelf.";
        return;
      }
      averageElement.textContent = `${result.percent.toLocaleString("nl-BE", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })}%`;
      countElement.textContent = `${result.count} ${result.count === 1 ? "resultaat" : "resultaten"}`;
      const updatedAt = new Date(payload?.exportedAt);
      statusElement.textContent = Number.isNaN(updatedAt.getTime())
        ? "Je punten worden op dit apparaat bewaard."
        : `Bijgewerkt op ${updatedAt.toLocaleDateString("nl-BE")}.`;
    } catch (error) {
      statusElement.textContent = error.message || "Punten konden niet worden opgehaald.";
    }
  }

  window.addEventListener("yalsify-grades-updated", (event) => {
    const result = calculateAverage(event.detail?.payload);
    if (!result) return;
    averageElement.textContent = `${result.percent.toLocaleString("nl-BE", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}%`;
    countElement.textContent = `${result.count} ${result.count === 1 ? "resultaat" : "resultaten"}`;
    const updatedAt = new Date(event.detail.payload.exportedAt);
    statusElement.textContent = Number.isNaN(updatedAt.getTime())
      ? "Je punten worden op dit apparaat bewaard."
      : `Bijgewerkt op ${updatedAt.toLocaleDateString("nl-BE")}.`;
  });

  void loadAverage();
})();
