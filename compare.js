"use strict";

const PREFIX_RE = /YALS1-([A-Za-z0-9_-]+)/;

function base64UrlDecode(text) {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(text.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

async function decodeCode(text) {
  const match = String(text || "").match(PREFIX_RE);
  if (!match) throw new Error("Deze link bevat geen geldige Yalsify-code.");
  const stream = new Blob([base64UrlDecode(match[1])]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const data = JSON.parse(await new Response(stream).text());
  if (!data || data.v !== 1 || !Array.isArray(data.c) || data.c.length > 80) throw new Error("Deze code wordt niet ondersteund.");
  return {
    name: typeof data.n === "string" ? data.n.slice(0, 30) : "",
    courses: data.c
      .filter((entry) => Array.isArray(entry) && typeof entry[0] === "string" && Number.isFinite(entry[1]))
      .map((entry) => [entry[0].slice(0, 80), entry[1]]),
  };
}

function cell(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

async function render() {
  const title = document.getElementById("compare-title");
  const status = document.getElementById("compare-status");
  const table = document.getElementById("compare-table");
  const body = table.querySelector("tbody");
  if (/join=[A-Za-z0-9]{6,12}/.test(location.hash)) {
    title.textContent = "Je bent uitgenodigd voor een klasgroep";
    status.textContent = "Open Smartschool, ga naar Resultaten > Yalsify > Vergelijken en plak deze link bij ‘Klasgroep’ om te joinen.";
    table.hidden = true;
    return;
  }
  try {
    const shared = await decodeCode(location.hash);
    title.textContent = shared.name ? `${shared.name} wil punten vergelijken` : "Een klasgenoot wil punten vergelijken";
    shared.courses.forEach(([course, percent]) => {
      const row = document.createElement("tr");
      row.append(cell("th", course), cell("td", `${percent.toFixed(1)}%`));
      body.append(row);
    });
    table.hidden = false;
    status.textContent = "Dit zijn de gemiddelden per vak die gedeeld zijn. Er zijn geen afzonderlijke punten gedeeld.";
  } catch (error) {
    title.textContent = "Vergelijken met een klasgenoot";
    status.textContent = location.hash ? error.message : "Open een link die een klasgenoot je heeft gestuurd.";
  }
}

render();
window.addEventListener("hashchange", () => location.reload());
