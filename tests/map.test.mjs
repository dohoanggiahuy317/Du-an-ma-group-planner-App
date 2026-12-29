import test from "node:test";
import assert from "node:assert/strict";
import { mapFrame } from "../src/mapFrame.ts";
const point = (lon, lat = 0) => ({ lon, lat });
test("Empty and overview show the world", () => {
  assert.equal(mapFrame([]).zoom, 1);
  const f = mapFrame([point(-120, 20)], true);
  assert.deepEqual([f.zoom, f.pins[0].x, f.pins[0].y], [1, 60, 66]);
});
test("Pacific including date line", () => {
  for (const pair of [
    [point(106, 11), point(-118, 34)],
    [point(-179), point(179)],
    [point(-180), point(180)],
  ]) {
    const {
      pins: [a, b],
      zoom,
    } = mapFrame(pair);
    assert(zoom > 1 && zoom <= 7);
    assert(Math.abs(a.x + b.x - 360) < 1e-6);
    assert(Math.abs(b.x - a.x - zoom * (360 - Math.abs(a.lon - b.lon))) < 1e-6);
  }
});
test("Shared locations have one anchor with separate avatars", () => {
  for (const n of [1, 2, 3, 6]) {
    const f = mapFrame(Array(n).fill(point(105, 20)));
    assert(f.pins.every((p) => p.x === 180 && p.y === 90));
    assert.equal(new Set(f.pins.map((p) => p.bx)).size, n);
  }
});
test("All members fit, including widely separated groups", () => {
  for (let i = 1; i <= 20; i++) {
    const f = mapFrame(
      Array.from({ length: i }, (_, j) =>
        point(((j * 137) % 360) - 180, ((j * 87) % 154) - 67),
      ),
    );
    for (const p of f.pins) {
      assert(p.x >= 0 && p.x <= 360 && p.y >= 0 && p.y <= 153);
      const dx = p.x - f.origin - (p.lon + 180) * f.zoom;
      assert(Math.abs(dx - Math.round(dx / f.period) * f.period) < 1e-6);
    }
  }
});
