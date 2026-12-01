"use strict";

const FONTS = {
  system: 'system-ui, "Segoe UI", Arial, sans-serif',
  arial: "Arial, Helvetica, sans-serif",
  georgia: 'Georgia, "Times New Roman", serif',
  verdana: "Verdana, Geneva, sans-serif",
  trebuchet: '"Trebuchet MS", sans-serif',
  times: '"Times New Roman", Times, serif',
  monospace: '"Courier New", monospace',
};

function decode() {
  const match = location.hash.match(/YTH1-([A-Za-z0-9_-]+)/);
  if (!match) throw new Error("Deze link bevat geen geldig Yalsify-thema.");
  const raw = match[1].replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, "="));
  const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0))));
  if (!data || data.v !== 1 || !/^#[0-9a-f]{6}$/i.test(data.n) || !/^#[0-9a-f]{6}$/i.test(data.b) || !Object.hasOwn(FONTS, data.f))
    throw new Error("Dit thema wordt niet ondersteund.");
  return data;
}

try {
  const theme = decode();
  document.getElementById("theme-title").textContent = "Iemand deelt een Yalsify-thema met je";
  document.getElementById("theme-status").textContent = "Zo ziet het thema eruit:";
  document.getElementById("sw-nav").style.background = theme.n;
  document.getElementById("sw-bg").style.background = theme.b;
  document.getElementById("theme-font").style.fontFamily = FONTS[theme.f];
  document.getElementById("theme-preview").hidden = false;
} catch (error) {
  document.getElementById("theme-status").textContent = error.message || "Het thema kon niet worden gelezen.";
}
