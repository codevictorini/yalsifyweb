"use strict";

(() => {
  const SITE_ORIGIN = "https://yalsify.vercel.app";
  const STORAGE_KEY = "yalsifyGrades";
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
        if (typeof response.error === "string" && response.error) {
          reject(new Error(response.error));
          return;
        }
        if (!isValidPayload(response.payload)) {
          resolve(null);
          return;
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(response.payload));
          resolve(response.payload);
        } catch (error) {
          reject(error);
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
