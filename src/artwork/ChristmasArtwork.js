import * as THREE from "three";
import { createArtworkData, MODES } from "./targets.js";

const PARTICLE_COUNT = matchMedia("(pointer: coarse)").matches ? 2400 : 4200;

function makeGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(32, 32, 1, 32, 32, 30);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.16, "rgba(255,246,205,.9)");
  gradient.addColorStop(0.45, "rgba(198,231,210,.26)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function makeStar() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? 0.22 : 0.085;
    const angle = i * Math.PI / 5 - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape);
  const material = new THREE.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  const star = new THREE.Mesh(geometry, material);
  star.position.y = 3.05;
  return star;
}

export class ChristmasArtwork {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x06100e, 0.075);
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    this.camera.position.set(0, 0.15, 9.4);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.append(this.renderer.domElement);

    this.data = createArtworkData(PARTICLE_COUNT);
    this.positions = new Float32Array(this.data.targets[0]);
    this.currentColors = new Float32Array(this.data.colors[0]);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(this.currentColors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.105,
      map: makeGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    this.group = new THREE.Group();
    this.points = new THREE.Points(this.geometry, this.material);
    this.star = makeStar();
    this.group.add(this.points, this.star);
    this.scene.add(this.group);
    this.addSnow();

    this.mode = 0;
    this.form = "assembled";
    this.focus = 0;
    this.lightBoost = 0;
    this.pointerRotation = new THREE.Vector2();
    this.rotationTarget = new THREE.Vector2();
    this.clock = new THREE.Clock();
    this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.bindPointer();
    this.resize();
    this.animate();
  }

  addSnow() {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ color: 0xd8eee4, size: 0.035, transparent: true, opacity: 0.4, depthWrite: false });
    this.snow = new THREE.Points(geometry, material);
    this.scene.add(this.snow);
  }

  bindPointer() {
    const canvas = this.renderer.domElement;
    let dragging = false;
    let previous = { x: 0, y: 0 };
    canvas.addEventListener("pointerdown", (event) => {
      dragging = true;
      previous = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (dragging) {
        this.rotationTarget.y += (event.clientX - previous.x) * 0.006;
        this.rotationTarget.x += (event.clientY - previous.y) * 0.003;
        previous = { x: event.clientX, y: event.clientY };
      } else {
        this.pointerRotation.set((event.clientY / innerHeight - 0.5) * 0.28, (event.clientX / innerWidth - 0.5) * 0.4);
      }
    });
    canvas.addEventListener("pointerup", () => { dragging = false; });
    canvas.addEventListener("pointercancel", () => { dragging = false; });
    canvas.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.focus = THREE.MathUtils.clamp(this.focus - event.deltaY * 0.0012, 0, 1);
    }, { passive: false });
  }

  setMode(mode) {
    this.mode = (mode + MODES.length) % MODES.length;
    this.star.visible = this.form === "assembled";
    return MODES[this.mode];
  }

  setForm(form) {
    this.form = form;
    this.star.visible = form === "assembled";
  }

  setFocus(value) { this.focus = THREE.MathUtils.clamp(value, 0, 1); }
  setLight(enabled) { this.lightBoost = enabled ? 1 : 0; }
  setHandRotation(x, y) {
    this.rotationTarget.y = (0.5 - x) * 1.35;
    this.rotationTarget.x = (y - 0.5) * 0.5;
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.position.z = this.camera.aspect < 0.72 ? 15.8 : this.camera.aspect < 1 ? 11.8 : 9.4;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  updateParticles(delta) {
    const destination = this.form === "scattered" ? this.data.scatter : this.data.targets[this.mode];
    const colorDestination = this.data.colors[this.mode];
    const positionEase = 1 - Math.exp(-delta * (this.reducedMotion ? 18 : 3.8));
    const colorEase = 1 - Math.exp(-delta * 2.8);
    const focusScale = 1 - this.focus * 0.24;

    for (let i = 0; i < this.positions.length; i += 3) {
      const scale = this.form === "assembled" ? focusScale : 1;
      this.positions[i] += (destination[i] * scale - this.positions[i]) * positionEase;
      this.positions[i + 1] += (destination[i + 1] * scale - this.positions[i + 1]) * positionEase;
      this.positions[i + 2] += (destination[i + 2] * scale - this.positions[i + 2]) * positionEase;
      this.currentColors[i] += (colorDestination[i] - this.currentColors[i]) * colorEase;
      this.currentColors[i + 1] += (colorDestination[i + 1] - this.currentColors[i + 1]) * colorEase;
      this.currentColors[i + 2] += (colorDestination[i + 2] - this.currentColors[i + 2]) * colorEase;
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }

  animate = () => {
    this.animationFrame = requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;
    this.updateParticles(delta);
    const idle = this.reducedMotion ? 0 : elapsed * 0.055;
    this.group.rotation.y += (this.rotationTarget.y + this.pointerRotation.y + idle - this.group.rotation.y) * 0.035;
    this.group.rotation.x += (this.rotationTarget.x + this.pointerRotation.x - this.group.rotation.x) * 0.035;
    this.group.scale.setScalar(1 + this.focus * 0.22);
    this.material.size = 0.105 + this.lightBoost * 0.035 + Math.sin(elapsed * 1.8) * 0.004;
    this.material.opacity = 0.82 + this.lightBoost * 0.18;
    this.star.material.opacity = 0.72 + this.lightBoost * 0.28 + Math.sin(elapsed * 2.4) * 0.08;
    this.star.scale.setScalar(1 + this.lightBoost * 0.3 + Math.sin(elapsed * 1.7) * 0.05);
    this.snow.rotation.y += delta * 0.012;
    this.snow.position.y = Math.sin(elapsed * 0.09) * 0.5;
    this.renderer.render(this.scene, this.camera);
  };

  destroy() {
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver.disconnect();
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
