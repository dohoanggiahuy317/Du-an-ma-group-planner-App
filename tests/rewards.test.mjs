import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pool, rpc } from "../scripts/local.mjs";
import { prizes, isoDay } from "../src/data.ts";
test("Repeat visits, global progress, equipment and birthday in separate projects", async (t) => {
  const first = randomUUID(),
    second = randomUUID(),
    guests = [first, second];
  const projects = [];
  t.after(async () => {
    await pool.query("delete from ma.projects where id=any($1)", [projects]);
    await pool.query("delete from auth.users where id=any($1)", [guests]);
    await pool.end();
  });
  for (const id of guests) {
    await pool.query("insert into auth.users values($1)", [id]);
    const zone = id === first ? "Pacific/Kiritimati" : "Pacific/Honolulu";
    await rpc(id, "profile", {
      title: "Tester",
      zone,
      birthday: isoDay(new Date(), zone).slice(5),
    });
  }
  const doIt = (action, p = {}) =>
    rpc(first, action, { project: projects.at(-1), ...p });
  for (const batch of [2, 3]) {
    const { project } = await doIt("create", { title: "Kỷ niệm" });
    projects.push(project);
    const { token } = await doIt("invite");
    await rpc(second, "join", { id: token });
    await doIt("list", { kind: "film", title: "Phim" });
    const list = (await doIt("read")).lists[0].id;
    await doIt("item", { title: "Flow", list, details: {} });
    const id = (await doIt("read")).items[0].id;
    for (let i = 0; i < batch; i++) {
      const previous = (await doIt("read")).memories[0]?.id;
      await doIt("finish", { id, previous, guests });
    }
  }
  const { me } = await doIt("read");
  for (const expected of ["cake", "bow", "ufo", "repeat", "film", "sprout"])
    assert.ok(me.awards.includes(expected), expected);
  assert.equal(Object.keys(prizes).length, 22);
  await doIt("look", { hat: "film", color: "#fefefe" });
  await assert.rejects(doIt("look", { hat: "director", color: "#fefefe" }));
  assert.equal(
    (await doIt("read", { project: projects[0] })).members.find(
      (m) => m.person === first,
    ).hat,
    "helmet",
  );
});
