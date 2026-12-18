import { I, P, Q, cfg, pick, find, R } from "./dataLoader.ts";
export const nextQuest = (slots: string[]) =>
  pick(Q.filter((x) => !slots.includes(x.id))).id;
export function fresh() {
  const slots: string[] = [];
  while (slots.length < cfg.questSlotCount) slots.push(nextQuest(slots));
  return {
    version: cfg.schemaVersion,
    bag: Object.fromEntries(I.map((x) => [x.id, 0])) as Record<string, number>,
    correct: 0,
    used: 0,
    slots,
    active: "",
    done: 0,
    book: [] as string[],
    ended: false,
    music: 35,
    sound: 60,
    muteMusic: false,
    muteSound: false,
    result: null as null | {
      id: string;
      quest: string;
      gifts: string[];
      first: boolean;
    },
  };
}
export type Save = ReturnType<typeof fresh>;
export const earned = (s: Save) =>
  Math.min(
    cfg.beginnerBonusMax,
    Math.floor(s.correct / cfg.beginnerBonusEvery),
  );
export const certificate = (s: Save) =>
  s.done - (s.done % cfg.certificateInterval);
export const ending = (s: Save) =>
  s.done >= cfg.endingQuestCount && s.book.length === P.length;
function give(s: Save, id = pick(I).id) {
  if (!Object.hasOwn(s.bag, id)) throw Error();
  s.bag[id]++;
  return id;
}
export function reward(s: Save) {
  s.correct++;
  return give(s);
}
export function claim(s: Save, id: string) {
  if (s.used >= earned(s)) throw Error();
  give(s, id);
  s.used++;
}
export const recipe = (ids: string[]) =>
  (R.mapping as Record<string, string>)[[...ids].sort().join("+")];
export function brew(s: Save, ids: string[]) {
  const id = recipe(ids);
  if (
    s.result ||
    !id ||
    ids.length !== 3 ||
    new Set(ids).size !== 3 ||
    ids.some((i) => !(s.bag[i] > 0))
  )
    throw Error();
  ids.forEach((i) => s.bag[i]--);
  const first = !!find(P, id) && !s.book.includes(id);
  if (first) s.book.push(id);
  const quest = find(Q, s.active)?.potionId === id ? s.active : "";
  const gifts: string[] = [];
  if (quest) {
    s.slots[s.slots.indexOf(quest)] = nextQuest(s.slots);
    s.active = "";
    s.done++;
    while (gifts.length < cfg.questReward) gifts.push(give(s));
  }
  s.result = { id, quest, gifts, first };
}
