"use strict";

(() => {
  const STORAGE_KEY = "yalsifyGrades";
  const status = document.getElementById("results-status");
  const validText = (value, maxLength) => typeof value === "string" && value.length <= maxLength;
  const formatPercent = (value) => `${new Intl.NumberFormat("nl-BE", {
    maximumFractionDigits: 1,
  }).format(value)}%`;

  function readGrades() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      throw new Error("De opgeslagen resultaten konden niet worden gelezen. Synchroniseer ze opnieuw vanuit Smartschool.");
    }
    if (
      !payload ||
      payload.format !== "yalsify-grades" ||
      payload.version !== 1 ||
      !Array.isArray(payload.grades) ||
      payload.grades.length > 10000
    ) {
      throw new Error("De opgeslagen resultaten hebben een ongeldig formaat. Synchroniseer ze opnieuw vanuit Smartschool.");
    }
    const grades = payload.grades.filter((grade) =>
      grade &&
      typeof grade === "object" &&
      validText(grade.course, 160) &&
      validText(grade.name, 300) &&
      validText(grade.period, 120) &&
      validText(grade.date, 80) &&
      validText(grade.score, 80) &&
      (grade.percent === null ||
        (typeof grade.percent === "number" &&
          Number.isFinite(grade.percent) &&
          grade.percent >= 0))
    );
    if (grades.length !== payload.grades.length) {
      throw new Error("Een of meer resultaten zijn ongeldig. Synchroniseer ze opnieuw vanuit Smartschool.");
    }
    return grades;
  }

  function setCell(row, value, className = "") {
    const cell = document.createElement("td");
    cell.textContent = value;
    if (className) cell.className = className;
    row.appendChild(cell);
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || "—";
    return new Intl.DateTimeFormat("nl-BE", { day: "numeric", month: "short", year: "numeric" }).format(date);
  }

  function renderRows(grades, query) {
    const rows = document.getElementById("results-rows");
    rows.replaceChildren();
    const needle = query.trim().toLocaleLowerCase("nl-BE");
    const matching = grades.filter((grade) =>
      !needle || [grade.course, grade.name, grade.period].some((value) =>
        value.toLocaleLowerCase("nl-BE").includes(needle)
      )
    );
    matching.forEach((grade) => {
      const row = document.createElement("tr");
      setCell(row, grade.course);
      setCell(row, grade.name);
      setCell(row, grade.period);
      setCell(row, formatDate(grade.date));
      setCell(row, grade.score);
      setCell(row, grade.percent === null ? "—" : formatPercent(grade.percent), "percent");
      rows.appendChild(row);
    });
    status.textContent = matching.length === grades.length
      ? `${grades.length} resultaten`
      : `${matching.length} van ${grades.length} resultaten`;
    if (!matching.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 6;
      cell.textContent = "Geen resultaten gevonden voor deze zoekopdracht.";
      row.appendChild(cell);
      rows.appendChild(row);
    }
  }

  function renderSummary(grades) {
    let total = 0;
    let totalWeight = 0;
    const byCourse = new Map();
    grades.forEach((grade) => {
      let percent = grade.percent;
      let weight = 1;
      const score = grade.score.match(/^([\d,.]+)\/([\d,.]+)$/);
      if (score) {
        const numerator = Number.parseFloat(score[1].replace(",", "."));
        const denominator = Number.parseFloat(score[2].replace(",", "."));
        if (Number.isFinite(numerator) && Number.isFinite(denominator) && denominator > 0) {
          percent = (numerator / denominator) * 100;
          weight = denominator;
        }
      }
      if (typeof percent !== "number" || !Number.isFinite(percent)) return;
      total += percent * weight;
      totalWeight += weight;
      const course = byCourse.get(grade.course) || { total: 0, weight: 0 };
      course.total += percent * weight;
      course.weight += weight;
      byCourse.set(grade.course, course);
    });
    const overallAverage = totalWeight > 0 ? total / totalWeight : null;
    document.getElementById("result-count").textContent = String(grades.length);
    document.getElementById("result-average").textContent =
      overallAverage === null
        ? "Niet beschikbaar"
        : formatPercent(overallAverage);

    const best = [...byCourse.entries()]
      .map(([course, values]) => ({ course, average: values.total / values.weight }))
      .sort((left, right) => right.average - left.average)[0];
    document.getElementById("result-best-course").textContent =
      best ? `${best.course} · ${formatPercent(best.average)}` : "Niet beschikbaar";
  }

  async function loadResults() {
    try {
      if (typeof window.yalsifyRequestExtensionGrades === "function") {
        await window.yalsifyRequestExtensionGrades();
      }
      const grades = readGrades();
      if (grades?.length) {
        document.getElementById("results-summary").hidden = false;
        document.getElementById("results-head").hidden = false;
        document.getElementById("results-table-wrap").hidden = false;
        document.getElementById("results-empty").hidden = true;
        renderSummary(grades);
        renderRows(grades, "");
        document.getElementById("results-filter").addEventListener("input", (event) => {
          renderRows(grades, event.currentTarget.value);
        });
      }
    } catch (error) {
      document.getElementById("results-empty").hidden = true;
      status.textContent = error.message;
      status.classList.add("error");
    }
  }
  void loadResults();
})();
