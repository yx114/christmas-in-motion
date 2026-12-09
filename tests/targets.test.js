import test from "node:test";
import assert from "node:assert/strict";
import { globePoint, GLOBE, createArtworkData, entrancePose, spiralPoint, ENTRANCE_END } from "../src/artwork/targets.js";

test("the evergreen, silver garland and scattered stars share particle indices", () => {
  const data = createArtworkData(200, 42);
  assert.deepEqual(data, createArtworkData(200, 42));
  for (const values of Object.values(data)) {
    assert.equal(values.length, 600);
    assert.ok(values.every(Number.isFinite));
  }
  assert.ok(data.colors[0] < data.colors[2]);
  assert.ok(data.colors[4] > data.colors[3]);
  assert.ok(data.releaseSeeds.every(n => n >= 0 && n <= 1));
});

test("the flake starts just left of center, touches down, rebounds, and joins the spiral", () => {
  for (const width of [3, 9]) {
    const pose = t => entrancePose(t, width);
    assert.ok(Math.abs(pose(0).x / width + .2) < 1e-8);
    assert.ok(pose(0).y > pose(.34).y);
    assert.ok(pose(.68).y > pose(.34).y);
    assert.equal(pose(1.05).y, pose(.34).y);
    assert.equal(Math.abs(pose(1.05).x), 0);
    for (const t of [1.05, 2.5, 5, ENTRANCE_END]) {
      const {x, y, z, form} = pose(t);
      assert.deepEqual([x, y, z], spiralPoint(form));
    }
    assert.equal(pose(ENTRANCE_END).form, 1);
  }
});

test("scatter fills a round snow globe around the tree, with no gap in the middle", () => {
  const {tree, releaseSeeds} = createArtworkData(2000);
  const radius = 3.6;
  const xs = [], zs = [];
  for (let i = 0; i < tree.length; i += 3) {
    const [x, y, z] = globePoint(tree[i], tree[i+1], tree[i+2], radius, ...releaseSeeds.subarray(i, i+3));
    assert.ok([x, y, z].every(Number.isFinite));
    assert.ok(Math.hypot(x, y - GLOBE.CENTER, z) <= radius + 1e-6);
    xs.push(x); zs.push(z);
  }
  const spread = values => Math.sqrt(values.reduce((sum, v) => sum + v * v, 0) / values.length);
  const ratio = spread(xs) / spread(zs);
  assert.ok(ratio > .8 && ratio < 1.25, `left-right vs front-back spread ratio ${ratio}`);
  const middle = xs.filter(x => Math.abs(x) < radius * .25).length / xs.length;
  assert.ok(middle > .15, `share of pieces near the middle ${middle}`);
});
