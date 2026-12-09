import * as THREE from "three";
import { spiralPoint } from "./targets.js";

// Each sample remembers when the snow crystal passed it. Fine flecks linger
// behind the short, brighter core before fading into the background.
export function makeSparkWake() {
  const positions = [], born = [], flecks = [];
  for (let i = 0; i <= 1440; i++) {
    const t = i / 1440;
    const [x, y, z] = spiralPoint(t);
    positions.push(x, y, z);
    born.push(t);
    flecks.push(0);
    if (i % 13 === 0) {
      positions.push(x + .047 * Math.sin(i * 13), y - .04 + .03 * Math.sin(i), z + .04 * Math.cos(i));
      born.push(t);
      flecks.push(1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("birth", new THREE.Float32BufferAttribute(born, 1));
  geometry.setAttribute("fleck", new THREE.Float32BufferAttribute(flecks, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { head: { value: -1 }, pixelScale: { value: 1 } },
    vertexShader: `
      attribute float birth, fleck;
      uniform float head, pixelScale;
      varying float alpha;
      void main() {
        float age = head - birth;
        float life = 1.0 - smoothstep(0.0, mix(.061, .11, fleck), age);
        alpha = step(0.0, age) * life * mix(.62, .45, fleck);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(1.0, pixelScale * (.012 + .040 * life) / -mv.z);
      }`,
    fragmentShader: `
      varying float alpha;
      void main() {
        float glow = 1.0 - smoothstep(0.0, .5, length(gl_PointCoord - .5));
        gl_FragColor = vec4(.90, .93, .98, alpha * glow);
      }`,
  });
  return new THREE.Points(geometry, material);
}
