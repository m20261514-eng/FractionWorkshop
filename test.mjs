import assert from "node:assert/strict";
import { problem, types } from "./problemGenerators.ts";
import { I, P, Q, C, W, R, find, cfg } from "./dataLoader.ts";
import {
  fresh,
  reward,
  claim,
  brew,
  recipe,
  earned,
  ending,
  certificate,
} from "./engine.ts";
import { parse } from "./saveStore.ts";
for (let g = 1; g <= 6; g++) {
  const counts = {};
  for (let i = 0; i < 10000; i++) {
    const { n, q, d, r, total, a, b, m, k, answer } = problem(g);
    assert(d >= 2 && d <= (g === 2 || g === 3 ? 8 : 9) && r > 0 && r < d);
    if (g === 1) {
      assert(q <= 5 && n <= 30);
      assert.equal(answer, types[q ? 2 : n < d ? 0 : 1]);
    }
    if (g === 2 || g === 3) {
      assert(total >= 4 && total <= (g === 2 ? 24 : 20) && total % d === 0);
      assert.equal(+answer, (total / d) * r);
    }
    if (g === 4 || g === 5) {
      assert(q >= 1 && q <= 9 && n === q * d + r && n <= 89);
      assert.equal(answer, g === 4 ? q + "," + r : String(n));
    }
    if (g === 6) {
      for (const [v, mix] of [
        [a, m],
        [b, k],
      ])
        assert(v >= 1 && v <= 89 && v < 10 * d && (!mix || (v > d && v % d)));
      assert.equal(answer, a < b ? "<" : a > b ? ">" : "=");
    }
    counts[answer] = (counts[answer] || 0) + 1;
  }
  if (g === 1 || g === 6) {
    assert.equal(Object.keys(counts).length, 3);
    assert(Object.values(counts).every((n) => n > 2900 && n < 3800));
  }
}
console.log("60,000 problems OK");
const ids = I.map((x) => x.id);
assert.equal(new Set(ids).size, 15);
assert.equal(new Set(Q.map((x) => x.id)).size, 75);
assert(Q.every((q) => find(C, q.customerId) && find(P, q.potionId)));
assert(
  C.length === 15 &&
    C.every((c) => Q.filter((q) => q.customerId === c.id).length === 5),
);
assert.equal(Object.keys(R.mapping).length, 455);
assert.equal(P.length, 20);
assert.equal(W.length, 20);
const reached = new Set();
for (const a of ids)
  for (const b of ids.filter((x) => x > a))
    for (const c of ids.filter((x) => x > b)) {
      const s = fresh(),
        list = [c, a, b];
      s.correct = 3;
      list.forEach((id) => s.bag[id]++);
      brew(s, list);
      assert.throws(() => brew(s, list));
      const id = recipe([a, b, c]);
      reached.add(id);
      assert.equal(s.result.id, id);
      assert.equal(s.book.length, find(P, id) ? 1 : 0);
      parse(JSON.stringify(s));
    }
assert.equal(reached.size, 40);
console.log("455 recipes and 75 quests OK");
const s = fresh();
for (let i = 1; i <= 100; i++) {
  reward(s);
  if (i <= 25 && i % 5 === 0) {
    assert.equal(earned(parse(JSON.stringify(s))), s.used + 1);
    claim(s, "I01");
  }
  assert.throws(() => claim(s, "I02"));
}
assert.equal(s.used, 5);
for (let i = 0; i < 60; i++) {
  const p = P[i % 20],
    q = Q.find((q) => q.potionId === p.id);
  assert.equal(recipe(p.ingredients), p.id);
  s.active = q.id;
  if (!s.slots.includes(q.id)) s.slots[0] = q.id;
  p.ingredients.forEach((id) => {
    s.bag[id]++;
    s.correct++;
  });
  brew(s, p.ingredients);
  assert.equal(s.done, i + 1);
  assert.equal(s.result.gifts.length, 3);
  assert(!s.slots.includes(q.id));
  assert.equal(certificate(s), Math.floor((i + 1) / 10) * 10);
  assert.equal(ending(s), i === 59);
  parse(JSON.stringify(s));
  s.result = null;
}
const bad = [
  { version: 2 },
  { used: 6 },
  { correct: -1 },
  { book: ["W01"] },
  { book: ["P01", "P01"] },
  { active: "bad" },
  { slots: ["x", "x", "x"] },
  { music: 101 },
  { name: "bad" },
  { bag: { ...s.bag, I01: -2 } },
  { result: { id: "bad" } },
  { ended: true, done: 59 },
];
for (const patch of bad)
  assert.throws(() => parse(JSON.stringify({ ...s, ...patch })));
assert.throws(() => parse("{"));
console.log("bonuses, transaction, certificate, ending, invalid saves OK");
import { readFileSync } from "node:fs";
import { clueText, bottlePath } from "./dataLoader.ts";
const catalog = [...I, ...C, ...P, ...W];
assert.equal(new Set(catalog.map((x) => x.id)).size, 70);
assert.equal(new Set(catalog.map((x) => x.name.replaceAll(" ", ""))).size, 70);
for (const [group, prefix] of [
  [I, "I"],
  [C, "C"],
  [P, "P"],
  [W, "W"],
]) {
  group.forEach((x, i) => {
    assert.equal(x.id, prefix + String(i + 1).padStart(2, "0"));
    assert.equal(x.name, x.name.trim().replace(/\s+/g, " "));
    if (x.icon)
      assert.equal(
        x.icon,
        "assets/" +
          (prefix === "C" ? "customers" : "ingredients") +
          "/" +
          x.id +
          ".png",
      );
    else assert.match(x.bottle, prefix === "P" ? /^B0[123]$/ : /^B0[456]$/);
    const png = readFileSync(x.icon || bottlePath(x.bottle));
    assert.equal(png.readUInt32BE(16), 128);
    assert.equal(png.readUInt32BE(20), 128);
  });
}
for (const p of P) {
  assert.deepEqual(p.clues.map((c) => c.id).sort(), p.ingredients);
  for (const c of p.clues) {
    assert.equal(typeof c.named, "boolean");
    assert.equal(
      clueText(c),
      c.named ? find(I, c.id).name : find(I, c.id).hint,
    );
    assert(
      !/매운\s*열매|화산 열매|요정 꽃|아침 이슬|별 가루/.test(clueText(c)),
    );
  }
}
console.log("70 catalog IDs, names, graphics and 60 clues OK");
