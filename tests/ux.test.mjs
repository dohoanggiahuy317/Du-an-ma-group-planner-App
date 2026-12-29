import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pool, rpc } from "../scripts/local.mjs";
test("Explicit permissions, privacy, shared presets, private room archives, presence and personal town", async (t) => {
  const ids = [randomUUID(), randomUUID(), randomUUID()];
  let project;
  const call = (i, action = "read", p = {}) =>
    rpc(ids[i], action, { project, ...p });
  t.after(async () => {
    await pool.query("delete from ma.projects where id=$1", [project]);
    await pool.query("delete from auth.users where id=any($1)", [ids]);
    await pool.end();
  });
  for (const id of ids) {
    await pool.query("insert into auth.users values($1)", [id]);
    await rpc(id, "profile", {
      title: "A",
      city: "Denver, CO, US",
      zone: "America/Denver",
    });
  }
  project = (await call(0, "create", { title: "Test" })).project;
  const { token } = await call(0, "invite");
  for (const i of [1, 2]) await call(i, "join", { id: token });
  await assert.rejects(call(1, "role", { person: ids[2], admin: true }));
  await call(0, "role", { person: ids[1], admin: true });
  await Promise.all(
    [0, 1].map((i) => call(i, "role", { person: ids[2], admin: true })),
  );
  const member = async () =>
    (await call(0)).members.find((m) => m.person === ids[2]);
  assert.equal((await member()).admin, true);
  await call(2, "profile", {
    title: "C",
    city: "Denver, CO, US",
    zone: "America/Denver",
    hideCity: true,
  });
  assert.equal((await member()).city, "");
  assert.equal((await call(2)).me.city, "Denver, CO, US");
  const outfit = {
    hat: "mint",
    vest: "pink",
    tool: "cup",
    color: "#fedcba",
    glasses: "shades",
    gear: { leftHand: "hammer", back: "bat", pet: "duck" },
  };
  await call(2, "look", { ...outfit, slot: "1" });
  assert.deepEqual((await call(2)).me.outfits["1"], outfit);
  await call(2, "look", outfit);
  assert.deepEqual((await member()).gear, outfit.gear);
  await assert.rejects(call(2, "look", { ...outfit, gear: { back: "wings" } }));
  await call(2, "removeOutfit", { slot: "1" });
  assert.deepEqual((await call(2)).me.outfits, {});
  await call(1, "list", { kind: "food", title: "Cà phê" });
  const list = (await call(0)).lists[0].id;
  await call(1, "item", { title: "Quán A", details: {}, list });
  const id = (await call(0)).items[0].id;
  await call(1, "finish", { id, guests: ids.slice(1) });
  assert.equal((await call(2)).me.stats["town:coffee"], 1);
  assert.equal((await call(0)).me.stats["town:coffee"], undefined);
  await call(2, "plan", {
    title: "Lịch",
    at: new Date(),
    steps: [{ item: id }],
  });
  const editing = { id: (await call(0)).plans[0].id, person: randomUUID() };
  await call(2, "editing", { ...editing, active: true });
  assert.equal((await member()).editing, editing.id);
  await call(2, "editing", { ...editing, active: false });
  assert.equal((await member()).editing, null);
  const { room } = await call(1, "room", {
    kind: "draw",
    guests: ids.slice(1),
    lists: [list],
  });
  await call(1, "draw", { id: room, turn: 0 });
  await call(1, "archiveRoom", { id: room, hidden: true });
  assert.equal((await call(1)).rooms[0].hidden, true);
  assert.equal((await call(2)).rooms[0].hidden, false);
  assert.equal((await call(2)).recent[0].id, id);
  assert.deepEqual((await call(0)).recent, []);
});
