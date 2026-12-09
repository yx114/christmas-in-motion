import { classifyGesture, normalizedPinch, palmCenter } from "./gestureMath.js";

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

export class GestureController extends EventTarget {
  constructor(video) {
    super();
    this.video = video;
    this.active = false;
    this.busy = false;
    this.lastVideoTime = -1;
    this.lastInference = 0;
    this.lastAction = new Map();
    this.boundLoop = (time) => this.loop(time);
  }

  emit(type, detail = {}) { this.dispatchEvent(new CustomEvent(type, { detail })); }

  async initialize() {
    if (this.recognizer) return;
    this.emit("status", { text: "Loading private hand tracking…", phase: "loading" });
    const { FilesetResolver, GestureRecognizer } = await import("@mediapipe/tasks-vision");
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm",
    );
    this.recognizer = await GestureRecognizer.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 1,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    });
  }

  async start() {
    if (this.active || this.busy) return;
    this.busy = true;
    try {
      await this.initialize();
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      this.video.srcObject = this.stream;
      await this.video.play();
      this.active = true;
      this.emit("status", { text: "Camera active · show one hand", phase: "active" });
      requestAnimationFrame(this.boundLoop);
    } catch (error) {
      this.emit("error", { message: this.friendlyError(error), error });
      this.stop();
      throw error;
    } finally {
      this.busy = false;
    }
  }

  friendlyError(error) {
    if (!window.isSecureContext) return "Camera gestures need HTTPS or localhost. Pointer controls still work.";
    if (error?.name === "NotAllowedError") return "Camera permission was declined. Pointer controls remain active.";
    if (error?.name === "NotFoundError") return "No camera was found. Pointer controls remain active.";
    return "Gesture control could not start. Pointer controls remain active.";
  }

  stop() {
    this.active = false;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.emit("status", { text: "Camera off · pointer controls active", phase: "idle" });
  }

  canTrigger(action, now, cooldown = 900) {
    const last = this.lastAction.get(action) ?? -Infinity;
    if (now - last < cooldown) return false;
    this.lastAction.set(action, now);
    return true;
  }

  loop(time) {
    if (!this.active) return;
    if (time - this.lastInference > 80 && this.video.currentTime !== this.lastVideoTime) {
      this.lastInference = time;
      this.lastVideoTime = this.video.currentTime;
      const result = this.recognizer.recognizeForVideo(this.video, performance.now());
      this.process(result, time);
    }
    requestAnimationFrame(this.boundLoop);
  }

  process(result, now) {
    const landmarks = result.landmarks?.[0];
    if (!landmarks) {
      this.emit("tracking", { present: false });
      return;
    }
    const canned = result.gestures?.[0]?.[0];
    const confidence = canned?.score ?? 0;
    const action = classifyGesture(confidence > 0.58 ? canned.categoryName : "", landmarks);
    const center = palmCenter(landmarks);
    this.emit("tracking", { present: true, center, action, confidence });

    if (action === "pinch") {
      const amount = Math.max(0, Math.min(1, 1 - normalizedPinch(landmarks) / 0.34));
      this.emit("focus", { amount });
    } else if (["assemble", "scatter"].includes(action) && this.canTrigger(action, now, 480)) {
      this.emit("action", { action });
    } else if (["next", "light"].includes(action) && this.canTrigger(action, now, 1500)) {
      this.emit("action", { action });
    }
  }
}
