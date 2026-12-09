import "./styles.css";
import { ChristmasArtwork } from "./artwork/ChristmasArtwork.js";
import { GestureController } from "./gesture/GestureController.js";

const $ = (selector) => document.querySelector(selector);

const artwork = new ChristmasArtwork($("#scene"));
const gestures = new GestureController($("#camera"));
let scattered = false;
let illuminated = false;
let started = false;

$("#begin").addEventListener("click", () => {
  started = true;
  $("#welcome").hidden = true;
  for (const selector of ["#greeting", "#controls", ".dock"]) $(selector).hidden = false;
  artwork.start();
  $("summary").focus({ preventScroll: true });
}, { once: true });

function setScattered(value) {
  scattered = value;
  artwork.setForm(scattered ? "scattered" : "assembled");
  $("#assemble-toggle").textContent = scattered ? "Assemble" : "Scatter";
}

function setLight(value) {
  illuminated = value;
  artwork.setLight(value);
  $("#light-toggle").setAttribute("aria-pressed", String(value));
  $("#light-toggle").textContent = value ? "Soft light" : "Illuminate";
}


async function toggleCamera() {
  if (gestures.active) {
    gestures.stop();
    $("#camera-toggle").textContent = "Turn camera on";
    return;
  }
  if (gestures.busy) return;
  $("#camera-toggle").disabled = true;
  try {
    await gestures.start();
    $("#camera-toggle").textContent = "Turn camera off";
  } catch {
    $("#camera-toggle").textContent = "Try camera again";
  } finally {
    $("#camera-toggle").disabled = false;
  }
}

gestures.addEventListener("status", ({ detail }) => {
  $("#status-text").textContent = detail.text;
});
gestures.addEventListener("error", ({ detail }) => {
  $("#status-text").textContent = detail.message;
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
  if (detail.action === "light") setLight(true);
});

$("#camera-toggle").addEventListener("click", toggleCamera);
$("#assemble-toggle").addEventListener("click", () => setScattered(!scattered));
$("#light-toggle").addEventListener("click", () => setLight(!illuminated));
addEventListener("keydown", (event) => {
  if (!started || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === " " && !event.target.closest("button, summary")) { event.preventDefault(); setScattered(!scattered); }
  if (event.key.toLowerCase() === "l") setLight(!illuminated);
  if (event.key.toLowerCase() === "g") toggleCamera();
  if (event.key.toLowerCase() === "h") $("#controls").open = !$("#controls").open;
  if (event.key === "Escape" && $("#controls").open) {
    $("#controls").open = false;
    $("summary").focus();
  }
});

addEventListener("beforeunload", () => {
  gestures.stop();
  artwork.destroy();
});
