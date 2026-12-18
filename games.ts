import { problem, types } from "./problemGenerators.ts";
import { fx } from "./audio.ts";
export const names = [
  "분수 분류하기",
  "열매 나누기",
  "리본 자르기",
  "피자 합치기",
  "피자 나누기",
  "간식 크기 비교",
];
export const btn = (label: string, action: string, cl = "", disabled = false) =>
  '<button class="' +
  cl +
  '" data-a="' +
  action +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  label +
  "</button>";
export const img = (src: string) => '<img alt="" src="./' + src + '">';
const range = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
let p = problem(1),
  wrong = 0,
  pos = 0,
  roll = false,
  fruit = new Set<number>(),
  split = new Set<number>(),
  values = ["", ""];
export function start(g: number) {
  p = problem(g);
  wrong = pos = 0;
  fruit.clear();
  split.clear();
  values = ["", ""];
  if (g === 6) roll = !roll;
}
function frac(n: string | number, q = 0) {
  return (
    '<span class="frac">' +
    (q || "") +
    "<span><b>" +
    n +
    "</b><b>" +
    p.d +
    "</b></span></span>"
  );
}
function pizza(count: number, cut = true, single = false) {
  const angle = 360 / p.d;
  return (
    '<i class="pie" style="--slice:' +
    angle +
    "deg;--end:" +
    count * angle +
    'deg">' +
    range(
      count,
      (i) =>
        '<em style="transform:rotate(' +
        i * angle +
        'deg)">' +
        (cut ? "<u></u>" : "") +
        "</em>",
    ) +
    (single ? "" : "") +
    "</i>"
  );
}
function pictures() {
  const { g, d, q, n, r } = p;
  if (q > 3) return "";
  if (g === 5)
    return (
      '<div class="row">' +
      range(q, (i) =>
        btn(
          pizza(d, split.has(i)) +
            "<small>" +
            (split.has(i) ? d + "조각" : "나누기") +
            "</small>",
          "split" + i,
          "plain",
        ),
      ) +
      "<div>" +
      pizza(r) +
      '<small style="display:block">' +
      r +
      "조각</small></div></div>"
    );
  return (
    '<div class="pieces">' +
    range(n - pos, () =>
      btn(pizza(1) + '<span class="sr">한 조각</span>', "piece", "piece"),
    ) +
    '</div><div class="row plates">' +
    range(q + 1, (i) => pizza(Math.min(d, Math.max(0, pos - i * d)))) +
    "</div>" +
    btn("한 판 합치기", "join", "", pos === n)
  );
}
function bar(n: number) {
  return (
    '<div class="bars ' +
    (roll ? "roll" : "") +
    '">' +
    range(
      Math.ceil(n / p.d),
      (i) =>
        "<div>" +
        range(
          p.d,
          (j) => '<i class="' + (i * p.d + j < n ? "filled" : "") + '"></i>',
        ) +
        "</div>",
    ) +
    "</div>"
  );
}
function hint() {
  const { g, n, d, q, r, total, a, b, m, k } = p;
  const convert = (x: number, mix: boolean) =>
    mix ? d + " × " + Math.floor(x / d) + " + " + (x % d) + " = " + x : x + "";
  if (!wrong) return "";
  switch (g) {
    case 1:
      return q
        ? "자연수와 진분수가 함께 있어요."
        : "분자 " +
            n +
            "은 분모 " +
            d +
            "보다 " +
            (n < d ? "작아요." : n === d ? "작지 않고 같아요." : "커요.");
    case 2:
      return wrong === 1
        ? total + "개를 " + d + "묶음으로 똑같이 나눠 봐요."
        : "한 묶음은 " + total / d + "개예요. " + r + "묶음을 담아 봐요.";
    case 3:
      return (
        "점선으로 " + d + "등분했어요. 왼쪽부터 " + r + "칸을 세어 보세요."
      );
    case 4:
      return wrong === 1
        ? d + "단에서 " + n + "을 넘지 않는 가장 큰 곱을 찾아요."
        : d +
            " × " +
            q +
            " = " +
            q * d +
            (q < 9 ? ", 다음 곱은 " + d * (q + 1) : "") +
            ". 남은 조각은 " +
            n +
            " − " +
            q * d +
            " = " +
            r;
    case 5:
      return (
        d +
        " × " +
        q +
        " = " +
        (wrong === 1
          ? "□. 한 판의 조각 수와 판 수를 곱해요."
          : q * d + ". 남은 " + r + "조각을 더해요.")
      );
    default:
      return (
        "분모가 같으니 분자를 비교해요. 왼쪽 " +
        convert(a, m) +
        ", 오른쪽 " +
        convert(b, k)
      );
  }
}
const input = (i: number) =>
  '<input aria-label="' +
  (i ? "분자" : "자연수") +
  '" inputmode="numeric" maxlength="2" value="' +
  values[i] +
  '">';
export function gameView() {
  const { g, n, d, q, r, total, a, b, m, k } = p;
  const eq = (html: string) => '<div class="eq">' + html + "</div>";
  const choices = (a: string[]) =>
    '<div class="row choices">' +
    a
      .map((x) =>
        btn(
          x === "<" ? "&lt;" : x,
          "ans" + (x === "<" ? "lt" : x === ">" ? "gt" : x),
        ),
      )
      .join("") +
    "</div>";
  const controls =
    btn("확인", "check", "green") +
    btn(g === 2 ? "다시 담기" : "다시 하기", "reset");
  let html = "";
  if (g === 1) html = "어떤 분수일까요?" + eq(frac(n, q)) + choices(types);
  if (g === 2) {
    const item = (i: number) =>
      btn(
        '<i class="berry"></i>' +
          '<span class="sr">열매 ' +
          (i + 1) +
          "</span>",
        "fruit" + i,
        "fruit",
      );
    html =
      "열매 " +
      total +
      "개의 " +
      frac(r) +
      ' 만큼 담아 보세요.<div class="berries"><div class="source">' +
      range(
        wrong > 1 ? d : 1,
        (j) =>
          "<div>" +
          range(wrong > 1 ? total / d : total, (l) => {
            const i = (j * total) / d + l;
            return fruit.has(i) ? '<i class="space"></i>' : item(i);
          }) +
          "</div>",
      ) +
      '</div><div class="basket">' +
      [...fruit].map(item).join("") +
      "<strong>" +
      fruit.size +
      "개</strong></div></div>" +
      controls;
  }
  if (g === 3)
    html =
      total +
      " cm의 " +
      frac(r) +
      ' 만큼 잘라 보세요.<div class="ruler"><div style="width:' +
      (pos / total) * 100 +
      '%"></div>' +
      range(
        total + 1,
        (i) =>
          '<i style="left:' +
          (100 * i) / total +
          '%" class="' +
          (wrong && i % (total / d) === 0 ? "dash" : "") +
          '"><b>' +
          i +
          "</b></i>",
      ) +
      '<input aria-label="자를 위치" type="range" min="0" max="' +
      total +
      '" value="' +
      pos +
      '"></div><div class="row">' +
      btn("−", "minus") +
      "<strong>" +
      pos +
      " cm</strong>" +
      btn("+", "plus") +
      btn("자르기", "check", "green") +
      "</div>";
  if (g === 4 || g === 5)
    html =
      (g === 4
        ? "가분수를 대분수로 바꿔 보세요."
        : "대분수를 가분수로 바꿔 보세요.") +
      eq(
        g === 4
          ? frac(n) + " = " + input(0) + frac(input(1))
          : frac(r, q) + " = " + frac(input(1)),
      ) +
      pictures() +
      "<div>" +
      controls +
      "</div>";
  if (g === 6)
    html =
      (roll ? "딸기 롤케이크" : "초코 막대과자") +
      "의 크기를 비교해요." +
      eq(
        (m ? frac(a % d, Math.floor(a / d)) : frac(a)) +
          " □ " +
          (k ? frac(b % d, Math.floor(b / d)) : frac(b)),
      ) +
      (wrong && Math.max(a, b) < 4 * d
        ? '<div class="row">' + bar(a) + bar(b) + "</div>"
        : "") +
      choices(["<", "=", ">"]);
  return (
    '<article class="game">' +
    html +
    '<div role="status" id="hint">' +
    (wrong ? "다시 도전! " + hint() : "") +
    "</div></article>"
  );
}
export function remember() {
  document.querySelectorAll<HTMLInputElement>(".eq input").forEach((x) => {
    x.value = x.value.replace(/\D/g, "");
    values[x.ariaLabel === "분자" ? 1 : 0] = x.value;
  });
}
export function act(a: string) {
  const { g, d, n, total, answer } = p;
  const toggle = (set: Set<number>, i: number) =>
    set.has(i) ? set.delete(i) : set.add(i);
  if (a.startsWith("fruit")) {
    toggle(fruit, +a.slice(5));
    fx("drop");
  }
  if (a.startsWith("split")) {
    split.add(+a.slice(5));
    fx("pizza_split");
  }
  if (a === "piece" || a === "join") {
    pos = Math.min(n, pos + (a === "piece" ? 1 : d - (pos % d)));
    fx("drop");
  }
  if (a === "reset") {
    fruit.clear();
    pos = 0;
    split.clear();
    values = ["", ""];
  }
  if (a === "plus" || a === "minus")
    pos = Math.min(total, Math.max(0, pos + (a === "plus" ? 1 : -1)));
  if (a === "check" || a.startsWith("ans")) {
    if (g === 3) fx("ribbon_cut");
    const result =
      g === 2
        ? fruit.size
        : g === 3
          ? pos
          : g === 4
            ? values.map(Number).join(",")
            : g === 5
              ? Number(values[1])
              : a.slice(3).replace("lt", "<").replace("gt", ">");
    if (String(result) === answer) return true;
    wrong++;
    fx("incorrect");
  }
  return false;
}
export function slide(el: HTMLInputElement) {
  pos = +el.value;
  el.parentElement!.querySelector("div")!.style.width =
    (pos / p.total) * 100 + "%";
  document.querySelector(".game strong")!.textContent = pos + " cm";
}
