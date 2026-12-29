import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pool, rpc, user } from "../scripts/local.mjs";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const url = "http://127.0.0.1:5173/";
const errors = [];
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function open(n, width, height) {
  const p = await browser.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await p.addInitScript((n) => {
    sessionStorage.actor = String(n);
  }, n);
  await p.goto(url);
  await p.locator("h1").first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.screenshot({
    path: "/private/tmp/ma" + width + ".png",
    fullPage: true,
  });
  return p;
}
try {
  const [a, b, c] = await Promise.all([
    open(1, 1366, 940),
    open(2, 390, 844),
    open(1, 820, 1024),
  ]);
  console.log("responsive pages rendered");
  await click(c, "Menu");
  await click(c, "Kho bảo hộ");
  await click(
    c,
    "Bằng khen · " + (await rpc(user(1), "read")).me.awards.length + "/22",
  );
  await c.getByText("Nhận việc", { exact: true }).waitFor();
  await click(a, "Thành phố");
  await a.locator(".town").waitFor();
  await a.waitForTimeout(650);
  await a.screenshot({ path: "/private/tmp/town.png", fullPage: true });
  await click(a, "Bản đồ");
  for (const p of [a, b])
    await p.getByText("Phim muốn xem", { exact: true }).first().click();
  await click(a, "Thêm phim");
  const title = "Kiểm thử " + Date.now();
  await a.locator("dialog input").first().fill(title);
  await click(a, "Lưu");
  await b.getByText(title).waitFor();
  await b.getByText(title).click();
  await click(b, "Sửa");
  await a.getByText(title).click();
  await click(a, "Xóa mục");
  await click(a, "Xác nhận");
  await b.locator("dialog").waitFor({ state: "hidden" });
  console.log("live delete during edit OK");
  await a.getByRole("button", { name: /Match & Bốc thăm/ }).click();
  await a.getByRole("button", { name: /Bắt đầu/ }).click();
  await a.locator(".swipe").waitFor();
  await b.getByRole("button", { name: /Match & Bốc thăm/ }).click();
  await b.locator("dialog details button").first().click();
  await b.locator(".swipe").waitFor();
  for (const p of [a, b]) await click(p, "Thích →");
  await a.getByText(/Đã khớp · 1/).waitFor();
  for (const p of [a, b]) await click(p, "Đóng");
  console.log("private Match realtime OK");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await pool.end();
}
