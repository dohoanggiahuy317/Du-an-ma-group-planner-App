import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, city] of [
    [1440, ""],
    [390, "Hà Nội"],
    [320, "TP. Hồ Chí Minh"],
    [820, "Đà Nẵng"],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height: 920 },
      hasTouch: width < 900,
      isMobile: width < 900,
    });
    p.setDefaultTimeout(6500);
    await p.addInitScript(() => (sessionStorage.actor = "1"));
    await p.route("**/__demo/rpc", async (route) => {
      if (route.request().postDataJSON().action !== "read")
        return route.fulfill({ json: {} });
      const response = await route.fetch();
      const json = await response.json();
      if (city && json.members)
        json.members.forEach((m, i) => (m.city = i ? city : "TP. Hồ Chí Minh"));
      await route.fulfill({ response, json });
    });
    await p.goto("http://127.0.0.1:5173/");
    const pins = p.locator(".marker button");
    await pins.nth(1).waitFor();
    const frame = p.locator(".world image").first();
    assert(Number(await frame.getAttribute("width")) > 360);
    await p.evaluate(async () => {
      const im = new Image();
      im.src = document.querySelector(".world image").getAttribute("href");
      await im.decode();
    });
    await p
      .locator(".scene")
      .screenshot({ path: "/private/tmp/maFit" + width + ".png" });
    const first = await pins.first().boundingBox(),
      second = await pins.nth(1).boundingBox();
    assert(
      first.x + first.width <= second.x ||
        Math.abs(first.y - second.y) >= first.height,
    );
    await p.getByRole("button", { name: "Toàn thế giới" }).click();
    assert.equal(await frame.getAttribute("width"), "360");
    await p.getByRole("button", { name: "Theo nhóm" }).click();
    assert(Number(await frame.getAttribute("width")) > 360);
    console.log(
      width,
      await pins.evaluateAll((els) => els.map((el) => el.title)),
      await frame.getAttribute("width"),
    );
    await p.close();
  }
} finally {
  await browser.close();
}
