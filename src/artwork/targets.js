const TAU = Math.PI * 2;

export const MODES = [
  { title: "Enchanted Forest", subtitle: "梦幻森林 · A breathing evergreen constellation" },
  { title: "Crystal Reverie", subtitle: "流光幻境 · A folded sculpture of pearl light" },
  { title: "Celestial Christmas", subtitle: "星河圣诞 · A tree written in orbiting stardust" },
];

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createArtworkData(count, seed = 241225) {
  const random = seededRandom(seed);
  const targets = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 3)];
  const colors = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 3)];
  const scatter = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const j = i * 3;
    const u = random();
    const angle = random() * TAU;
    const flicker = random();

    // Forest: stacked boughs with uneven, organic edges.
    const fy = u * 5.4 - 2.6;
    const layer = Math.floor(u * 12) / 12;
    const branchRadius = (1 - u) * 2.25 * (0.72 + random() * 0.35);
    const branchAngle = angle + layer * 1.7;
    targets[0][j] = Math.cos(branchAngle) * branchRadius;
    targets[0][j + 1] = fy + Math.sin(angle * 5) * 0.04;
    targets[0][j + 2] = Math.sin(branchAngle) * branchRadius;

    // Crystal: three translucent folded ribbons, not a cone.
    const cy = u * 5.2 - 2.5;
    const ribbon = i % 3;
    const fold = cy * (1.15 + ribbon * 0.14) + ribbon * 2.1;
    const crystalRadius = (2.0 - u * 1.35) * (0.72 + 0.28 * Math.sin(u * 18 + ribbon));
    const ribbonWidth = (random() - 0.5) * (0.55 + (1 - u) * 0.18);
    targets[1][j] = Math.sin(fold) * crystalRadius + Math.cos(fold) * ribbonWidth;
    targets[1][j + 1] = cy;
    targets[1][j + 2] = Math.cos(fold * 0.74) * crystalRadius * 0.72 + Math.sin(fold * 0.74) * ribbonWidth * 0.7 + (ribbon - 1) * 0.12;

    // Celestial: intertwined logarithmic orbits with a narrow luminous axis.
    const orbit = i % 4;
    const sy = u * 5.8 - 2.85;
    const spiralAngle = u * TAU * (3.2 + orbit * 0.23) + orbit * TAU / 4;
    const spiralRadius = Math.max(0.13, (1 - u) * 2.35) * (0.85 + random() * 0.24);
    targets[2][j] = Math.cos(spiralAngle) * spiralRadius;
    targets[2][j + 1] = sy + Math.sin(spiralAngle * 0.5) * 0.09;
    targets[2][j + 2] = Math.sin(spiralAngle) * spiralRadius;

    const radius = 3.5 + random() * 5.6;
    const phi = Math.acos(2 * random() - 1);
    const theta = random() * TAU;
    scatter[j] = radius * Math.sin(phi) * Math.cos(theta);
    scatter[j + 1] = radius * Math.cos(phi) * 0.8;
    scatter[j + 2] = radius * Math.sin(phi) * Math.sin(theta);

    const warm = flicker > 0.88;
    colors[0].set(warm ? [1.0, 0.79, 0.34] : [0.25 + flicker * 0.12, 0.63 + flicker * 0.24, 0.45], j);
    colors[1].set(flicker > 0.78 ? [1, 0.92, 0.73] : [0.52 + flicker * 0.22, 0.8, 0.77 + flicker * 0.2], j);
    colors[2].set(flicker > 0.72 ? [1, 0.72, 0.28] : [0.45 + flicker * 0.28, 0.64 + flicker * 0.22, 1], j);
    sizes[i] = 0.65 + random() * 1.8;
  }

  return { targets, colors, scatter, sizes };
}
