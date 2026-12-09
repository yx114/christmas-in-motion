import * as THREE from "three";

// Small Christmas balls showing a person's face. Each selfie adds several of
// them, popping out one by one like fruit, so the tree fills up with every
// photo. Photos stay on this device only and are gone when the page closes. Each ball is one flat picture (round face, gold rim, shine and
// cap) that always faces the viewer, which keeps hundreds of them smooth.
//   PER_SELFIE  how many balls each selfie adds
//   SIZE        height of one ball, cap included (a red bauble is about 0.2)
//   POP_GAP     seconds between one ball popping out and the next
//   MAX_SELFIES how many photos stay on the tree; the oldest makes room
//   SPOTS       places prepared on the tree (MAX_SELFIES × PER_SELFIE)
export const FACE_BALLS = { PER_SELFIE: 6, SIZE: .36, POP_GAP: .18, MAX_SELFIES: 30, SPOTS: 180 };

const TAU = Math.PI * 2;
const WIDTH = 160, HEIGHT = 184, CENTER_Y = 104, FACE_RADIUS = 72;

// Draw the photo as a little ornament: one texture shared by all of a
// person's balls.
export function makeFaceMaterial(image) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  const cx = WIDTH / 2;
  // Hook and cap.
  ctx.strokeStyle = "#e2c27d";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, 14, 9, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = "#d9b56a";
  ctx.fillRect(cx - 15, 22, 30, 14);
  // Round face.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, CENTER_Y, FACE_RADIUS, 0, TAU);
  ctx.clip();
  ctx.drawImage(image, cx - FACE_RADIUS, CENTER_Y - FACE_RADIUS, FACE_RADIUS * 2, FACE_RADIUS * 2);
  const shine = ctx.createRadialGradient(cx - 26, CENTER_Y - 30, 2, cx - 26, CENTER_Y - 30, 46);
  shine.addColorStop(0, "rgba(255,255,255,.5)");
  shine.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
  // Gold rim.
  ctx.strokeStyle = "#e2c27d";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, CENTER_Y, FACE_RADIUS - 2, 0, TAU);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: texture, transparent: true, fog: false });
}

export function makeFaceBall(material) {
  const ball = new THREE.Sprite(material);
  ball.center.set(.5, .5);
  ball.scale.set(0, 0, 1);
  return ball;
}

export function faceBallScale(ball, size) {
  ball.scale.set(size * FACE_BALLS.SIZE * WIDTH / HEIGHT, size * FACE_BALLS.SIZE, 1);
}

// Place number `index` on the tree. Spots are spread evenly over the tree's
// surface (more room near the wide bottom), turning by the golden angle so
// one person's balls land all around the tree, not in a clump.
export function faceSpot(index) {
  const share = (index * .618034 + .5 / FACE_BALLS.SPOTS) % 1;
  const height = .05 + .85 * (1 - Math.sqrt(1 - share));
  const angle = (index * 2.39996 + .4) % TAU;
  const radius = 2.22 * (1 - height) ** .78 + .1; // just outside the branches
  return {
    home: new THREE.Vector3(Math.sin(angle) * radius, -2.65 + height * 5.45, Math.cos(angle) * radius),
    height,
    angle,
  };
}

// A gentle "pop": grows, overshoots a little, settles.
export function popScale(progress) {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  const c = 1.7;
  const p = progress - 1;
  return 1 + (c + 1) * p * p * p + c * p * p;
}
