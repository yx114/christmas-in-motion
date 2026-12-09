// Turn the selfie camera on and off, and take a small square photo from it.
// The photo is saved square; it is shown as a circle on the tree.
export const PHOTO_SIZE = 256;     // pixels, width and height
export const PHOTO_QUALITY = .82;  // JPEG quality (0 to 1)

// The largest centred square in a video frame.
export function squareCrop(width, height) {
  const size = Math.min(width, height);
  return { x: (width - size) / 2, y: (height - size) / 2, size };
}

export async function startCamera(video) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
    audio: false,
  });
  video.srcObject = stream;
  await video.play();
  return stream;
}

export function stopCamera(video, stream) {
  stream?.getTracks().forEach(track => track.stop());
  video.srcObject = null;
}

// Crop the centre square of any picture to a small JPEG.
function squarePhoto(source, width, height, mirror) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PHOTO_SIZE;
  const ctx = canvas.getContext("2d");
  const { x, y, size } = squareCrop(width, height);
  if (mirror) {
    ctx.translate(PHOTO_SIZE, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, x, y, size, size, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error("The photo could not be saved.")),
    "image/jpeg", PHOTO_QUALITY));
}

// Mirror the selfie so it matches what the person saw in the preview.
export function takePhoto(video) {
  return squarePhoto(video, video.videoWidth, video.videoHeight, true);
}

// A photo chosen from the phone or computer.
export async function photoFromFile(file) {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a picture file.");
  const picture = await createImageBitmap(file);
  try {
    return await squarePhoto(picture, picture.width, picture.height, false);
  } finally {
    picture.close();
  }
}

export function cameraErrorMessage(error) {
  if (!window.isSecureContext) return "The camera needs a secure (https) page.";
  if (error?.name === "NotAllowedError") return "Camera permission was declined.";
  if (error?.name === "NotFoundError") return "No camera was found on this device.";
  return "The camera could not start.";
}
