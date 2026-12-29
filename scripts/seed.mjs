import { pool, user, rpc } from "./local.mjs";
const me = user(1),
  friend = user(2);
for (const [n, title, zone] of [
  [1, "Huy", "America/Los_Angeles"],
  [2, "Mây", "Asia/Ho_Chi_Minh"],
  [3, "An", "Asia/Tokyo"],
]) {
  await pool.query("insert into auth.users values($1) on conflict do nothing", [
    user(n),
  ]);
  await rpc(user(n), "profile", {
    title,
    zone,
    city: ["", "Los Angeles", "TP. Hồ Chí Minh", "Tokyo"][n],
  });
}
if (!(await rpc(me, "read")).project) {
  const { project } = await rpc(me, "create", { title: "Cuối tuần" });
  const doIt = (action, p = {}, id = me) => rpc(id, action, { ...p, project });
  const { token } = await doIt("invite");
  await doIt("join", { id: token }, friend);
  await doIt("settings", { title: "Cuối tuần", date: "2025-05-20" });
  for (const [kind, title, items] of [
    [
      "film",
      "Phim muốn xem",
      [
        "Flow",
        "Klaus",
        "Soul",
        "The Wild Robot",
        "Past Lives",
        "About Time",
        "La La Land",
        "Interstellar",
      ],
    ],
    [
      "food",
      "Quán ăn muốn thử",
      [
        "Pizza 4P’s",
        "Bánh mì Huỳnh Hoa",
        "Phở Miến Gà Kỳ Đồng",
        "Cơm tấm Ba Ghiền",
        "Bánh xèo 46A",
      ],
    ],
    [
      "place",
      "Chỗ đi chơi",
      ["Hội An", "Đà Lạt", "Hồ Tuyền Lâm", "Vịnh Hạ Long"],
    ],
    [
      "game",
      "Game chơi chung",
      ["Stardew Valley", "Overcooked", "It Takes Two"],
    ],
  ]) {
    await doIt("list", { title, kind });
    const list = (await doIt("read")).lists.find((l) => l.kind === kind).id;
    for (const name of items)
      await doIt("item", {
        title: name,
        list,
        details:
          name === "Interstellar"
            ? { "Thể loại": "Khoa học viễn tưởng", "Thời lượng": "169 phút" }
            : {},
      });
    const all = (await doIt("read")).items.filter((i) => i.list === list);
    if (kind === "film") {
      const at = new Date();
      at.setUTCDate(at.getUTCDate() + 3);
      at.setUTCHours(3, 0, 0, 0);
      await doIt("plan", {
        title: "Interstellar",
        place: "Discord",
        note: "Xem qua Discord",
        at,
        items: [all[0].id],
      });
    }
  }
}
await pool.end();
