import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".tools", { recursive: true });
const server = process.argv[2]
  ? null
  : await preview({
      base: "/FractionWorkshop/",
      preview: { host: "127.0.0.1", port: 4182 },
    });
const url =
  process.argv[2] ||
  "http://127.0.0.1:" + server.config.preview.port + "/FractionWorkshop/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ hasTouch: true });
  const errors = [];
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.location().url + msg.text());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.setDefaultTimeout(14000);
  await p.addInitScript(() => {
    window.sounds = [];
    document.addEventListener("play", () => {}, true);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("intro-"))
        window.sounds.push([this.src.split("/").pop(), this.volume]);
      return play.call(this);
    };
  });
  const click = (a) => p.locator(a).first().click();
  const main = () => p.waitForSelector(".list");
  const gameSave = () =>
    p.evaluate(() => localStorage.getItem("fraction-workshop-v1"));
  for (const [width, height] of [
    [1366, 768],
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [844, 390],
    [768, 1024],
  ]) {
    await p.setViewportSize({ width, height });
    if (width !== 1366) await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto(url);
    await p.waitForSelector("dialog.story");
    if (width === 1366) await p.keyboard.press("Shift");
    let count = 0;
    while (true) {
      const next = p.locator(".enterStory");
      await next.waitFor();
      await p.evaluate(() => document.fonts.ready);
      if (width === 1366) await p.waitForTimeout(500);
      const metrics = await p.evaluate(() => {
        const b = document.querySelector(".enterStory").getBoundingClientRect(),
          t = document.querySelector(".tale");
        return [
          b.top >= 0 &&
            b.bottom <= innerHeight &&
            t.scrollWidth <= t.clientWidth + 1,
          t.scrollHeight - t.clientHeight,
          document.fonts.check("700 21px Maru"),
          document.fonts.check("400 17px Maru"),
        ];
      });
      assert(metrics[0] && metrics[2] && metrics[3], JSON.stringify(metrics));
      if (!count) await p.screenshot({ path: ".tools/story" + width + ".png" });
      count += await p.locator(".tale p").count();
      const done = (await next.innerText()) === "공방 문 열기";
      await next.click();
      if (done) break;
    }
    assert.equal(count, 8);
    await main();
    console.log("intro", width, "OK");
    if (width === 1366) {
      const played = await p.evaluate(() => window.sounds);
      console.log(played);
      assert(played.some((x) => x[0] === "intro-paper.wav"));
      assert(played.some((x) => x[0] === "intro-magic.wav"));
      assert(played.some((x) => x[0] === "intro-door.wav"));
    }
    const saved = await gameSave();
    await p.reload();
    await main();
    assert.equal(await gameSave(), saved);
    await click("[data-a=settings]");
    await click("[data-a=story]");
    await click(".skipStory");
    await main();
    assert.equal(await gameSave(), saved);
    await p.evaluate(() => localStorage.clear());
  }
  const old = await p.evaluate(() => {
    const v = {
      version: 1,
      bag: Object.fromEntries(
        Array.from({ length: 15 }, (_, i) => [
          "I" + String(i + 1).padStart(2, "0"),
          4,
        ]),
      ),
      correct: 55,
      used: 5,
      slots: ["Q01_01", "Q02_01", "Q03_01"],
      active: "Q01_01",
      done: 18,
      book: ["P01", "P03"],
      ended: false,
      music: 20,
      sound: 17,
      muteMusic: true,
      muteSound: true,
      result: null,
    };
    localStorage.setItem("fraction-workshop-v1", JSON.stringify(v));
    return JSON.stringify(v);
  });
  await p.reload();
  await main();
  assert.equal(await gameSave(), old);
  await click("[data-a=settings]");
  await click("[data-a=story]");
  await click(".skipStory");
  await main();
  assert.deepEqual(await p.evaluate(() => window.sounds), []);
  assert.equal(await gameSave(), old);
  await click("nav [data-a=quests]");
  assert.equal(await p.locator(".guests button").count(), 3);
  await click("[data-a=home]");
  await click("[data-a=play1]");
  await p.waitForSelector(".frac");
  assert.deepEqual(errors, []);
  console.log("v1 save, muted replay, quests, game and console OK", url);
} finally {
  await browser.close();
  server?.httpServer.close();
}
