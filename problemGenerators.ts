import { int } from "./dataLoader.ts";
export const types = ["진분수", "가분수", "대분수"];
export function problem(g: number) {
  let d = int(2, g === 2 || g === 3 ? 8 : 9),
    r = int(1, d - 1),
    q = int(1, 9),
    n = q * d + r,
    total = 0,
    a = 0,
    b = 0,
    m = false,
    k = false,
    answer = "";
  if (g === 1) {
    const t = int(0, 2);
    q = t === 2 ? int(1, 5) : 0;
    n = t === 1 ? int(d, 30) : r;
    answer = types[t];
  } else if (g === 2 || g === 3) {
    total = int(Math.ceil(4 / d), Math.floor((g === 2 ? 24 : 20) / d)) * d;
    answer = String((total / d) * r);
  } else if (g === 4) answer = q + "," + r;
  else if (g === 5) answer = String(n);
  else {
    const sign = int(-1, 1),
      max = 10 * d - 1;
    a = int(1, max - (sign === 0 ? 0 : 1));
    b = sign === 0 ? a : int(a + 1, max);
    if (sign === 1) [a, b] = [b, a];
    const mixed = (x: number) => x > d && x % d !== 0 && !!int(0, 1);
    m = mixed(a);
    k = mixed(b);
    answer = a === b ? "=" : a < b ? "<" : ">";
  }
  return { g, d, r, q, n, total, a, b, m, k, answer };
}
