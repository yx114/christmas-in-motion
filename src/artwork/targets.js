const TAU = Math.PI * 2;

// Wider lower boughs carry more needles than the narrowing crown.
export function fractionBelowHeight(height) {
  return height * (2 - height);
}

// Snow-globe scatter: every piece bursts outwards from its own branch and
// settles somewhere inside a round cloud around the tree. It is worked out
// around the tree itself (not the screen), so it looks full from every side.
//   GLOBE.FILL     size of the cloud compared with the visible height
//   GLOBE.CENTER   height of the cloud's centre
//   GLOBE.OUTWARD  how much each piece keeps the direction of its branch
//                  (0 = fully random, higher = more of a burst shape)
//   GLOBE.HOLLOW   empty space in the middle, as a share of the radius
export const GLOBE = { FILL: .9, CENTER: .1, OUTWARD: .55, HOLLOW: .3 };

export function globePoint(x, y, z, radius, reach, upDown, around) {
  const outLength = Math.hypot(x, (y - GLOBE.CENTER) * .6, z) || 1;
  const cosPhi = 2 * upDown - 1;
  const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
  const theta = around * TAU;
  const dx = x / outLength * GLOBE.OUTWARD + sinPhi * Math.cos(theta);
  const dy = (y - GLOBE.CENTER) * .6 / outLength * GLOBE.OUTWARD + cosPhi;
  const dz = z / outLength * GLOBE.OUTWARD + sinPhi * Math.sin(theta);
  const length = Math.hypot(dx, dy, dz) || 1;
  const distance = radius * (GLOBE.HOLLOW + (1 - GLOBE.HOLLOW) * Math.cbrt(reach));
  return [dx / length * distance, GLOBE.CENTER + dy / length * distance * .92, dz / length * distance];
}

export function createArtworkData(count, seed = 241225) {
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tree = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const releaseSeeds = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const j = i * 3;
    const height = 1 - Math.sqrt(1 - (i + random()) / count);
    // The spiral light is now a solid ribbon (sparkWake.js), so no needles are
    // lined up on the spiral as a dotted garland any more.
    const garland = false;
    const tier = Math.floor(height * 12);
    const whorl = (height * 12) % 1;
    const azimuthNoise = random();
    const branches = 7 + (tier % 4);
    const angle = garland ? height * TAU * 5 - Math.PI / 2 :
      (Math.floor(random() * branches) + (azimuthNoise - .5) * .86) * TAU / branches + tier * 2.4;
    const envelope = 2.22 * Math.pow(1 - height, .78);
    const radius = garland ? envelope * 1.04 :
      envelope * (.61 + .45 * (1 - whorl)) * (.66 + .34 * random());
    tree[j] = radius * Math.cos(angle);
    tree[j + 1] = 5.45 * height - 2.65 + (garland ? 0 : .095 * Math.cos(angle * branches - tier * 2.4 * branches));
    tree[j + 2] = radius * Math.sin(angle);
    const glint = random();
    colors.set(garland || glint > .95 ? [.82, .90, 1] :
      [.055 + .26 * glint, .32 + .62 * glint, .14 + .28 * glint], j);

    releaseSeeds.set([random(), random(), random()], j);
  }
  return { tree, colors, releaseSeeds };
}

export const ENTRANCE_END = 7.3;
export const SPIRAL_TURNS = 5; // turns of the spiral from the base to the star

export function spiralPoint(t) {
  const radius = 2.31 * Math.pow(1 - t, .78) * Math.min(1, t / .045);
  const angle = t * TAU * SPIRAL_TURNS - Math.PI / 2;
  return [Math.cos(angle) * radius, -2.65 + 5.70 * t, Math.sin(angle) * radius];
}

export function entrancePose(seconds, halfWidth) {
  const landing = 1.05;
  const t = Math.min(1, Math.max(0, (seconds - landing) / (ENTRANCE_END - landing)));
  const [sx, sy, sz] = spiralPoint(t);
  const drift = Math.max(0, 1 - seconds / landing);
  const fall = Math.min(1, seconds / .34);
  const rebound = Math.min(1, Math.max(0, (seconds - .34) / (landing - .34)));
  return {
    x: sx - .20 * halfWidth * drift,
    y: sy + (1 - fall * fall) * 2.4 + 2.9 * rebound * (1 - rebound),
    z: sz, form: t,
  };
}
