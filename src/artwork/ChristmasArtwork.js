import * as THREE from "three";
import { makeOrnaments } from "./ornaments.js";
import { FACE_BALLS, makeFaceMaterial, makeFaceBall, faceBallScale, faceSpot, popScale } from "./faceBalls.js";
import { makeSparkWake, WAKE } from "./sparkWake.js";
import { makeGroundWaves, addRipple, RIPPLES } from "./groundWaves.js";
import { makeStarRays, STAR_RAYS } from "./starRays.js";
import { CLIMB, launchTime } from "./climbers.js";
import { globePoint, GLOBE, createArtworkData, entrancePose, fractionBelowHeight, spiralPoint, ENTRANCE_END } from "./targets.js";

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

const SILVER = 0xe4ebf6;
const TREE_SPIN = .08; // how fast the tree turns (radians per second), the same from start to finish
const SCATTER_PALETTES = [
  [[.29, .024, .105], [1, .43, .66]],   // rose
  [[.08, .14, .38], [.54, .81, 1]],      // glacier blue
  [[.17, .07, .32], [.80, .61, 1]],      // lilac
  [[.025, .21, .13], [.51, .90, .67]],   // spruce
];

// How each keepsake moves when released. lift = height of the arc,
// spin = turns around its own axis, tumble = forward roll (radians),
// floatSpeed = how fast it bobs while floating.
const ORNAMENT_STYLES = {
  bauble: { lift: .55, spin: .15, tumble: .15, floatSpeed: 1.3 },
  candy: { lift: .45, spin: .75, tumble: .30, floatSpeed: 1.7 },
  present: { lift: .28, spin: .20, tumble: .55, floatSpeed: 0.9 },
  face: { lift: .50, spin: 0, tumble: 0, floatSpeed: 1.1 },
};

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
    this.onArrive = null;       // called once when the tree has finished building
    this.people = [];           // one entry per selfie: { material, balls }, oldest first
    this.freeSpots = [];        // spots given back when the oldest selfie leaves
    this.nextSpot = 0;
    this.scene.add(new THREE.HemisphereLight(0xf5f6ff, 0x697785, 1.8));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(-3, 5, 6);
    this.scene.add(key);
    this.scene.add(this.group);
    this.spark = makeSnowSpark();
    this.wake = makeSparkWake();
    // Balls that follow the snow crystal up the spiral (they reuse its look).
    this.followers = Array.from({ length: WAKE.MAX_BALLS - 1 }, () => {
      const ball = new THREE.Sprite(this.spark.material.clone());
      ball.visible = false;
      return ball;
    });
    this.climbs = [];
    this.nextClimb = 1;
    this.rays = makeStarRays();
    this.rays.position.set(...spiralPoint(1));
    this.raysIn = 0;
    this.group.add(this.wake, this.rays, this.spark, ...this.followers);
    this.groundWaves = makeGroundWaves(-2.68);
    this.scene.add(this.groundWaves);
    this.landed = false;
    this.now = 0;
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

  // Snow-globe targets: a round cloud around the tree, sized to the view.
  globeRadius() {
    const halfHeight = this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / this.group.scale.x;
    return halfHeight * GLOBE.FILL;
  }

  prepareRelease() {
    const radius = this.globeRadius();
    const { tree, releaseSeeds: seeds } = this.data;
    for (let i = 0; i < tree.length; i += 3) {
      this.releaseTargets.set(globePoint(tree[i], tree[i + 1], tree[i + 2], radius,
        seeds[i], seeds[i + 1], seeds[i + 2]), i);
    }
    for (const item of this.ornaments) this.setAway(item, radius);
  }

  // Where one keepsake floats inside the snow globe.
  setAway({ home, away, angle }, radius = this.globeRadius()) {
    away.set(...globePoint(home.x, home.y, home.z, radius,
      .35 + .6 * (.5 + .5 * Math.sin(angle * 3.2)),
      .5 + .42 * Math.cos(angle * 2.1),
      (angle / (Math.PI * 2)) % 1));
  }

  // Add a selfie (an image address) to the tree as several small face balls
  // that pop out one by one. Past FACE_BALLS.MAX_SELFIES, the oldest selfie's balls leave
  // and their spots are reused.
  async addFaces(url) {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url;
    await image.decode();
    if (this.people.length >= FACE_BALLS.MAX_SELFIES) this.removePerson(this.people[0]);
    const material = makeFaceMaterial(image);
    const balls = [];
    for (let i = 0; i < FACE_BALLS.PER_SELFIE; i++) {
      const spot = this.freeSpots.shift() ?? this.nextSpot++;
      const ball = { ...faceSpot(spot), spot, kind: "face", away: new THREE.Vector3(),
        model: makeFaceBall(material), bornAt: this.now + i * FACE_BALLS.POP_GAP };
      ball.model.position.copy(ball.home);
      this.setAway(ball);
      this.group.add(ball.model);
      this.ornaments.push(ball);
      balls.push(ball);
    }
    this.people.push({ material, balls });
  }

  removePerson(person) {
    for (const ball of person.balls) {
      this.group.remove(ball.model);
      this.ornaments.splice(this.ornaments.indexOf(ball), 1);
      this.freeSpots.push(ball.spot);
    }
    person.material.map.dispose();
    person.material.dispose();
    this.people.splice(this.people.indexOf(person), 1);
  }

  // Face balls pop in one by one and grow with the tree.
  updateFaces() {
    for (const { balls } of this.people) {
      for (const ball of balls) {
        const pop = this.reducedMotion ? 1 : popScale((this.now - ball.bornAt) / .6);
        const size = (this.arrived ? 1 : ball.growth ?? 0) * pop;
        ball.model.visible = size > 0;
        faceBallScale(ball.model, size);
      }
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
    this.wake.material.uniforms.resolution.value.set(width, Math.max(height, 1));
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.form === "scattered") this.prepareRelease();
  }

  updateParticles(delta, elapsed) {
    const targetSpread = this.form === "scattered" ? 1 : 0;
    this.spread = THREE.MathUtils.damp(this.spread, targetSpread, this.reducedMotion ? 18 : 1.85, delta);
    const { tree } = this.data;
    const scatter = this.releaseTargets;
    const progress = this.spread ** 1.28;
    const colorEase = 1 - Math.exp(-delta * 1.05);
    for (let i = 0; i < tree.length; i += 3) {
      this.positions[i] = THREE.MathUtils.lerp(tree[i], scatter[i], progress);
      this.positions[i + 1] = THREE.MathUtils.lerp(tree[i + 1], scatter[i + 1], progress)
        + (this.reducedMotion ? 0 : .06 * Math.sin(elapsed * .5 + i * .37) * progress);
      this.positions[i + 2] = THREE.MathUtils.lerp(tree[i + 2], scatter[i + 2], progress);
      for (let j = i; j < i + 3; j++) {
        this.currentColors[j] += (this.tintColors[j] - this.currentColors[j]) * colorEase;
      }
    }
    this.updateOrnaments(elapsed);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }

  // Each keepsake is plucked from its own branch: a short wait (higher ones
  // leave first), a small dip, then a lift along an arc. Baubles swing like
  // pendulums, candy canes spin, presents tumble slowly because they are
  // heavier. While scattered they keep floating gently.
  updateOrnaments(elapsed) {
    const calm = this.reducedMotion ? 0 : 1;
    for (const { model, kind, home, away, height, angle } of this.ornaments) {
      const style = ORNAMENT_STYLES[kind];
      const wait = (1 - height) * .28 + (.5 + .5 * Math.sin(angle * 5.1)) * .06;
      const local = THREE.MathUtils.clamp((this.spread - wait) / (1 - wait), 0, 1);
      const travel = THREE.MathUtils.smootherstep(local, 0, 1);
      const dip = Math.sin(Math.PI * Math.min(1, local / .2)) * (local < .2 ? 1 : 0);
      const arc = Math.sin(Math.PI * travel);
      const float = Math.sin(elapsed * style.floatSpeed + angle * 3) * .05 * travel * calm;
      model.position.lerpVectors(home, away, travel);
      model.position.y += style.lift * arc - .06 * dip * calm + float;
      const swing = Math.sin(elapsed * 2.1 + angle) * (.12 + .25 * arc) * travel * calm;
      if (kind !== "face") model.rotation.set(
        .10 + style.tumble * travel + style.tumble * .3 * Math.sin(elapsed * .7 + angle) * travel * calm,
        angle + style.spin * travel * Math.PI * 2,
        .13 * Math.sin(angle) + (kind === "bauble" ? swing : .1 * swing),
      );
    }
  }

  ripple(size) {
    if (!this.reducedMotion) addRipple(this.groundWaves, this.now, size);
  }

  // Launch, move and retire the balls that follow the snow crystal.
  updateClimbers(elapsed) {
    const canLaunch = !this.reducedMotion && this.form === "assembled" && this.spread < .02;
    while (elapsed >= launchTime(this.nextClimb)) {
      const launch = launchTime(this.nextClimb);
      const ball = this.followers.find(item => !item.visible);
      if (canLaunch && ball && elapsed - launch < .5) {
        ball.visible = true;
        this.climbs.push({ index: this.nextClimb, launch, ball, arrivedAt: null });
        this.ripple(RIPPLES.launch);
      }
      this.nextClimb++;
    }
    const tailEnd = 1 + WAKE.TAIL_LENGTH * 6;
    const heads = this.wake.material.uniforms.heads.value;
    heads.fill(-10);
    const firstHead = (elapsed - CLIMB.FIRST_LAUNCH) / CLIMB.SECONDS;
    if (!this.reducedMotion && firstHead >= 0 && firstHead < tailEnd) heads[0] = firstHead;
    let slot = 1;
    for (const climb of this.climbs) {
      const progress = (elapsed - climb.launch) / CLIMB.SECONDS;
      if (progress >= 1 && climb.arrivedAt === null) {
        climb.arrivedAt = elapsed;
      }
      const { ball } = climb;
      ball.position.set(...spiralPoint(Math.min(progress, 1)));
      ball.scale.setScalar(.28 * THREE.MathUtils.smoothstep(progress, 0, .03));
      ball.material.rotation = elapsed * .55;
      const merge = climb.arrivedAt === null ? 1 : Math.max(0, 1 - (elapsed - climb.arrivedAt) / .35);
      ball.material.opacity = merge * (1 - this.spread);
      if (slot < heads.length) heads[slot++] = progress;
    }
    this.climbs = this.climbs.filter(climb => {
      const finished = (elapsed - climb.launch) / CLIMB.SECONDS > tailEnd;
      if (finished) climb.ball.visible = false;
      return !finished;
    });
  }

  updateStarRays(delta) {
    this.raysIn = THREE.MathUtils.damp(this.raysIn, this.arrived ? 1 : 0, 3, delta);
    if (!this.reducedMotion) this.rays.material.rotation += delta * STAR_RAYS.TURN_SPEED;
    this.rays.material.opacity = this.raysIn * (1 - this.spread) * STAR_RAYS.BRIGHTNESS;
  }

  drawEntrance(pose, seconds) {
    const { x, y, z, form } = pose;
    this.spark.position.set(x, y, z);
    this.spark.scale.setScalar(.16 + .12 * Math.min(seconds / .34, 1));
    this.spark.material.rotation = seconds * .55;
    for (const item of this.ornaments) {
      const growth = THREE.MathUtils.smoothstep(form, item.height, item.height + .065);
      item.growth = growth;
      if (item.kind === "face") continue; // sized in updateFaces()
      item.model.visible = growth > 0;
      item.model.scale.setScalar(growth);
    }
    this.wake.material.uniforms.built.value = form;
    // Particles are ordered from roots to tip. Branches fill in just behind the light.
    const grown = Math.max(0, (form - .045) / .955);
    this.geometry.setDrawRange(0, Math.floor(fractionBelowHeight(grown) * PARTICLE_COUNT));
    if (seconds >= .34 && !this.landed) {
      this.landed = true;
      this.ripple(RIPPLES.landing);
    }
  }

  animate = () => {
    this.animationFrame = requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;
    this.now = elapsed;
    if (!this.arrived) {
      const seconds = this.reducedMotion ? ENTRANCE_END + 1 : elapsed;
      const halfWidth = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z * this.camera.aspect;
      const pose = entrancePose(seconds, halfWidth);
      this.drawEntrance(pose, seconds);
      if (pose.form === 1) {
        this.arrived = true;
        this.ripple(RIPPLES.finale);
        this.container.parentElement.classList.add("arrived");
        this.onArrive?.();
      }
    } else {
      this.updateParticles(delta, elapsed);
      this.wake.material.uniforms.built.value = 1;
      this.spark.material.opacity = 1 - this.spread;
    }
    const wake = this.wake.material.uniforms;
    wake.fade.value = THREE.MathUtils.damp(wake.fade.value, this.form === "scattered" ? 0 : 1, 4, delta);
    this.updateClimbers(elapsed);
    this.updateStarRays(delta);
    // The tree turns at one calm, steady speed, while building and after.
    if (!this.reducedMotion && elapsed > 1.05 && this.form === "assembled") {
      this.idleAngle += delta * TREE_SPIN * (1 - this.spread);
    } else if (!this.reducedMotion && this.form === "scattered") {
      this.idleAngle += delta * .03 * this.spread; // the snow globe drifts slowly
    }
    this.group.rotation.y += (this.rotationTarget.y + this.pointerRotation.y + this.idleAngle - this.group.rotation.y) * 0.035;
    this.group.rotation.x += (this.rotationTarget.x + this.pointerRotation.x - this.group.rotation.x) * 0.035;
    this.group.scale.setScalar(1 + this.focus * 0.22);
    this.updateFaces();
    this.material.size = .116 + this.lightBoost * .012 - this.spread * .009;
    this.material.opacity = .72 + this.lightBoost * .08 - this.spread * .06;
    // Ground ripples (started by ripple()); quieter while scattered.
    const waves = this.groundWaves.material.uniforms;
    waves.time.value = elapsed;
    waves.strength.value = 1 - this.spread;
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
    for (const ball of this.followers) ball.material.dispose();
    this.rays.material.map.dispose();
    this.rays.material.dispose();
    for (const effect of [this.wake, this.groundWaves]) {
      effect.geometry.dispose();
      effect.material.dispose();
    }
    const geometries = new Set(), materials = new Set();
    for (const person of [...this.people]) this.removePerson(person);
    for (const { model } of this.ornaments) model.traverse(child => {
      if (child.geometry) geometries.add(child.geometry);
      if (child.material) materials.add(child.material);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    this.renderer.dispose();
  }
}
