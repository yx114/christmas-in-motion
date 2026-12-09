import * as THREE from "three";
import { makeOrnaments } from "./ornaments.js";
import { makeSparkWake } from "./sparkWake.js";
import { releasePoint, createArtworkData, entrancePose, fractionBelowHeight, spiralPoint, ENTRANCE_END } from "./targets.js";

const PARTICLE_COUNT = matchMedia("(pointer: coarse)").matches ? 3300 : 6200;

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

function makeSnowSpark() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const halo = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
  halo.addColorStop(0, "#ffffff");
  halo.addColorStop(.1, "#f2f5fb");
  halo.addColorStop(.26, "rgba(226,235,248,.48)");
  halo.addColorStop(1, "rgba(226,235,248,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 128, 128);
  ctx.translate(64, 64);
  ctx.strokeStyle = "#f3f5fa";
  ctx.lineWidth = 1.6;
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -42);
    for (const joint of [15, 25]) {
      ctx.moveTo(-6, -joint - 6); ctx.lineTo(0, -joint); ctx.lineTo(6, -joint - 6);
    }
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, color: SILVER, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
  }));
}

const TRAIL_SEGMENTS = 720;
const SILVER = 0xe4ebf6;
const SCATTER_PALETTES = [
  [[.29, .024, .105], [1, .43, .66]],   // rose
  [[.08, .14, .38], [.54, .81, 1]],      // glacier blue
  [[.17, .07, .32], [.80, .61, 1]],      // lilac
  [[.025, .21, .13], [.51, .90, .67]],   // spruce
];

export class ChristmasArtwork {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a142a, 0.032);
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    this.camera.position.set(0, 0.15, 9.4);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.append(this.renderer.domElement);

    this.data = createArtworkData(PARTICLE_COUNT);
    this.positions = new Float32Array(this.data.tree);
    this.currentColors = new Float32Array(this.data.colors);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(this.currentColors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.105,
      map: makeGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: .72,
      depthWrite: false,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
    });

    this.group = new THREE.Group();
    this.points = new THREE.Points(this.geometry, this.material);
    this.group.add(this.points);
    this.ornaments = makeOrnaments();
    this.group.add(...this.ornaments.map(item => item.model));
    this.scene.add(new THREE.HemisphereLight(0xf5f6ff, 0x697785, 1.8));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(-3, 5, 6);
    this.scene.add(key);
    this.scene.add(this.group);
    this.spark = makeSnowSpark();
    const path = Array.from({ length: TRAIL_SEGMENTS + 1 }, (_, i) =>
      new THREE.Vector3(...spiralPoint(i / TRAIL_SEGMENTS)));
    this.trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),
      new THREE.LineBasicMaterial({ color: SILVER, transparent: true, opacity: .12 }));
    this.wake = makeSparkWake();
    this.group.add(this.spark, this.trail, this.wake);
    this.ripple = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 100),
      new THREE.MeshBasicMaterial({ color: 0xc4eaff, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    this.ripple.rotation.x = -Math.PI / 2;
    this.ripple.position.y = -2.68;
    this.scene.add(this.ripple);
    this.paletteIndex = -1;
    this.releaseTargets = new Float32Array(this.data.tree);
    this.idleAngle = 0;
    this.spread = 0;
    this.tintColors = new Float32Array(this.data.colors);
    this.addSnow();

    this.arrived = false;
    this.points.frustumCulled = false;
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
  }

  start() {
    this.clock.start();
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

  setForm(form) {
    if (this.form === form) return;
    this.form = form;
    if (form === "scattered") {
      // Keep the same path if the visitor reverses an unfinished return.
      if (this.spread < .015) this.prepareRelease();
      this.paletteIndex = (this.paletteIndex + 1) % SCATTER_PALETTES.length;
      this.changePalette(SCATTER_PALETTES[this.paletteIndex]);
    }
  }

  prepareRelease() {
    const rotation = this.group.quaternion;
    const inverse = rotation.clone().invert();
    const view = new THREE.Vector3();
    const halfHeight = this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / this.group.scale.x;
    const width = halfHeight * this.camera.aspect;
    const {tree, releaseSeeds: seeds} = this.data;
    const project = (reach, lift, depth) => {
      view.applyQuaternion(rotation);
      view.fromArray(releasePoint(view.x, view.y, view.z, width, halfHeight, reach, lift, depth)).applyQuaternion(inverse);
    };
    for (let i = 0; i < tree.length; i += 3) {
      view.fromArray(tree, i);
      project(seeds[i], seeds[i + 1], seeds[i + 2]);
      view.toArray(this.releaseTargets, i);
    }
    for (const {home, away, angle} of this.ornaments) {
      view.copy(home);
      project(.40 + .47 * (.5 + .5 * Math.sin(angle * 3.2)),
        .50 + .44 * Math.cos(angle * 2.1), .5 + .5 * Math.sin(angle));
      away.copy(view);
    }
  }

  changePalette([dark, bright]) {
    for (let i = 0; i < this.tintColors.length; i += 3) {
      const light = this.data.colors[i + 1];
      for (let channel = 0; channel < 3; channel++) {
        this.tintColors[i + channel] = dark[channel] + (bright[channel] - dark[channel]) * light;
      }
    }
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
    const halfHeight = this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.wake.material.uniforms.pixelScale.value = height * this.renderer.getPixelRatio() * this.camera.position.z / (2 * halfHeight);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.form === "scattered") this.prepareRelease();
  }

  updateParticles(delta) {
    const targetSpread = this.form === "scattered" ? 1 : 0;
    this.spread = THREE.MathUtils.damp(this.spread, targetSpread, this.reducedMotion ? 18 : 1.85, delta);
    const { tree } = this.data;
    const scatter = this.releaseTargets;
    const progress = this.spread ** 1.28;
    const colorEase = 1 - Math.exp(-delta * 1.05);
    for (let i = 0; i < tree.length; i += 3) {
      this.positions[i] = THREE.MathUtils.lerp(tree[i], scatter[i], progress);
      this.positions[i + 1] = THREE.MathUtils.lerp(tree[i + 1], scatter[i + 1], progress);
      this.positions[i + 2] = THREE.MathUtils.lerp(tree[i + 2], scatter[i + 2], progress);
      for (let j = i; j < i + 3; j++) {
        this.currentColors[j] += (this.tintColors[j] - this.currentColors[j]) * colorEase;
      }
    }
    for (const { model, home, away, angle } of this.ornaments) {
      const lead = 1 - (1 - this.spread) ** 1.4;
      model.position.lerpVectors(home, away, lead);
      model.position.y += .30 * Math.sin(Math.PI * lead);
      model.rotation.z = Math.sin(angle) * (.13 + .52 * this.spread);
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }

  drawEntrance(pose, seconds) {
    const { x, y, z, form } = pose;
    this.spark.position.set(x, y, z);
    this.spark.scale.setScalar(.16 + .12 * Math.min(seconds / .34, 1));
    this.spark.material.rotation = seconds * .55;
    for (const {model, height} of this.ornaments) {
      const growth = THREE.MathUtils.smoothstep(form, height, height + .065);
      model.visible = growth > 0;
      model.scale.setScalar(growth);
    }
    this.trail.geometry.setDrawRange(0, Math.floor(form * TRAIL_SEGMENTS) + 1);
    // Particles are ordered from roots to tip. Branches fill in just behind the light.
    const grown = Math.max(0, (form - .045) / .955);
    this.geometry.setDrawRange(0, Math.floor(fractionBelowHeight(grown) * PARTICLE_COUNT));
    const wave = (seconds - .34) / 1.6;
    this.ripple.visible = wave >= 0 && wave < 1;
    if (this.ripple.visible) {
      this.ripple.scale.setScalar(.08 + wave * 2.65);
      this.ripple.material.opacity = .62 * (1 - wave) ** 2;
    }
  }

  animate = () => {
    this.animationFrame = requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;
    this.wake.visible = !this.reducedMotion && elapsed >= 1.05 && elapsed < ENTRANCE_END + .8;
    this.wake.material.uniforms.head.value = (elapsed - 1.05) / (ENTRANCE_END - 1.05);
    if (!this.arrived) {
      const seconds = this.reducedMotion ? ENTRANCE_END + 1 : elapsed;
      const halfWidth = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z * this.camera.aspect;
      const pose = entrancePose(seconds, halfWidth);
      this.drawEntrance(pose, seconds);
      if (pose.form === 1) {
        this.arrived = true;
        this.container.parentElement.classList.add("arrived");
      }
    } else {
      this.updateParticles(delta);
      const trailTarget = this.form === "scattered" ? 0 : .12;
      this.trail.material.opacity = THREE.MathUtils.damp(this.trail.material.opacity, trailTarget, 4, delta);
      this.spark.material.opacity = 1 - this.spread;
    }
    // Turn the branches and drawn trail together as the silver tip climbs.
    if (!this.reducedMotion && elapsed > 1.05 && this.form === "assembled") {
      this.idleAngle += delta * (this.arrived ? .055 : .32) * (1 - this.spread);
    }
    this.group.rotation.y += (this.rotationTarget.y + this.pointerRotation.y + this.idleAngle - this.group.rotation.y) * 0.035;
    this.group.rotation.x += (this.rotationTarget.x + this.pointerRotation.x - this.group.rotation.x) * 0.035;
    this.group.scale.setScalar(1 + this.focus * 0.22);
    this.material.size = .116 + this.lightBoost * .012 - this.spread * .009;
    this.material.opacity = .72 + this.lightBoost * .08 - this.spread * .06;
    this.snow.rotation.y += delta * 0.012;
    this.snow.position.y = Math.sin(elapsed * 0.09) * 0.5;
    this.renderer.render(this.scene, this.camera);
  };

  destroy() {
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver.disconnect();
    this.geometry.dispose();
    this.material.dispose();
    this.spark.material.map.dispose();
    this.spark.material.dispose();
    for (const effect of [this.trail, this.ripple, this.wake]) {
      effect.geometry.dispose();
      effect.material.dispose();
    }
    const geometries = new Set(), materials = new Set();
    for (const { model } of this.ornaments) model.traverse(child => {
      if (child.geometry) geometries.add(child.geometry);
      if (child.material) materials.add(child.material);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    this.renderer.dispose();
  }
}
