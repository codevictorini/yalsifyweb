"use strict";

(() => {
  const FEATURES_STORAGE_KEY = "yalsifyDashboardFeatures";
  const ACCENT_STORAGE_KEY = "yalsifyAccentColor";
  const colorInput = document.getElementById("accent-color");
  const resetButton = document.getElementById("reset-accent");
  const status = document.getElementById("settings-status");
  const featureInputs = Array.from(document.querySelectorAll("[data-dashboard-setting]"));
  let savedFeatures = {};

  function showError(error) {
    status.textContent = error?.message || "Instellingen konden niet worden bewaard.";
    status.classList.add("error");
  }

  function showSaved(message) {
    status.textContent = message;
    status.classList.remove("error");
  }

  function setAccentColor(color, custom = true) {
    try {
      if (typeof window.yalsifySetCustomAccentColor !== "function") {
        throw new Error("De accentkleurinstellingen konden niet worden geladen.");
      }
      window.yalsifySetCustomAccentColor(custom ? color : null);
      colorInput.value = custom
        ? color
        : localStorage.getItem(ACCENT_STORAGE_KEY) || "#315fbd";
      document.querySelectorAll(".swatch").forEach((swatch) => {
        swatch.setAttribute("aria-pressed", String(swatch.dataset.color.toLowerCase() === colorInput.value.toLowerCase()));
      });
      showSaved(custom ? "Accentkleur opgeslagen." : "Standaardkleur hersteld.");
    } catch (error) {
      showError(error);
    }
  }

  try {
    const storedFeatures = JSON.parse(localStorage.getItem(FEATURES_STORAGE_KEY) || "{}");
    if (storedFeatures && typeof storedFeatures === "object" && !Array.isArray(storedFeatures)) {
      savedFeatures = storedFeatures;
    }
    featureInputs.forEach((input) => {
      input.checked = savedFeatures[input.dataset.dashboardSetting] !== false;
      input.addEventListener("change", () => {
        const key = input.dataset.dashboardSetting;
        const nextFeatures = { ...savedFeatures, [key]: input.checked };
        try {
          localStorage.setItem(FEATURES_STORAGE_KEY, JSON.stringify(nextFeatures));
          savedFeatures = nextFeatures;
          showSaved("Dashboardknoppen opgeslagen.");
        } catch (error) {
          input.checked = savedFeatures[key] !== false;
          showError(error);
        }
      });
    });

    const currentAccent = window.yalsifyGetCustomAccentColor?.()
      || getComputedStyle(document.documentElement).getPropertyValue("--blue").trim()
      || "#315fbd";
    if (/^#[0-9a-f]{6}$/i.test(currentAccent)) colorInput.value = currentAccent;
    document.querySelectorAll(".swatch").forEach((swatch) => {
      swatch.setAttribute("aria-pressed", String(swatch.dataset.color.toLowerCase() === colorInput.value.toLowerCase()));
      swatch.addEventListener("click", () => setAccentColor(swatch.dataset.color));
    });
  } catch (error) {
    showError(error);
  }

  colorInput.addEventListener("change", () => setAccentColor(colorInput.value));
  resetButton.addEventListener("click", () => setAccentColor(null, false));
})();
