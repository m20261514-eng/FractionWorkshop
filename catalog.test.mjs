import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { I, C, Q, P, W, cfg } from "./dataLoader.ts";
import { fresh } from "./engine.ts";
const server = await preview({
  base: "/FractionWorkshop/",
  preview: { host: "127.0.0.1", port: 4190 },
});
const b = await chromium.launch({ channel: "chrome" });
try {
  const page = await b.newPage({ viewport: { width: 375, height: 667 } });
  const url =
    "http://127.0.0.1:" + server.config.preview.port + "/FractionWorkshop/";
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const seed = {
    ...fresh(),
    correct: 58,
    used: 5,
    done: 20,
    book: P.map((x) => x.id),
    bag: Object.fromEntries(I.map((x) => [x.id, 4])),
  };
  await page.goto(url);
  const load = async (patch) => {
    await page.evaluate(
      ([key, s]) => {
        localStorage.setItem(key, JSON.stringify(s));
        localStorage.setItem("fraction-workshop-intro-v1", "seen");
      },
      [cfg.saveKey, { ...seed, ...patch }],
    );
    await page.reload();
    await page.waitForSelector(".list");
  };
  const click = (a) =>
    page
      .locator('[data-a="' + a + '"]')
      .first()
      .click();
  const seen = new Set(),
    colors = new Set();
  async function check(group) {
    const rows = await page
      .locator("dialog[open] img[data-id]")
      .evaluateAll((els) =>
        Promise.all(
          els.map(async (x) => {
            await x.decode();
            return [
              x.dataset.id,
              x.alt,
              x.src,
              x.naturalWidth,
              x.closest("button,div.result,footer")?.textContent,
            ];
          }),
        ),
      );
    for (const x of group) {
      const row = rows.find((r) => r[0] === x.id);
      assert(
        row && row[1] === x.name && row[3] === 128 && row[4].includes(x.name),
        x.id,
      );
      if (x.kind === "normal") {
        assert(row[2].startsWith("data:image/png"));
        colors.add(row[2]);
      } else assert(row[2].endsWith(x.icon || "/" + x.bottle + ".png"));
      seen.add(x.id);
    }
  }
  await load({});
  await click("bag");
  await check(I);
  await click("home");
  await click("book");
  await check(P);
  assert.equal(colors.size, 20);
  for (let i = 0; i < 15; i += 3) {
    const customers = C.slice(i, i + 3);
    await load({
      slots: customers.map((x) => Q.find((y) => y.customerId === x.id).id),
    });
    await click("quests");
    await check(customers);
  }
  for (const x of W) {
    await load({ result: { id: x.id, first: false, gifts: [], quest: "" } });
    await page.waitForSelector("dialog.result");
    await check([x]);
  }
  assert.equal(seen.size, 70);
  assert.deepEqual(errors, []);
  console.log(
    "Chrome rendered 70 matching names and icons including 20 distinct tinted potions",
  );
} finally {
  await b.close();
  server.httpServer.close();
}
