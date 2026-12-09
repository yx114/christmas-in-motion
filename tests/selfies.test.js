import test from "node:test";
import assert from "node:assert/strict";
import { FACE_BALLS, faceSpot, popScale } from "../src/artwork/faceBalls.js";
import { squareCrop } from "../src/selfies/selfieCapture.js";

test("there is a spot on the tree for every face ball", () => {
  assert.ok(FACE_BALLS.SPOTS >= FACE_BALLS.MAX_SELFIES * FACE_BALLS.PER_SELFIE);
});

test("face balls hang along several turns of the spiral, spread apart", () => {
  const spots = Array.from({ length: FACE_BALLS.SPOTS }, (_, i) => faceSpot(i));
  for (const { home, height } of spots) {
    assert.ok(height > 0 && height < 1);
    assert.ok(home.y > -2.7 && home.y < 2.8);
    assert.ok(Math.hypot(home.x, home.z) <= 2.4);
  }
  const turns = new Set(spots.slice(0, FACE_BALLS.PER_SELFIE).map(({ height }) => Math.floor(height * 5)));
  assert.ok(turns.size >= 3, "even one photo shows on several turns");
  const first = spots.slice(0, FACE_BALLS.PER_SELFIE);
  for (let a = 0; a < first.length; a++) for (let b = a + 1; b < first.length; b++) {
    assert.ok(first[a].home.distanceTo(first[b].home) > .4, "one person's balls should not clump");
  }
});

test("face balls pop in and settle at full size", () => {
  assert.equal(popScale(0), 0);
  assert.equal(popScale(1), 1);
  assert.ok(popScale(.7) > 1, "a little overshoot");
});

test("photos are cropped to the centre square", () => {
  assert.deepEqual(squareCrop(1280, 720), { x: 280, y: 0, size: 720 });
  assert.deepEqual(squareCrop(600, 800), { x: 0, y: 100, size: 600 });
});
