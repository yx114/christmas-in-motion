import * as THREE from "three";

// Ripples on the ground, only when something "lands" at the trunk:
// the snow crystal touching down, each new ball starting its climb, and one
// big slow ripple when the first ball reaches the star.
// Each event sends out a small group of rings, like a drop in still water:
// the rings spread apart, slow down, get softer and fade as they travel.
//
// Easy settings to change:
//   REACH       how far a normal ripple travels
//   SLOW        how quickly ripples slow down (seconds; larger = keeps going)
//   LIFE        how long a ripple lasts (seconds)
//   SPACING     gap between rings at the start, and how much it grows per second
//   GROUP       how many rings are in each group (roughly)
//   OPACITY     brightness (0 to 1)
//   COLOR       ripple colour
export const GROUND_WAVES = {
  REACH: 3.1,
  SLOW: 1.6,
  LIFE: 4.6,
  SPACING: .09,
  SPACING_GROW: .05,
  GROUP: 1.7,
  OPACITY: .9,
  COLOR: [.80, .90, 1.0],
};

// Size of each kind of ripple (1 = normal).
export const RIPPLES = { landing: 1.0, launch: .8, finale: 1.5 };

const SLOTS = 6; // ripples that can be on the water at the same time
const DISC = 4.6;

// Distance the leading ring has travelled after `age` seconds.
export function rippleFront(age, size) {
  return GROUND_WAVES.REACH * size * (1 - Math.exp(-age / GROUND_WAVES.SLOW));
}

export function makeGroundWaves(groundY) {
  const { REACH, SLOW, LIFE, SPACING, SPACING_GROW, GROUP, OPACITY, COLOR } = GROUND_WAVES;
  const f = value => value.toFixed(4);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      time: { value: 0 },
      strength: { value: 1 },
      events: { value: Array.from({ length: SLOTS }, () => new THREE.Vector3(-100, 0, 0)) },
      color: { value: new THREE.Color(...COLOR) },
    },
    vertexShader: `
      varying vec2 spot;
      void main() {
        spot = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float time, strength;
      uniform vec3 events[${SLOTS}];
      uniform vec3 color;
      varying vec2 spot;
      void main() {
        float distance = length(spot);
        float angle = atan(spot.y, spot.x);
        float light = 0.0;
        for (int i = 0; i < ${SLOTS}; i++) {
          float start = events[i].x;
          float size = events[i].y;
          float age = time - start;
          float life = ${f(LIFE)} * (0.7 + 0.3 * size);
          if (size <= 0.0 || age <= 0.0 || age >= life) continue;
          float progress = age / life;
          // Slightly uneven circles, like real water.
          float wobble = 1.0 + 0.012 * sin(angle * 3.0 + start * 7.0) + 0.008 * sin(angle * 7.0 - start * 3.0);
          float r = distance * wobble;
          float front = ${f(REACH)} * size * (1.0 - exp(-age / ${f(SLOW)}));
          float spacing = ${f(SPACING)} + ${f(SPACING_GROW)} * age;
          float behind = front - r;
          float leading = smoothstep(-0.5 * spacing, 0.0, behind);
          float group = exp(-pow(behind / (spacing * ${f(GROUP)}), 2.0));
          float sharpness = mix(28.0, 9.0, progress);
          float crest = pow(0.5 + 0.5 * cos(6.2831853 * behind / spacing), sharpness);
          float spreadOut = size / sqrt(1.0 + 2.5 * front);
          float fade = pow(1.0 - progress, 1.6);
          light += crest * group * leading * spreadOut * fade;
        }
        float edge = smoothstep(0.03, 0.25, distance) * (1.0 - smoothstep(${f(DISC * .72)}, ${f(DISC)}, distance));
        gl_FragColor = vec4(color, min(light, 1.0) * edge * strength * ${f(OPACITY)});
      }`,
  });
  const waves = new THREE.Mesh(new THREE.CircleGeometry(DISC, 180), material);
  waves.rotation.x = -Math.PI / 2;
  waves.position.y = groundY;
  waves.renderOrder = -1;
  waves.userData.nextSlot = 0;
  return waves;
}

// Start a new ripple at the trunk. `size` comes from RIPPLES.
export function addRipple(waves, time, size) {
  const slots = waves.material.uniforms.events.value;
  slots[waves.userData.nextSlot].set(time, size, 0);
  waves.userData.nextSlot = (waves.userData.nextSlot + 1) % slots.length;
}
