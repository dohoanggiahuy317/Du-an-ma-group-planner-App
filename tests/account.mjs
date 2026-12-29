import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const root = "http://127.0.0.1:4186/";
try {
  const demo = await fetch("http://127.0.0.1:5173/__demo/rpc", {
    method: "POST",
    headers: {
      origin: "http://127.0.0.1:5173",
      "content-type": "application/json",
    },
    body: JSON.stringify({ actor: 1, action: "read", p: {} }),
  }).then((r) => r.json());
  for (const width of [390, 1440, 320]) {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(5000);
    const email = "test.account.long.text@example.com";
    let count = 0;
    const fake = {
      access_token: "test",
      refresh_token: "test",
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: demo.me.id, email, user_metadata: {} },
    };
    await p.addInitScript((s) => {
      if (!sessionStorage.started) {
        sessionStorage.started = 1;
        localStorage.setItem(
          "sb-risaaxiiupkbahrvljzi-auth-token",
          JSON.stringify(s),
        );
      }
    }, fake);
    await p.routeWebSocket(/.*/, () => {});
    await p.route("**/*", (r) => {
      const url = r.request().url();
      if (url.startsWith(root)) return r.continue();
      if (url.includes("/rpc/ghost")) return r.fulfill({ json: demo });
      if (url.includes("/rpc/delete_my_account")) {
        const args = r.request().postDataJSON();
        if (args.confirmation) {
          assert.equal(args.confirmation, email);
          count++;
          return r.fulfill({ json: { deleted: true } });
        }
        return r.fulfill({
          json: {
            account: demo.me.id,
            solo: [{ title: "Một mình" }],
            transfer: [],
            blocked: [],
          },
        });
      }
      if (url.includes("/logout")) return r.fulfill({ status: 204 });
      return r.abort();
    });
    await p.goto(root);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    await click("Hồ sơ cá nhân");
    await p.locator(".accountEmail").getByText(email).waitFor();
    assert.equal(await p.locator("select[name=zone]").count(), 0);
    await click("Xóa tài khoản");
    const input = p.locator(".accountConfirm input");
    await input.fill("wrong@example.com");
    assert(await p.getByText("Xóa vĩnh viễn", { exact: true }).isDisabled());
    await p
      .locator(".accountConfirm")
      .getByText("Hủy", { exact: true })
      .click();
    assert.equal(count, 0);
    await click("Xóa tài khoản");
    await input.fill(email);
    assert(
      await p
        .locator(".accountConfirm")
        .evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
    await click("Xóa vĩnh viễn");
    await p.getByText("Đăng nhập với Google").waitFor();
    assert.equal(count, 1);
    await p.goto(root + "privacy.html");
    assert(
      await p.evaluate(async () => {
        await document.fonts.ready;
        await document.fonts.load(
          '700 24px "Be Vietnam Pro"',
          "Chính sách quyền riêng tư",
        );
        return (
          document.fonts.check(
            '700 24px "Be Vietnam Pro"',
            "Chính sách quyền riêng tư",
          ) && document.body.scrollWidth <= innerWidth
        );
      }),
    );
    console.log(width, "OK");
    await p.close();
  }
} finally {
  await browser.close();
}
