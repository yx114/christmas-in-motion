import test from "node:test";
import assert from "node:assert/strict";
import { createArtworkData, MODES } from "../src/artwork/targets.js";

test("creates three complete, finite, deterministic artwork targets", () => {
  const count = 128;
  const first = createArtworkData(count, 42);
  const second = createArtworkData(count, 42);
  assert.equal(MODES.length, 3);
  assert.equal(first.targets.length, 3);
  for (const target of first.targets) {
    assert.equal(target.length, count * 3);
    assert.ok(target.every(Number.isFinite));
  }
  assert.deepEqual(first.targets[2], second.targets[2]);
  assert.equal(first.scatter.length, count * 3);
});

test("each mode uses original, materially different coordinates", () => {
  const { targets } = createArtworkData(200, 9);
  assert.notDeepEqual(targets[0], targets[1]);
  assert.notDeepEqual(targets[1], targets[2]);
  assert.notDeepEqual(targets[0], targets[2]);
});
