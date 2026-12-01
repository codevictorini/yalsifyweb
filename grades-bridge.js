"use strict";

(() => {
  const SITE_ORIGIN = "https://codevictorini.github.io";
  const STORAGE_KEY = "yalsifyGrades";
  const ACCENT_STORAGE_KEY = "yalsifyAccentColor";
  const CUSTOM_ACCENT_STORAGE_KEY = "yalsifyCustomAccentColor";
  const NOTICE_STORAGE_KEY = "yalsifyGradeNotice";
  const BADGE_ENABLED_STORAGE_KEY = "yalsifyGradeBadgeEnabled";
  const REQUEST_TIMEOUT_MS = 3000;
  let badgeEnabled = true;
  let noticeState = "none";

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
    let accentColor = color;
    try {
      const customColor = localStorage.getItem(CUSTOM_ACCENT_STORAGE_KEY);
      if (typeof customColor === "string" && /^#[0-9a-f]{6}$/i.test(customColor)) {
        accentColor = customColor;
      } else {
        localStorage.setItem(ACCENT_STORAGE_KEY, color);
      }
    } catch (error) {
      console.error("Yalsify kon de accentkleur niet lokaal lezen:", error);
    }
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
    document.documentElement.style.setProperty("--blue", accentColor);
    document.documentElement.style.setProperty("--blue-dark", mixColor(accentColor, "#000000", 0.16));
    document.documentElement.style.setProperty("--blue-pale", mixColor(accentColor, "#ffffff", 0.9));
    document.documentElement.style.setProperty("--focus-outline", mixColor(accentColor, "#ffffff", 0.48));
    document.documentElement.style.setProperty("--accent", accentColor);
    document.documentElement.style.setProperty("--accent-line", mixColor(accentColor, "#ffffff", 0.64));
    document.documentElement.style.setProperty("--orange", accentColor);
    document.documentElement.style.setProperty("--orange-pale", mixColor(accentColor, "#ffffff", 0.9));
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, color);
    } catch (error) {
      console.error("Yalsify kon de accentkleur niet lokaal bewaren:", error);
    }
  }

  window.yalsifySetCustomAccentColor = function yalsifySetCustomAccentColor(color) {
    if (color !== null && (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color))) {
      throw new Error("Kies een geldige accentkleur.");
    }
    if (color === null) localStorage.removeItem(CUSTOM_ACCENT_STORAGE_KEY);
    else localStorage.setItem(CUSTOM_ACCENT_STORAGE_KEY, color);
    applyAccentColor(localStorage.getItem(ACCENT_STORAGE_KEY) || "#315fbd");
  };
  window.yalsifyGetCustomAccentColor = function yalsifyGetCustomAccentColor() {
    return localStorage.getItem(CUSTOM_ACCENT_STORAGE_KEY);
  };

  function gradeIds(payload) {
    return payload.grades.map((grade) =>
      JSON.stringify([grade.period, grade.course, grade.name, grade.date, grade.score])
    );
  }

  function renderGradeNotice() {
    const visibleState = badgeEnabled ? noticeState : "none";
    document.querySelectorAll(".brand").forEach((brand) => {
      brand.classList.toggle("has-new-grades", visibleState === "new");
      brand.classList.toggle("has-no-grades", visibleState === "missing");
      if (visibleState !== "none") {
        const labelText = visibleState === "new" ? "Er zijn nieuwe punten" : "Er zijn nog geen punten";
        brand.setAttribute("title", labelText);
        const label = brand.getAttribute("aria-label") || "Yalsify";
        brand.setAttribute(
          "aria-label",
          `${label.replace(/ · (Nieuwe punten|Nog geen punten)$/, "")} · ${
            visibleState === "new" ? "Nieuwe punten" : "Nog geen punten"
          }`
        );
      } else {
        brand.removeAttribute("title");
        const label = brand.getAttribute("aria-label");
        if (label) brand.setAttribute("aria-label", label.replace(/ · (Nieuwe punten|Nog geen punten)$/, ""));
      }
    });
  }

  function setGradeNotice(state) {
    noticeState = state;
    try {
      localStorage.setItem(NOTICE_STORAGE_KEY, state);
    } catch (error) {
      console.error("Yalsify kon de puntenmelding niet lokaal bewaren:", error);
    }
    renderGradeNotice();
  }

  function setBadgeEnabled(enabled) {
    badgeEnabled = enabled;
    try {
      localStorage.setItem(BADGE_ENABLED_STORAGE_KEY, enabled ? "true" : "false");
    } catch (error) {
      console.error("Yalsify kon de meldingsvoorkeur niet lokaal bewaren:", error);
    }
    renderGradeNotice();
  }

  function updateNewGradeNotice(payload) {
    if (!isValidPayload(payload)) return;
    try {
      const previousPayload = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!payload.grades.length) {
        setGradeNotice("missing");
        return;
      }
      if (!isValidPayload(previousPayload)) {
        if (noticeState === "missing") setGradeNotice("none");
        return;
      }
      const previousIds = new Set(gradeIds(previousPayload));
      if (gradeIds(payload).some((id) => !previousIds.has(id))) setGradeNotice("new");
      else if (noticeState === "missing") setGradeNotice("none");
    } catch (error) {
      console.error("Yalsify kon de bekeken punten niet lezen:", error);
    }
  }

  function acknowledgeNewGrades() {
    try {
      const payload = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      setGradeNotice(isValidPayload(payload) && payload.grades.length === 0 ? "missing" : "none");
    } catch (error) {
      console.error("Yalsify kon de puntenstatus niet lezen:", error);
      setGradeNotice("none");
    }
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
    applyAccentColor(savedAccent || "#315fbd");
    badgeEnabled = localStorage.getItem(BADGE_ENABLED_STORAGE_KEY) !== "false";
    const savedNotice = localStorage.getItem(NOTICE_STORAGE_KEY);
    if (savedNotice === "new" || savedNotice === "missing" || savedNotice === "none") {
      noticeState = savedNotice;
    } else {
      const payload = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      noticeState = isValidPayload(payload) && payload.grades.length > 0 ? "none" : "missing";
    }
    renderGradeNotice();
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
    if (typeof update.badgeEnabled === "boolean") setBadgeEnabled(update.badgeEnabled);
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
        if (typeof response.badgeEnabled === "boolean") setBadgeEnabled(response.badgeEnabled);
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
