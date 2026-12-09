import "./styles.css";
import { ChristmasArtwork } from "./artwork/ChristmasArtwork.js";
import { GestureController } from "./gesture/GestureController.js";
import { startCamera, stopCamera, takePhoto, photoFromFile, cameraErrorMessage } from "./selfies/selfieCapture.js";

const $ = (selector) => document.querySelector(selector);

const artwork = new ChristmasArtwork($("#scene"));
const gestures = new GestureController($("#camera"));
let scattered = false;
let illuminated = false;

// No welcome page: the tree starts drawing as soon as the page opens.
artwork.start();

// Split the greeting into words so they can appear one by one (see styles.css).
{
  let index = 0;
  const walker = document.createTreeWalker($("#greeting"), NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  for (const text of texts) {
    const pieces = text.textContent.split(/(\s+)/).map(piece => {
      if (!piece.trim()) return document.createTextNode(piece);
      const word = document.createElement("span");
      word.className = "word";
      word.style.setProperty("--i", index++);
      word.textContent = piece;
      return word;
    });
    text.replaceWith(...pieces);
  }
}

// A few seconds after the tree is built, invite the visitor to add their face
// (once per visit, and not if they have already opened the selfie window).
const INVITE_DELAY = 3000; // milliseconds after the tree is finished
let invited = false;
function hideInvite() { $("#invite").hidden = true; }
artwork.onArrive = () => setTimeout(() => {
  if (invited || $("#selfie").open) return;
  invited = true;
  $("#invite").hidden = false;
}, INVITE_DELAY);
$("#invite-no").addEventListener("click", hideInvite);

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
  if ($("#selfie").open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === " " && !event.target.closest("button, summary")) { event.preventDefault(); setScattered(!scattered); }
  if (event.key.toLowerCase() === "l") setLight(!illuminated);
  if (event.key.toLowerCase() === "g") toggleCamera();
  if (event.key.toLowerCase() === "h") $("#controls").open = !$("#controls").open;
  if (event.key === "Escape" && $("#controls").open) {
    $("#controls").open = false;
    $("summary").focus();
  }
});

// ---------- Selfies ----------
// Take a selfie (or choose a photo); the tree grows small face balls from it.
// Photos stay on this device only: nothing is uploaded, and they are gone
// when the page is closed or refreshed.
const selfie = {
  dialog: $("#selfie"), video: $("#selfie-video"), photo: $("#selfie-photo"),
  status: $("#selfie-status"), stream: null, blob: null, previewUrl: null,
};

function showSelfieStep(step) {
  const taking = step === "camera";
  selfie.video.hidden = !taking;
  selfie.photo.hidden = taking;
  $("#selfie-shoot").hidden = !taking;
  $("#selfie-choose").hidden = !taking;
  $("#selfie-retake").hidden = taking;
  $("#selfie-hang").hidden = taking;
}

async function openSelfieCamera() {
  showSelfieStep("camera");
  selfie.status.textContent = "Starting the camera…";
  $("#selfie-shoot").disabled = true;
  try {
    selfie.stream = await startCamera(selfie.video);
    selfie.status.textContent = "";
    $("#selfie-shoot").disabled = false;
  } catch (error) {
    selfie.status.textContent = cameraErrorMessage(error);
  }
}

function closeSelfie() {
  stopCamera(selfie.video, selfie.stream);
  selfie.stream = null;
  if (selfie.dialog.open) selfie.dialog.close();
}

function openSelfieWindow() {
  invited = true;
  hideInvite();
  selfie.dialog.showModal();
  openSelfieCamera();
}
$("#selfie-open").addEventListener("click", openSelfieWindow);
$("#invite-yes").addEventListener("click", openSelfieWindow);
$("#selfie-cancel").addEventListener("click", closeSelfie);
selfie.dialog.addEventListener("close", () => stopCamera(selfie.video, selfie.stream));
$("#selfie-retake").addEventListener("click", openSelfieCamera);

async function reviewPhoto(makeBlob) {
  try {
    selfie.blob = await makeBlob();
  } catch (error) {
    selfie.status.textContent = error.message;
    return;
  }
  stopCamera(selfie.video, selfie.stream);
  selfie.stream = null;
  if (selfie.previewUrl) URL.revokeObjectURL(selfie.previewUrl);
  selfie.previewUrl = URL.createObjectURL(selfie.blob);
  selfie.photo.src = selfie.previewUrl;
  selfie.status.textContent = "";
  showSelfieStep("review");
}

$("#selfie-shoot").addEventListener("click", () => reviewPhoto(() => takePhoto(selfie.video)));
$("#selfie-choose").addEventListener("click", () => $("#selfie-file").click());
$("#selfie-file").addEventListener("change", ({ target }) => {
  const [file] = target.files;
  target.value = "";
  if (file) reviewPhoto(() => photoFromFile(file));
});

$("#selfie-hang").addEventListener("click", async () => {
  const button = $("#selfie-hang");
  button.disabled = true;
  try {
    await artwork.addFaces(selfie.previewUrl);
    selfie.previewUrl = null; // now owned by the tree
    if (scattered) setScattered(false);
    closeSelfie();
    $("#status-text").textContent = "Your face is growing on the tree";
  } catch (error) {
    console.error(error);
    selfie.status.textContent = "Sorry, that photo could not be used. Please try another.";
  } finally {
    button.disabled = false;
  }
});

addEventListener("beforeunload", () => {
  closeSelfie();
  gestures.stop();
  artwork.destroy();
});
