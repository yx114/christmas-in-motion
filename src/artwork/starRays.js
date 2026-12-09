import * as THREE from "three";

// Soft light rays around the star at the top of the tree. They turn slowly
// and keep the same size.
//   SIZE        size of the rays
//   BRIGHTNESS  how bright they are (0 to 1)
//   TURN_SPEED  how fast the rays turn (radians per second)
//   RAYS        number of rays (long and short alternate)
export const STAR_RAYS = { SIZE: .95, BRIGHTNESS: .42, TURN_SPEED: .12, RAYS: 10 };

export function makeStarRays() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.translate(128, 128);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 34);
  halo.addColorStop(0, "rgba(255,255,255,.75)");
  halo.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(-128, -128, 256, 256);
  for (let i = 0; i < STAR_RAYS.RAYS; i++) {
    const long = i % 2 === 0;
    const length = long ? 122 : 74;
    const width = long ? 5 : 3.5;
    ctx.save();
    ctx.rotate(i * Math.PI * 2 / STAR_RAYS.RAYS);
    const fade = ctx.createLinearGradient(0, 0, length, 0);
    fade.addColorStop(0, "rgba(255,255,255,.85)");
    fade.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = fade;
    ctx.beginPath();
    ctx.moveTo(0, -width);
    ctx.lineTo(length, 0);
    ctx.lineTo(0, width);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const rays = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, color: 0xeef3fb, transparent: true, opacity: 0,
    depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
  }));
  rays.scale.setScalar(STAR_RAYS.SIZE);
  return rays;
}
