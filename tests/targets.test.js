import test from "node:test";
import assert from "node:assert/strict";
import { releasePoint, createArtworkData, entrancePose, spiralPoint, ENTRANCE_END } from "../src/artwork/targets.js";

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

test("ornaments open outwards from the visible side at different tree rotations", () => {
  const {tree, releaseSeeds} = createArtworkData(500);
  for (const width of [3, 7]) {
    for (const angle of [0, .8, 2.1, Math.PI]) {
      let reachesOuterField = false;
      for (let i = 0; i < tree.length; i += 3) {
        const x = tree[i] * Math.cos(angle) + tree[i+2] * Math.sin(angle);
        const [tx, ty, tz] = releasePoint(x, tree[i+1], tree[i+2], width, 4,
          ...releaseSeeds.subarray(i, i+3));
        assert.ok([tx, ty, tz].every(Number.isFinite));
        assert.equal(Math.sign(tx), Math.sign(x));
        assert.ok(Math.abs(tx) >= Math.abs(x));
        if (Math.abs(tx) > .75 * width) reachesOuterField = true;
      }
      assert.ok(reachesOuterField);
    }
  }
});
