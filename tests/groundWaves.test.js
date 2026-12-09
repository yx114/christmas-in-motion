import test from "node:test";
import assert from "node:assert/strict";
import { rippleFront, RIPPLES } from "../src/artwork/groundWaves.js";

test("ripples slow down as they spread, and bigger events travel further", () => {
  const first = rippleFront(1, 1) - rippleFront(0, 1);
  const later = rippleFront(3, 1) - rippleFront(2, 1);
  assert.ok(later < first);
  assert.ok(rippleFront(4, RIPPLES.finale) > rippleFront(4, RIPPLES.landing));
  assert.ok(rippleFront(4, RIPPLES.landing) > rippleFront(4, RIPPLES.launch));
});
