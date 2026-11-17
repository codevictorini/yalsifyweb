"use strict";

(() => {
  const DASHBOARD_FEATURES_KEY = "yalsifyDashboardFeatures";
  try {
    const savedFeatures = JSON.parse(localStorage.getItem(DASHBOARD_FEATURES_KEY) || "{}");
    if (savedFeatures && typeof savedFeatures === "object" && !Array.isArray(savedFeatures)) {
      document.querySelectorAll("[data-dashboard-feature]").forEach((feature) => {
        feature.hidden = savedFeatures[feature.dataset.dashboardFeature] === false;
      });
    }
  } catch (error) {
    console.error("Yalsify kon de dashboardvoorkeuren niet lezen:", error);
  }

  const date = document.getElementById("today-date");
  if (date) {
    const now = new Date();
    date.dateTime = now.toISOString();
    date.textContent = new Intl.DateTimeFormat("nl-BE", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(now);
  }

  const status = document.getElementById("dashboard-status");
  let notificationTimer = null;
  window.addEventListener("yalsify-web-notification", (event) => {
    const detail = event.detail;
    if (typeof detail?.title !== "string" || typeof detail.message !== "string") return;
    let toast = document.getElementById("yalsify-web-notification");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "yalsify-web-notification";
      toast.className = "web-notification";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = detail.title;
    const message = document.createElement("span");
    message.textContent = detail.message;
    toast.append(title, message);
    window.clearTimeout(notificationTimer);
    notificationTimer = window.setTimeout(() => toast.remove(), 6000);
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-yalsify-feature]");
    if (!button || button.dataset.yalsifyFeature === "chat") return;
    const open = window.gpOpen;
    if (typeof open !== "function") {
      if (status) status.textContent = "Deze tool kon niet worden geladen. Herlaad de pagina en probeer opnieuw.";
      return;
    }
    if (status) status.textContent = "";
    open(button.dataset.yalsifyFeature);
  });
})();
