import * as THREE from "three";
import { spiralPoint } from "./targets.js";

// The light along the spiral, drawn as a narrow ribbon so its thickness can
// be controlled (browsers only draw plain lines 1 pixel wide).
// Behind each climbing ball the ribbon is thick and bright, then it tapers
// into a thin solid line that stays on the spiral. When the next ball passes,
// the line swells again.
//   LINE_WIDTH   thickness of the thin line that stays (screen pixels)
//   LINE_ALPHA   brightness of that thin line (0 to 1)
//   TAIL_WIDTH   extra thickness right behind a ball (screen pixels)
//   TAIL_LENGTH  how long the thick bright part is (share of the climb)
//   MAX_BALLS    how many balls can light the ribbon at the same time
export const WAKE = {
  SAMPLES: 900,
  LINE_WIDTH: 1.0,
  LINE_ALPHA: .42,
  TAIL_WIDTH: 3.4,
  TAIL_LENGTH: .055,
  MAX_BALLS: 5,
  COLOR: 0xe4ebf6,
};

export function makeSparkWake() {
  const n = WAKE.SAMPLES;
  const points = Array.from({ length: n + 1 }, (_, i) => spiralPoint(i / n));
  const position = [], previous = [], next = [], side = [], along = [], index = [];
  for (let i = 0; i <= n; i++) {
    const here = points[i], before = points[Math.max(0, i - 1)], after = points[Math.min(n, i + 1)];
    for (const edge of [-1, 1]) {
      position.push(...here);
      previous.push(...before);
      next.push(...after);
      side.push(edge);
      along.push(i / n);
    }
    if (i < n) {
      const v = i * 2;
      index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("previousPoint", new THREE.Float32BufferAttribute(previous, 3));
  geometry.setAttribute("nextPoint", new THREE.Float32BufferAttribute(next, 3));
  geometry.setAttribute("side", new THREE.Float32BufferAttribute(side, 1));
  geometry.setAttribute("along", new THREE.Float32BufferAttribute(along, 1));
  geometry.setIndex(index);

  const balls = WAKE.MAX_BALLS;
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: {
      heads: { value: new Array(balls).fill(-10) },
      built: { value: 0 },
      fade: { value: 1 },
      resolution: { value: new THREE.Vector2(1, 1) },
      color: { value: new THREE.Color(WAKE.COLOR) },
    },
    vertexShader: `
      attribute vec3 previousPoint, nextPoint;
      attribute float side, along;
      uniform float heads[${balls}];
      uniform float built, fade;
      uniform vec2 resolution;
      varying float vAlpha, vSide, vWidth;
      void main() {
        float tail = 0.0;
        for (int i = 0; i < ${balls}; i++) {
          float behind = heads[i] - along;
          if (behind >= 0.0) tail = max(tail, exp(-behind / ${WAKE.TAIL_LENGTH.toFixed(4)}));
        }
        float shown = step(along, built);
        float width = ${WAKE.LINE_WIDTH.toFixed(2)} + ${WAKE.TAIL_WIDTH.toFixed(2)} * tail;
        vAlpha = shown * fade * mix(${WAKE.LINE_ALPHA.toFixed(2)}, 1.0, tail);
        mat4 toClip = projectionMatrix * modelViewMatrix;
        vec4 here = toClip * vec4(position, 1.0);
        vec4 before = toClip * vec4(previousPoint, 1.0);
        vec4 after = toClip * vec4(nextPoint, 1.0);
        vec2 direction = (after.xy / after.w - before.xy / before.w) * resolution;
        direction = length(direction) > 1e-5 ? normalize(direction) : vec2(1.0, 0.0);
        vec2 normal = vec2(-direction.y, direction.x);
        vWidth = width + 2.2;
        vSide = side;
        here.xy += normal * side * vWidth / resolution * here.w;
        gl_Position = here;
      }`,
    fragmentShader: `
      uniform vec3 color;
      varying float vAlpha, vSide, vWidth;
      void main() {
        float fromCentre = abs(vSide) * vWidth * 0.5;
        float soft = clamp((vWidth * 0.5 - fromCentre) / 1.1, 0.0, 1.0);
        gl_FragColor = vec4(color, vAlpha * soft);
      }`,
  });
  const ribbon = new THREE.Mesh(geometry, material);
  ribbon.frustumCulled = false;
  return ribbon;
}
