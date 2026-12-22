import I from "./data/ingredients.json" with { type: "json" };
import P from "./data/normal_potions.json" with { type: "json" };
import W from "./data/weird_potions.json" with { type: "json" };
import Q from "./data/quests.json" with { type: "json" };
import C from "./data/customers.json" with { type: "json" };
import R from "./data/recipes.json" with { type: "json" };
import cfg from "./data/config.json" with { type: "json" };
export { I, P, W, Q, C, R, cfg };
export const int = (a: number, b: number) =>
  a + Math.floor(Math.random() * (b - a + 1));
export const pick = <T>(a: T[]) => a[int(0, a.length - 1)];
export const find = <T extends { id: string }>(a: T[], id: string) =>
  a.find((x) => x.id === id)!;
export const potions = [...P, ...W];

export const bottlePath = (id: string) =>
  "./assets/potion_bottles/" + id + ".png";
export function clueText({ id, named }: { id: string; named: boolean }) {
  const x = find(I, id);
  return named ? x.name : x.hint;
}
