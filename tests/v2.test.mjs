import { after } from "node:test";
after(() => pool.end());
import test from "node:test";
import assert from "node:assert/strict";
import { pool, rpc } from "../scripts/local.mjs";
import { randomUUID } from "node:crypto";
test("V2 schedules, separate occurrences, reviews and restricted sessions", async (t) => {
  const guests = Array.from({ length: 3 }, () => randomUUID());
  let project;
  const call = (action = "read", p = {}, i = 0) =>
    rpc(guests[i], action, { project, ...p });
  t.after(async () => {
    await pool.query("delete from ma.projects where id=$1", [project]);
    await pool.query("delete from auth.users where id=any($1)", [guests]);
  });
  for (const person of guests) {
    await pool.query("insert into auth.users values($1)", [person]);
    await rpc(person, "profile", { title: "Ma", zone: "UTC", city: "Tokyo" });
  }
  project = (await call("create", { title: "V2" })).project;
  const { token } = await call("invite");
  for (const i of [1, 2]) await call("join", { id: token }, i);
  await call("list", { kind: "food", title: "Quán" });
  const list = (await call()).lists[0].id;
  await call("item", { list, title: "A", details: {} });
  const item = (await call()).items[0].id;
  const at = new Date();
  await call("plan", {
    title: "A",
    auto_item: item,
    at,
    steps: [{ item, scheduled: at }, { label: "Walk" }, { label: "B", list }],
  });
  await call("plan", {
    title: "Weekend",
    at: new Date(+at + 100000),
    steps: [{ item }],
  });
  await call("item", { id: item, list, title: "C", details: {} });
  const [one, two] = (await call()).plans;
  assert.equal(one.title, "C");
  assert.equal(two.title, "Weekend");
  const [a, b, c] = one.steps.map((s) => s.id);
  await call("stepDone", {
    id: one.id,
    entries: { [a]: { status: "done", guests } },
  });
  const p = {
    id: one.id,
    entries: {
      [a]: { status: "done", guests },
      [b]: { status: "done", guests: guests.slice(0, 2) },
      [c]: { status: "move", to: two.id },
    },
  };
  await call("closePlan", p);
  await assert.rejects(call("closePlan", p));
  const d = await call();
  assert.equal(d.memories.length, 2);
  assert.equal(d.plans[1].steps.length, 2);
  const id = d.memories.find((m) => m.title === "Walk").id;
  await call("review", { id, stars: 5, body: "ok" });
  await assert.rejects(call("review", { id, stars: 4 }, 2));
  await call("prefs", { key: list, value: { pin: true } });
  assert.equal((await call("read", {}, 1)).prefs[list], undefined);
  const { room } = await call("room", { kind: "match", guests, lists: [list] });
  for (const i of [0, 1])
    await call("vote", { id: room, item, vote: "yes" }, i);
  const shared = (await call("read", {}, 2)).rooms[0];
  assert.deepEqual(shared.results, [item]);
  assert.deepEqual(shared.votes, {});
  await call("archive", { id: list, archived: true });
  await assert.rejects(call("room", { kind: "draw", guests, lists: [list] }));
  await assert.rejects(call("demolish", { confirm: project }, 1));
  await call("demolish", { confirm: project });
  assert.ok((await call("read", {}, 1)).lost);
});

test("Draw concurrency, privacy, expiry, names and cross-device access loss", async (t) => {
  const guests = [randomUUID(), randomUUID(), randomUUID()];
  let project, other;
  const call = (action = "read", p = {}, i = 0) =>
    rpc(guests[i], action, { project, ...p });
  t.after(async () => {
    await pool.query("delete from ma.projects where id=any($1)", [
      [project, other],
    ]);
    await pool.query("delete from auth.users where id=any($1)", [guests]);
  });
  for (const person of guests) {
    await pool.query("insert into auth.users values($1)", [person]);
    await rpc(person, "profile", { title: "Ma", zone: "UTC" });
  }
  project = (await call("create", { title: "A" })).project;
  const { token } = await call("invite");
  for (const i of [1, 2]) await call("join", { id: token }, i);
  other = (await call("create", { title: "B" }, 1)).project;
  await call("list", { kind: "film", title: "Phim" });
  const list = (await call()).lists[0].id;
  for (const title of ["A", "B"])
    await call("item", { title, list, details: {} });
  const { room } = await call("room", {
    kind: "draw",
    guests: guests.slice(0, 2),
    lists: [list],
  });
  await Promise.all([0, 1].map((i) => call("draw", { id: room, turn: 0 }, i)));
  const [r] = (await call()).rooms;
  assert.equal(r.results.length, 1);
  assert.deepEqual((await call("read", {}, 2)).rooms, []);
  await call("draw", { id: room, turn: 1 });
  const [r2] = (await call()).rooms;
  assert.equal(new Set(r2.results).size, 2);
  await assert.rejects(call("draw", { id: room, turn: 2 }));
  await pool.query(
    "update ma.rooms set updated=now()-interval '31 min' where id=$1",
    [room],
  );
  assert.deepEqual((await call()).rooms, []);
  await assert.rejects(call("draw", { id: room, turn: 2 }));
  await call("kick", { person: guests[1] });
  const lost = await call("read", {}, 1);
  assert.equal(lost.project, null);
  assert.equal(lost.projects[0].id, other);
  assert.ok(lost.lost);
});
