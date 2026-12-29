import { test } from "node:test";
import assert from "node:assert/strict";
import { distance, asInput, toUTC } from "../src/data.ts";
test("Across midnight and daylight saving boundaries", () => {
  const z = "America/Los_Angeles";
  assert.equal(
    asInput(toUTC("2026-12-25T20:00", z), "Asia/Ho_Chi_Minh"),
    "2026-12-26T11:00",
  );
  assert.equal(
    asInput(toUTC("2026-06-12T20:00", z), "Asia/Ho_Chi_Minh"),
    "2026-06-13T10:00",
  );
  assert.throws(() => toUTC("2026-03-08T02:30", z));
});
test("City sharing disabled and same city", () => {
  assert.equal(distance([1, 2], undefined), "");
  assert.equal(distance([1, 2], [1, 2]), "0 km");
});
