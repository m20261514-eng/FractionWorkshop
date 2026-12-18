import { I, P, Q, potions, cfg, find } from "./dataLoader.ts";
import { fresh, earned, ending, type Save } from "./engine.ts";
function check(ok: unknown) {
  if (!ok) throw Error("저장 자료를 확인해 주세요.");
}
function keys(x: object, y: object) {
  check(
    JSON.stringify(Object.keys(x).sort()) ===
      JSON.stringify(Object.keys(y).sort()),
  );
}
const count = (v: number) => Number.isSafeInteger(v) && v >= 0;
export function parse(raw: string): Save {
  const s: Save = JSON.parse(raw),
    base = fresh();
  keys(s, base);
  keys(s.bag, base.bag);
  check(
    s.version === cfg.schemaVersion &&
      [s.ended, s.muteMusic, s.muteSound].every((x) => typeof x === "boolean"),
  );
  check(
    [
      s.music,
      s.sound,
      s.correct,
      s.done,
      s.used,
      ...Object.values(s.bag),
    ].every(count) &&
      s.music <= 100 &&
      s.sound <= 100 &&
      s.used <= earned(s),
  );
  for (const list of [s.slots, s.book])
    check(Array.isArray(list) && new Set(list).size === list.length);
  check(
    s.slots.length === 3 &&
      s.slots.every((x) => find(Q, x)) &&
      (s.active === "" || s.slots.includes(s.active)),
  );
  check(
    s.book.every((x) => find(P, x)) &&
      (!s.done || s.book.length) &&
      (!s.ended || ending(s)),
  );
  const spent =
    s.correct + s.used - Object.values(s.bag).reduce((a, b) => a + b, 0);
  check(
    spent >= 0 &&
      spent % 3 === 0 &&
      spent / 3 + s.done >= s.book.length &&
      (!s.done || s.correct + s.used >= 3),
  );
  const t = s.result;
  if (t !== null) {
    keys(t, { id: 0, quest: 0, gifts: 0, first: 0 });
    check(
      find(potions, t.id) &&
        typeof t.first === "boolean" &&
        (find(P, t.id) ? s.book.includes(t.id) : !t.first),
    );
    check(
      Array.isArray(t.gifts) &&
        t.gifts.every((x) => find(I, x)) &&
        t.gifts.every((x) => s.bag[x] >= t.gifts.filter((y) => x === y).length),
    );
    check(
      t.quest === ""
        ? t.gifts.length === 0 &&
            spent >= 3 &&
            find(Q, s.active)?.potionId !== t.id
        : !s.active &&
            s.done > 0 &&
            !s.slots.includes(t.quest) &&
            find(Q, t.quest)?.potionId === t.id &&
            t.gifts.length === 3,
    );
  }
  return s;
}
let raw: string | null = null;
export let state = fresh(),
  warning = "";
const key = cfg.saveKey;
export async function init() {
  try {
    await lock(() => {
      raw = localStorage.getItem(key);
      if (raw !== null) state = parse(raw);
      else write(state);
    });
  } catch {
    warning =
      "자동 저장 불가 · 현재 창에서만 진행돼요. 설정에서 파일로 보관하세요.";
  }
}
function lock(fn: () => void) {
  return navigator.locks
    ? navigator.locks.request(key, fn)
    : Promise.resolve().then(fn);
}
function write(s: Save) {
  const next = JSON.stringify(s);
  parse(next);
  localStorage.setItem(key, next);
  raw = next;
}
export async function change(fn: (s: Save) => void, restore = false) {
  await lock(() => {
    if (!warning && localStorage.getItem(key) !== raw)
      throw Error("다른 창에서 진행이 바뀌었어요. 새로고침해 주세요.");
    const copy = structuredClone(state);
    fn(copy);
    if (!warning || restore) {
      write(copy);
      warning = "";
    }
    state = copy;
  });
}
