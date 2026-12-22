import { mkdirSync } from "node:fs";
mkdirSync(".tools", { recursive: true });
import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  base: "/workshop/",
  preview: { host: "127.0.0.1", port: 4173 },
});
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ hasTouch: true });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const click = (a) =>
    page
      .locator('[data-a="' + a + '"]')
      .first()
      .click({ timeout: 3000 });
  const wait = async () => {
    await page.waitForSelector(".list");
    await page.evaluate(() => document.fonts.ready);
  };
  await page.goto(
    "http://127.0.0.1:" + server.config.preview.port + "/workshop/",
  );
  await page.locator(".skipStory").click();
  await wait();
  await page.waitForTimeout(700);
  await page.evaluate(() => (Math.random = () => 0.25));
  const check = async (name) => {
    const bad = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "main,nav,.list,dialog[open],dialog[open] section",
        ),
      ]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map(
          (el) => el.className + " " + el.scrollWidth + "/" + el.clientWidth,
        ),
    );
    assert.deepEqual(bad, [], name + " " + bad.join(","));
  };
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [844, 390],
    [768, 1024],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await check("home");
    if (width === 320) await page.screenshot({ path: ".tools/mobile.png" });
    for (const a of [
      "play1",
      "play2",
      "play3",
      "play4",
      "play5",
      "play6",
      "quests",
      "bag",
      "book",
      "craft",
      "settings",
    ]) {
      await click(a);
      await check(a + width);
      if (width === 320 && ["play4", "craft", "play2"].includes(a))
        await page.screenshot({ path: ".tools/" + a + ".png" });
      await click("home");
    }
    console.log(width, "OK");
  }
  const state = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("fraction-workshop-v1")),
    );
  await page.setViewportSize({ width: 375, height: 667 });
  for (let i = 1; i <= 6; i++) {
    await click("play" + i);
    await click(i === 1 ? "ans가분수" : i === 6 ? "ansgt" : "check");
    assert.match(await page.locator("#hint").innerText(), /다시/);
    if (i === 1) await click("ans진분수");
    if (i === 2) {
      for (let j = 0; j < 3; j++)
        await page.locator("[data-a=fruit" + j + "]").tap();
      await click("check");
    }
    if (i === 3) {
      await page.locator(".ruler input").focus();
      for (let j = 0; j < 3; j++) await page.keyboard.press("ArrowRight");
      await click("check");
    }
    if (i === 4 || i === 5) {
      if (i === 4) {
        await click("join");
        await page.getByLabel("자연수").fill("3");
      } else await click("split0");
      await page.getByLabel("분자").fill(i === 4 ? "1" : "13");
      await page.keyboard.press("Enter");
    }
    if (i === 6) await click("anslt");
    await page.waitForTimeout(1050);
    assert.equal((await state()).correct, i);
    if (i === 5) {
      await page.reload();
      await wait();
      await click("iI01");
      await page.evaluate(() => (Math.random = () => 0.25));
    }
    if (i !== 5) await click("home");
    console.log("game", i, "OK");
  }
  await click("settings");
  await click("mute0");
  const download = page.waitForEvent("download");
  await click("export");
  const path = await (await download).path();
  await click("mute0");
  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file]").setInputFiles(path);
  await page.waitForTimeout(700);
  await wait();
  assert((await state()).muteMusic);
  const s = await state();
  s.correct = 60;
  s.used = 0;
  s.bag = Object.fromEntries(Object.keys(s.bag).map((k) => [k, 4]));
  s.used = 5;
  s.correct = 55;
  s.slots = ["Q01_01", "Q02_01", "Q03_01"];
  await page.evaluate(
    (s) => localStorage.setItem("fraction-workshop-v1", JSON.stringify(s)),
    s,
  );
  await page.reload();
  await wait();
  await click("quests");
  await click("accept");
  for (const i of ["01", "04", "07"]) await click("iI" + i);
  await click("brew");
  await page.waitForSelector("dialog.busy", { timeout: 4000 });
  await page.reload();
  await wait();
  await page.waitForSelector("dialog.result", { timeout: 6000 });
  assert.equal((await state()).done, 1);
  await click("home");
  await click("craft");
  for (const i of ["01", "02", "03"]) await click("iI" + i);
  await click("brew");
  await page.waitForSelector("dialog.result", { timeout: 6000 });
  assert.equal((await state()).book.length, 1);
  assert.match((await state()).result.id, /^W/);
  await click("home");
  await page.waitForSelector("dialog[open]", { state: "hidden" });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await wait();
  await click("bag");
  await click("home");
  assert.equal((await state()).done, 1);
  assert.deepEqual(errors, []);
  console.log("save, import/export, quests and brewing OK");
  console.log(await page.title(), errors);
} finally {
  await browser.close();
  server.httpServer.close();
}
