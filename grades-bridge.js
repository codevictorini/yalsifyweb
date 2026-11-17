"use strict";

(() => {
  const SITE_ORIGIN = "https://yalsify.vercel.app";
  const STORAGE_KEY = "yalsifyGrades";
  const ACCENT_STORAGE_KEY = "yalsifyAccentColor";
  const NEW_GRADES_STORAGE_KEY = "yalsifyHasNewGrades";
  const REQUEST_TIMEOUT_MS = 3000;

  function isValidPayload(payload) {
    return Boolean(
      payload &&
      payload.format === "yalsify-grades" &&
      payload.version === 1 &&
      Array.isArray(payload.grades) &&
      payload.grades.length <= 10000 &&
      payload.grades.every((grade) =>
        grade &&
        typeof grade.course === "string" &&
        grade.course.length <= 160 &&
        typeof grade.name === "string" &&
        grade.name.length <= 300 &&
        typeof grade.period === "string" &&
        grade.period.length <= 120 &&
        typeof grade.date === "string" &&
        grade.date.length <= 80 &&
        typeof grade.score === "string" &&
        grade.score.length <= 80 &&
        (grade.percent === null ||
          (typeof grade.percent === "number" &&
            Number.isFinite(grade.percent) &&
            grade.percent >= 0))
      )
    );
  }

  function applyAccentColor(color) {
    if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)) return;
    const mixColor = (first, second, weight) => {
      const channels = [1, 3, 5].map((index) => {
        const left = Number.parseInt(first.slice(index, index + 2), 16);
        const right = Number.parseInt(second.slice(index, index + 2), 16);
        return Math.round(left * (1 - weight) + right * weight)
          .toString(16)
          .padStart(2, "0");
      });
      return `#${channels.join("")}`;
    };
    document.documentElement.style.setProperty("--blue", color);
    document.documentElement.style.setProperty("--blue-dark", mixColor(color, "#000000", 0.16));
    document.documentElement.style.setProperty("--blue-pale", mixColor(color, "#ffffff", 0.9));
    document.documentElement.style.setProperty("--focus-outline", mixColor(color, "#ffffff", 0.48));
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, color);
    } catch (error) {
      console.error("Yalsify kon de accentkleur niet lokaal bewaren:", error);
    }
  }

  function gradeIds(payload) {
    return payload.grades.map((grade) =>
      JSON.stringify([grade.period, grade.course, grade.name, grade.date, grade.score])
    );
  }

  function setNewGradeNotice(enabled) {
    document.querySelectorAll(".brand").forEach((brand) => {
      brand.classList.toggle("has-new-grades", enabled);
      if (enabled) {
        brand.setAttribute("title", "Er zijn nieuwe punten");
        const label = brand.getAttribute("aria-label") || "Yalsify";
        brand.setAttribute("aria-label", `${label.replace(/ · Nieuwe punten$/, "")} · Nieuwe punten`);
      } else {
        brand.removeAttribute("title");
        const label = brand.getAttribute("aria-label");
        if (label) brand.setAttribute("aria-label", label.replace(/ · Nieuwe punten$/, ""));
      }
    });
    try {
      localStorage.setItem(NEW_GRADES_STORAGE_KEY, enabled ? "true" : "false");
    } catch (error) {
      console.error("Yalsify kon de puntenmelding niet lokaal bewaren:", error);
    }
  }

  function updateNewGradeNotice(payload) {
    if (!isValidPayload(payload)) return;
    try {
      const previousPayload = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!isValidPayload(previousPayload)) return;
      const previousIds = new Set(gradeIds(previousPayload));
      if (gradeIds(payload).some((id) => !previousIds.has(id))) setNewGradeNotice(true);
    } catch (error) {
      console.error("Yalsify kon de bekeken punten niet lezen:", error);
    }
  }

  function acknowledgeNewGrades() {
    setNewGradeNotice(false);
  }

  function saveExtensionGrades(payload) {
    if (!isValidPayload(payload)) return false;
    try {
      updateNewGradeNotice(payload);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent("yalsify-grades-updated", { detail: { payload } }));
      return true;
    } catch (error) {
      console.error("Yalsify kon de punten niet lokaal bewaren:", error);
      return false;
    }
  }

  try {
    const savedAccent = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (savedAccent) applyAccentColor(savedAccent);
    setNewGradeNotice(localStorage.getItem(NEW_GRADES_STORAGE_KEY) === "true");
  } catch (error) {
    console.error("Yalsify kon de websitevoorkeuren niet lezen:", error);
  }
  document.querySelectorAll(".brand").forEach((brand) => {
    brand.addEventListener("click", acknowledgeNewGrades);
  });
  window.addEventListener("message", (event) => {
    const update = event.data;
    if (
      event.source !== window ||
      event.origin !== SITE_ORIGIN ||
      update?.source !== "yalsify-extension" ||
      update.type !== "yalsify-extension-grades-updated"
    ) {
      return;
    }
    applyAccentColor(update.accentColor);
    if (update.payload) saveExtensionGrades(update.payload);
  });

  window.yalsifyRequestExtensionGrades = function yalsifyRequestExtensionGrades() {
    if (location.origin !== SITE_ORIGIN) return Promise.resolve(null);

    return new Promise((resolve, reject) => {
      const requestId = Array.from(
        crypto.getRandomValues(new Uint8Array(16)),
        (value) => value.toString(16).padStart(2, "0")
      ).join("");
      const cleanup = () => {
        window.removeEventListener("message", handleMessage);
        window.clearTimeout(timeout);
      };
      const timeout = window.setTimeout(() => {
        cleanup();
        resolve(null);
      }, REQUEST_TIMEOUT_MS);
      const handleMessage = (event) => {
        const response = event.data;
        if (
          event.source !== window ||
          event.origin !== SITE_ORIGIN ||
          response?.source !== "yalsify-extension" ||
          response.type !== "yalsify-extension-grades" ||
          response.requestId !== requestId
        ) {
          return;
        }
        cleanup();
        applyAccentColor(response.accentColor);
        if (typeof response.error === "string" && response.error) {
          reject(new Error(response.error));
          return;
        }
        if (!isValidPayload(response.payload)) {
          resolve(null);
          return;
        }
        if (saveExtensionGrades(response.payload)) {
          resolve(response.payload);
        } else {
          resolve(null);
        }
      };

      window.addEventListener("message", handleMessage);
      window.postMessage(
        {
          source: "yalsify-web",
          type: "yalsify-request-extension-grades",
          requestId,
        },
        SITE_ORIGIN
      );
    });
  };
})();
