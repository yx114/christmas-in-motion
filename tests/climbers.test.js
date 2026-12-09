import test from "node:test";
import assert from "node:assert/strict";
import { CLIMB, BALL_GAP, launchTime } from "../src/artwork/climbers.js";
import { spiralPoint } from "../src/artwork/targets.js";

test("balls start at a steady gap, the same from the first to the last", () => {
  assert.equal(launchTime(0), CLIMB.FIRST_LAUNCH);
  for (let i = 1; i < 10; i++) {
    assert.ok(Math.abs(launchTime(i) - launchTime(i - 1) - BALL_GAP) < 1e-9);
  }
});

test("balls are whole turns apart, so they line up one above another", () => {
  const time = launchTime(3) + 1.7;
  const angles = [0, 1, 2, 3].map(i => {
    const [x, , z] = spiralPoint((time - launchTime(i)) / CLIMB.SECONDS);
    return Math.atan2(z, x);
  }).filter((_, i) => (time - launchTime(i)) / CLIMB.SECONDS <= 1);
  for (const angle of angles) assert.ok(Math.abs(Math.sin(angle - angles[0])) < 1e-6);
});
