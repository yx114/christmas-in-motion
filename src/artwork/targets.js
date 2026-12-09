const TAU = Math.PI * 2;

// Wider lower boughs carry more needles than the narrowing crown.
export function fractionBelowHeight(height) {
  return height * (2 - height);
}

// Sample in the view at release. Each keepsake has room to lift from its
// own branch on the same side, even if the visitor has turned the sculpture.
export function releasePoint(x, y, z, width, height, reach, lift, depth) {
  const side = x < 0 ? -1 : 1;
  const room = Math.max(.12, width * .88 - Math.abs(x));
  const nextX = x + side * room * reach;
  const sweep = Math.sin(nextX / width * 4.2 + depth * 1.1) * .26;
  return [nextX, height * Math.tanh(y * .18 + (lift - .5) * 1.65 + sweep),
    z * .35 + (depth - .5) * 1.45];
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
    const garland = i % 23 === 0;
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

    releaseSeeds.set([random() ** 1.45, (random() + random()) / 2, random()], j);
  }
  return { tree, colors, releaseSeeds };
}

export const ENTRANCE_END = 7.3;

export function spiralPoint(t) {
  const radius = 2.31 * Math.pow(1 - t, .78) * Math.min(1, t / .045);
  const angle = t * TAU * 5 - Math.PI / 2;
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
