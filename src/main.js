import "./styles.css";
import { ChristmasArtwork } from "./artwork/ChristmasArtwork.js";
import { MODES } from "./artwork/targets.js";
import { GestureController } from "./gesture/GestureController.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const artwork = new ChristmasArtwork($("#scene"));
const gestures = new GestureController($("#camera"));
let mode = 0;
let scattered = false;
let illuminated = false;
let hintTimer;

function showHint(message) {
  const element = $("#gesture-hint");
  element.textContent = message;
  element.classList.add("is-visible");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => element.classList.remove("is-visible"), 850);
}

function setMode(nextMode) {
  mode = (nextMode + MODES.length) % MODES.length;
  const selected = artwork.setMode(mode);
  $("#mode-index").textContent = `${String(mode + 1).padStart(2, "0")} / 03`;
  $("#mode-title").textContent = selected.title;
  $("#mode-subtitle").textContent = selected.subtitle;
  $$("[data-mode]").forEach((button) => button.setAttribute("aria-current", String(Number(button.dataset.mode) === mode)));
  showHint(selected.title);
}

function setScattered(value) {
  scattered = value;
  artwork.setForm(scattered ? "scattered" : "assembled");
  $("#assemble-toggle").textContent = scattered ? "Assemble" : "Scatter";
  showHint(scattered ? "Release · 散开" : "Gather · 聚合");
}

function setLight(value) {
  illuminated = value;
  artwork.setLight(value);
  $("#light-toggle").setAttribute("aria-pressed", String(value));
  $("#light-toggle").textContent = value ? "Soft light" : "Illuminate";
  showHint(value ? "Light awakened" : "Soft light");
}

function dismissIntro() { $("#intro").classList.add("is-hidden"); }

async function toggleCamera() {
  if (gestures.active) {
    gestures.stop();
    $("#camera-toggle").textContent = "Enable gestures";
    return;
  }
  dismissIntro();
  $("#camera-toggle").disabled = true;
  try {
    await gestures.start();
    $("#camera-toggle").textContent = "Stop camera";
  } catch {
    $("#camera-toggle").textContent = "Try camera again";
  } finally {
    $("#camera-toggle").disabled = false;
  }
}

gestures.addEventListener("status", ({ detail }) => {
  $("#status-text").textContent = detail.text;
  $("#status-dot").classList.toggle("is-active", detail.phase === "active");
});
gestures.addEventListener("error", ({ detail }) => {
  $("#status-text").textContent = detail.message;
  $("#status-dot").classList.remove("is-active");
});
gestures.addEventListener("tracking", ({ detail }) => {
  if (detail.present) {
    artwork.setHandRotation(detail.center.x, detail.center.y);
    $("#status-text").textContent = `${detail.action.replace(/^./, (letter) => letter.toUpperCase())} detected`;
  } else {
    $("#status-text").textContent = "Camera active · looking for a hand";
  }
});
gestures.addEventListener("focus", ({ detail }) => artwork.setFocus(detail.amount));
gestures.addEventListener("action", ({ detail }) => {
  if (detail.action === "assemble") setScattered(false);
  if (detail.action === "scatter") setScattered(true);
  if (detail.action === "next") setMode(mode + 1);
  if (detail.action === "light") setLight(true);
});

$("#begin").addEventListener("click", toggleCamera);
$("#skip-camera").addEventListener("click", dismissIntro);
$("#camera-toggle").addEventListener("click", toggleCamera);
$("#assemble-toggle").addEventListener("click", () => setScattered(!scattered));
$("#light-toggle").addEventListener("click", () => setLight(!illuminated));
$("#toggle-ui").addEventListener("click", () => {
  const hidden = $("#app").classList.toggle("ui-hidden");
  $("#toggle-ui").textContent = hidden ? "Show" : "Hide";
  $("#toggle-ui").setAttribute("aria-label", hidden ? "Show interface" : "Hide interface");
});
$$('[data-mode]').forEach((button) => button.addEventListener("click", () => setMode(Number(button.dataset.mode))));

addEventListener("keydown", (event) => {
  if (event.key === " ") { event.preventDefault(); setScattered(!scattered); }
  if (["1", "2", "3"].includes(event.key)) setMode(Number(event.key) - 1);
  if (event.key === "ArrowRight") setMode(mode + 1);
  if (event.key === "ArrowLeft") setMode(mode - 1);
  if (event.key.toLowerCase() === "l") setLight(!illuminated);
  if (event.key.toLowerCase() === "g") toggleCamera();
  if (event.key.toLowerCase() === "h") $("#toggle-ui").click();
});

addEventListener("beforeunload", () => {
  gestures.stop();
  artwork.destroy();
});
