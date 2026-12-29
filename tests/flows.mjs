import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pool, user, rpc } from "../scripts/local.mjs";
const browser = await chromium.launch({ channel: "chrome" });
const url = "http://127.0.0.1:5173/";
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const nav = async (p, name) => {
  if (await p.locator(".hamb").isVisible()) await click(p, "Menu");
  await click(p, name);
};
const errors = [];
async function open(n, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await page.addInitScript((n) => (sessionStorage.actor = n), n);
  await page.goto(url);
  await page.locator("h1").first().waitFor();
  return page;
}
let project;
const [a, b] = await Promise.all([open(1, 1366), open(3, 390)]);
const title = "Thử " + Date.now();
try {
  await a.getByRole("heading", { name: "Trang chủ", exact: true }).waitFor();
  await a.locator(".switcher").click();
  await click(a, "Tạo dự án");
  await a.locator("dialog input").fill(title);
  await a.locator("dialog .primary").click();
  await a.getByText(title, { exact: true }).waitFor();
  project = await a.evaluate(() => sessionStorage["ma.project.1"]);
  await a.locator(".memberLine").click();
  await a.getByText("★ Chủ thầu", { exact: true }).waitFor();
  await click(a, "Tạo link mời 7 ngày");
  const join = await a.getByLabel("Link mời").inputValue();
  await b.goto(join);
  await b.getByText(title).waitFor();
  await a.locator("dialog").getByText("An", { exact: true }).waitFor();
  await click(a, "Đóng");
  console.log("invite OK");
  await b.context().setOffline(true);
  await nav(a, "Hạng mục thi công");
  await click(a, "Tạo hạng mục");
  await a.locator("dialog input[name=title]").fill("Phim mới");
  await a.locator("dialog .primary").click();
  await a.getByText("Phim mới", { exact: true }).click();
  await b.context().setOffline(false);
  await b.getByText("Phim mới", { exact: true }).waitFor({ timeout: 16000 });
  console.log("reconnect OK");
  await click(a, "Thêm phim");
  await a.locator("dialog input").first().fill("Phim hay");
  await click(a, "Lưu");
  await a.getByText("Phim hay", { exact: true }).click();
  const sizes = await a
    .locator(".itemActions button")
    .evaluateAll((nodes) =>
      nodes.map((n) => [n.offsetHeight, getComputedStyle(n).justifyContent]),
    );
  assert.equal(sizes.length, 4);
  assert(
    sizes.every(
      ([height, align]) => height === sizes[0][0] && align === "center",
    ),
  );
  await click(a, "Thêm vào công trình");
  await a
    .getByText("Chưa có công trình nào đang mở.", { exact: true })
    .waitFor();
  await click(a, "Tạo công trình mới");
  await a.locator("input[type=datetime-local]").fill("2032-10-10T20:00");
  await a.locator("input[type=time]").fill("21:00");
  await click(a, "Nhập hoạt động");
  await a.getByLabel("Tên hoạt động").fill("Dạo phố");
  await click(a, "Lưu công trình");
  await a.locator("dialog").waitFor({ state: "hidden" });
  await nav(a, "Hạng mục thi công");
  await a.getByText("Phim mới", { exact: true }).click();
  await click(a, "Thêm phim");
  await a.locator("dialog input").first().fill("Phim thứ hai");
  await click(a, "Lưu");
  await a.getByText("Phim thứ hai", { exact: true }).click();
  await click(a, "Thêm vào công trình");
  await a.locator(".planChoice").waitFor();
  assert(!/20:00/.test(await a.locator("dialog").innerText()));
  await click(a, "Xem giờ hẹn");
  assert(/20:00/.test(await a.locator("dialog").innerText()));
  await click(a, "Ẩn giờ hẹn");
  await a.locator(".planChoice").click();
  await click(a, "Thêm vào 1 công trình");
  await a.locator("dialog").waitFor({ state: "hidden" });
  await b.locator(".ticket").click();
  await b
    .locator("dialog")
    .getByText("Phim thứ hai", { exact: true })
    .waitFor();
  await click(b, "Sửa công trình");
  await b.locator("input[type=datetime-local]").fill("2032-10-11T14:00");
  await click(b, "Lưu công trình");
  await click(b, "Dời toàn bộ lịch trình");
  await b.locator("dialog").waitFor({ state: "hidden" });
  await b.locator(".ticket").click();
  await click(b, "Nghiệm thu công trình");
  await b.getByLabel("Trạng thái").nth(1).selectOption("skip");
  await click(b, "Xác nhận nghiệm thu");
  await b.locator("dialog").waitFor({ state: "hidden" });
  await nav(b, "Hồ sơ nghiệm thu");
  await click(b, "Đánh giá");
  await b.locator("textarea").fill("Hay lắm");
  await b.getByLabel("Chấm sao").selectOption("5");
  await click(b, "Lưu");
  await nav(a, "Hồ sơ nghiệm thu");
  await a.getByText(/Hay lắm/).waitFor();
  await a
    .getByRole("button", { name: "+1 lần hoàn thành thi công", exact: true })
    .first()
    .waitFor();
  await click(a, "Biên bản");
  await a.getByText(/Bỏ qua · Dạo phố/).waitFor();
  await nav(a, "Hạng mục thi công");
  await a.getByText("Phim mới", { exact: true }).click();
  await a.getByText("Phim hay", { exact: true }).click();
  await click(a, "+1 lần hoàn thành thi công");
  await a
    .getByText("Lần hoàn thành này sẽ được lưu riêng trong Nhật ký.", {
      exact: true,
    })
    .waitFor();
  await click(a, "Đóng");
  console.log(
    "schedule, attach, time shift, partial completion, review and repeat OK",
  );
  await a.locator(".memberLine").click();
  await click(a, "Loại khỏi dự án");
  await click(a, "Xác nhận");
  await b.getByRole("heading", { name: "Chọn dự án" }).waitFor();
  await click(a, "Cài đặt");
  assert.equal(await a.getByText("Rời dự án", { exact: true }).count(), 0);
  await click(a, "Phá dỡ dự án");
  const btn = a.locator(".hold");
  await btn.click({ delay: 300 });
  await btn.waitFor();
  await btn.click({ delay: 3150 });
  await a.getByRole("heading", { name: "Chọn dự án" }).waitFor();
  console.log("kick, cancellation, hold-to-delete OK");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  if (project)
    await pool.query("delete from ma.projects where id=$1 and title=$2", [
      project,
      title,
    ]);
  await pool.end();
}
