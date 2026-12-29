import { chromium } from "playwright";
import assert from "node:assert/strict";
import { prizes } from "../src/data.ts";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1040 } });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => (sessionStorage.actor = "1"));
  await p.route("**/__demo/rpc", async (route) => {
    const response = await route.fetch(),
      json = await response.json();
    if (json.me) {
      json.me.awards = Object.keys(prizes);
      json.me.stats["town:film"] = 99;
      json.memories = [
        "film",
        "food",
        "place",
        "game",
        "book",
        "coffee",
        "music",
        "other",
      ].flatMap((kind, i) =>
        Array.from({ length: i + 1 }, (_, j) => ({
          kind,
          title: kind + j,
          id: kind + j,
        })),
      );
    }
    await route.fulfill({ response, json });
  });
  await p.goto("http://127.0.0.1:5173/");
  await p.locator(".marker button").first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.locator(".ticket").first().click();
  const actions = p.locator(".planActions button");
  await actions.first().waitFor();
  const sizes = await actions.evaluateAll((els) =>
    els.map((el) => [
      el.offsetWidth,
      el.offsetHeight,
      getComputedStyle(el).justifyContent,
    ]),
  );
  assert.equal(sizes.length, 3);
  assert(sizes.every((s) => s[2] === "center" && s.join() === sizes[0].join()));
  await p.locator("dialog").screenshot({ path: "/private/tmp/maDialog.png" });
  await p.keyboard.press("Escape");
  await click("Thành phố");
  await p.locator(".building").first().waitFor();
  assert.equal(await p.locator(".building").count(), 8);
  assert.equal(
    await p.getByRole("button", { name: "Cá nhân", exact: true }).count(),
    0,
  );
  assert.equal(
    await p.locator(".building").first().getAttribute("aria-label"),
    "RẠP PHIM · 1",
  );
  await p.locator(".town").screenshot({ path: "/private/tmp/maCity.png" });
  for (const width of [1920, 1024, 901, 820, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    await click("Phóng to");
    assert(
      await p
        .locator(".townViewport")
        .evaluate((el) => el.scrollWidth > el.clientWidth),
    );
    assert(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      String(width),
    );
    await click("Về kích thước ban đầu");
    await p.locator(".building").first().click();
    assert((await p.locator(".townNote").textContent()).includes("film0"));
    await p.locator(".townNote button").click();
  }
  await p.setViewportSize({ width: 1440, height: 1000 });
  await click("Kho bảo hộ");
  await p.locator(".ward").screenshot({ path: "/private/tmp/maWard.png" });
  assert.deepEqual(errors, []);
  console.log("Plan controls, city zoom, house history, wardrobe OK");
} finally {
  await browser.close();
}
