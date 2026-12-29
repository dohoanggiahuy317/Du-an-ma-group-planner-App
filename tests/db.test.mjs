import test from "node:test";
import assert from "node:assert/strict";
import { pool, user, rpc } from "../scripts/local.mjs";
import { randomUUID } from "node:crypto";
test("Membership, permissions, invites, deduplication and deletion", async (t) => {
  const ids = [randomUUID(), randomUUID(), randomUUID()];
  t.after(async () => {
    await pool.query("delete from auth.users where id=any($1)", [ids]);
    await pool.end();
  });
  for (const id of ids) {
    await pool.query("insert into auth.users values($1)", [id]);
    await rpc(id, "profile", {
      title: id.slice(0, 5),
      zone: "Asia/Ho_Chi_Minh",
    });
  }
  const [one, two, three] = ids;
  const { project } = await rpc(one, "create", { title: "test" });
  const call = (i, a = "read", p = {}) => rpc(ids[i], a, { project, ...p });
  assert.equal((await call(1)).project, null);
  const { token } = await call(0, "invite");
  await call(1, "join", { id: token });
  await call(2, "join", { id: token });
  await assert.rejects(call(1, "kick", { person: one }));
  await assert.rejects(call(0, "leave"));
  await call(0, "settings", { title: "Project", date: "2020-01-01" });
  await call(0, "look", { hat: "leaf", city: "London", color: "#123456" });
  await call(1, "list", { title: "Phim", kind: "film" });
  const list = (await call(0)).lists[0].id;
  await call(2, "item", { title: "Moon", list, details: {} });
  const id = (await call(1)).items[0].id;
  const guests = [one, two];
  const { room } = await call(0, "room", {
    kind: "match",
    guests,
    lists: [list],
  });
  for (const i of [0, 1])
    await call(i, "vote", { id: room, item: id, vote: "yes" });
  const { room: spin } = await call(1, "room", {
    kind: "draw",
    guests,
    lists: [list],
  });
  await call(1, "draw", { id: spin, turn: 0 });
  assert.equal((await call(2)).rooms.length, 0);
  assert.equal((await call(0)).rooms[0].results[0], id);
  await assert.rejects(call(2, "draw", { id: spin, turn: 1 }));
  await call(1, "plan", { title: "Xem", at: new Date(), items: [id] });
  const results = await Promise.allSettled(
    [0, 1].map((i) => call(i, "finish", { guests, id })),
  );
  assert.equal(
    results.filter((r) => r.status === "fulfilled").length,
    1,
    JSON.stringify(results),
  );
  const a = await call(0);
  assert.equal(a.memories.length, 1);
  assert.ok(a.me.awards.includes("heart"));
  assert.equal(a.me.stats.total, 1);
  assert.equal((await call(2)).me.stats.total, undefined);
  await call(1, "finish", { id, guests, previous: a.memories[0].id });
  await assert.rejects(call(0, "deleteItem", { id, count: 0 }));
  await call(1, "deleteItem", { id, count: 1 });
  assert.equal((await call(0)).memories.length, 2);
  assert.equal((await call(0)).plans[0].items.length, 0);
  await call(0, "kick", { person: three });
  await assert.rejects(call(2, "join", { id: token }));
  await call(0, "leave");
  assert.equal((await call(1)).members[0].admin, true);
  await assert.rejects(call(1, "leave"));
  await call(1, "demolish", { confirm: project });
  assert.equal((await call(1)).project, null);
});
