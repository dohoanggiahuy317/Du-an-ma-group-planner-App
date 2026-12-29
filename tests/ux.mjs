import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 390, 320, 820]) {
    const p = await browser.newPage({
      viewport: { width, height: width > 900 ? 990 : 830 },
      hasTouch: width < 900,
      isMobile: width < 900,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(6000);
    await p.addInitScript(() => (sessionStorage.actor = "1"));
    let plan;
    await p.route("**/__demo/rpc", (route) => {
      const body = route.request().postDataJSON();
      if (body.action === "read") return route.continue();
      if (body.action === "plan") plan = body.p;
      return route.fulfill({ json: {} });
    });
    const click = (name, where = p) =>
      where.getByRole("button", { name, exact: true }).first().click();
    const nav = async (name) => {
      if (width < 900) {
        await click("Menu");
        await click(name, p.locator(".drawer"));
      } else await click(name);
    };
    p.on("dialog", (d) => {
      errors.push("Unexpected browser dialog: " + d.type());
      void d.dismiss();
    });
    const box = p.getByRole("alertdialog");
    const fits = async () =>
      assert(
        await p.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("dialog")].every(
              (e) => e.scrollWidth <= e.clientWidth + 1,
            ),
        ),
        width + " overflow",
      );
    await p.goto("http://127.0.0.1:5173/");
    const m = p.locator(".marker button").first();
    await m.waitFor();
    await p.evaluate(() => document.fonts.ready);
    await fits();
    if (width === 1440) {
      const b = await m.boundingBox();
      await p.mouse.move(b.x + 3, b.y + b.height / 2);
      await p.waitForTimeout(200);
      assert.deepEqual(await m.boundingBox(), b);
    }
    await click("Hồ sơ cá nhân");
    await click("Đổi");
    const input = p.getByRole("searchbox");
    for (const q of ["denver", "Denver CO", "Denver, Colorado", "Denver Mỹ"]) {
      await input.fill(q);
      await p
        .locator(".locations button")
        .filter({ hasText: "Denver, CO, US" })
        .first()
        .waitFor();
    }
    await p.locator(".locations button").first().click();
    assert.equal(await p.locator("[name=zone]").inputValue(), "America/Denver");
    await fits();
    await click("Đóng");
    await click("Bỏ thay đổi", box);
    await nav("Hạng mục thi công");
    await click("Tạo hạng mục");
    const title = p.locator("dialog input[name=title]");
    await title.fill("Phim cuối tuần");
    await click("Quán ăn");
    assert.equal(await title.inputValue(), "Phim cuối tuần");

    await click("Đóng");
    await click("Tiếp tục sửa", box);
    assert.equal(await title.inputValue(), "Phim cuối tuần");
    await click("Đóng");
    await p.keyboard.press("Escape");
    await box.waitFor({ state: "hidden" });
    assert(await title.isVisible());
    await click("Đóng");
    await click("Bỏ thay đổi", box);
    await nav("Công trình thi công");
    await click("Lịch tháng");
    await p.locator(".monthGrid").waitFor();
    await fits();
    await click("Tạo công trình");
    await p.locator("dialog input").first().fill("Test");
    const dt = p.locator("input[type=datetime-local]");
    await dt.fill("2032-10-10T20:00");
    await click("Nhập hoạt động");
    await p.getByLabel("Tên hoạt động").fill("test");
    await p.locator("input[type=time]").fill("21:00");
    await dt.fill("2032-10-11T20:00");
    await click("Lưu công trình");
    await fits();
    await click("Dời toàn bộ lịch trình");
    await p.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(
      Date.parse(plan.steps[0].scheduled) - Date.parse(plan.at),
      3600000,
    );
    await nav("Kho bảo hộ");
    await p.locator(".ward").waitFor();
    for (const [slot, item] of [
      ["Mũ", "Mũ bạc hà"],
      ["Phụ kiện đầu", "Tai mèo"],
      ["Tay phải", "Búa"],
      ["Lưng", "Cánh dơi"],
      ["Tay trái", "Cà phê"],
      ["Bạn đồng hành", "Mèo con"],
    ]) {
      await click(slot, p.locator(".gearTabs"));
      await click(item, p.locator(".gearGrid"));
    }
    await fits();
    await p.locator(".ward .primary").scrollIntoViewIfNeeded();
    const preview = await p.locator(".display .ghost").boundingBox();
    assert(preview.y >= -1 && preview.y < 800);
    if (width === 390 || width === 1440)
      await p.screenshot({ path: "/private/tmp/look" + width + ".png" });
    await nav("Trang chủ");
    await nav("Kho bảo hộ");
    await p.locator(".gearGrid .active").waitFor();
    assert(
      (await p.locator(".gearGrid .active").innerText()).includes("Mũ bạc hà"),
    );
    assert.deepEqual(errors, []);
    console.log(width, "OK, in-app confirmation only");
    await p.close();
  }
} finally {
  await browser.close();
}
