import test from "node:test";
import assert from "node:assert/strict";
import { classifyGesture, normalizedPinch, palmCenter } from "../src/gesture/gestureMath.js";

function hand() {
  return Array.from({ length: 21 }, (_, index) => ({ x: index / 40, y: index / 50, z: 0 }));
}

test("canned gestures map to experience actions", () => {
  const landmarks = hand();
  landmarks[4] = { x: 0, y: 0 };
  landmarks[8] = { x: 1, y: 1 };
  assert.equal(classifyGesture("Closed_Fist", landmarks), "assemble");
  assert.equal(classifyGesture("Open_Palm", landmarks), "scatter");
  assert.equal(classifyGesture("Victory", landmarks), "tracking");
  assert.equal(classifyGesture("Thumb_Up", landmarks), "light");
});

test("a normalized thumb-index pinch takes priority", () => {
  const landmarks = hand();
  landmarks[0] = { x: 0, y: 0 };
  landmarks[9] = { x: 1, y: 0 };
  landmarks[4] = { x: 0.25, y: 0.2 };
  landmarks[8] = { x: 0.27, y: 0.2 };
  assert.ok(normalizedPinch(landmarks) < 0.34);
  assert.equal(classifyGesture("Open_Palm", landmarks), "pinch");
});

test("palm center averages stable palm landmarks", () => {
  const landmarks = hand();
  const center = palmCenter(landmarks);
  assert.ok(Math.abs(center.x - (0 + 5 + 9 + 13 + 17) / 40 / 5) < Number.EPSILON * 2);
  assert.ok(Math.abs(center.y - (0 + 5 + 9 + 13 + 17) / 50 / 5) < Number.EPSILON * 2);
});
