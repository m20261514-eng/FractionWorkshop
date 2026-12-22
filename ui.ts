import "./scene";
import { intro, needsIntro } from "./intro.ts";
import {
  I,
  P,
  Q,
  C,
  find,
  pick,
  potions,
  clueText,
  bottlePath,
} from "./dataLoader.ts";
import { state as s, init, change, parse, warning } from "./saveStore.ts";
import { earned, certificate, ending, claim, reward, brew } from "./engine.ts";
import {
  names,
  img,
  btn,
  start,
  gameView,
  remember,
  act,
  slide,
} from "./games.ts";
import { music, fx } from "./audio.ts";
import { paint, bottles } from "./bottles.ts";
const $ = (q: string) => document.querySelector<HTMLElement>(q)!;
const dialog = document.querySelector("dialog")!;
let page = "",
  game = 0,
  busy = false,
  selected: string[] = [],
  info = "",
  quest = "",
  wins = 0,
  timer = 0;

function portrait(x: { id: string; name: string; icon: string }) {
  return (
    '<img data-id="' +
    x.id +
    '" alt="' +
    x.name +
    '" title="' +
    x.name +
    '" src="./' +
    x.icon +
    '">'
  );
}
function bottle(id: string) {
  const p = find(potions, id);
  return (
    '<img data-id="' +
    p.id +
    '" alt="' +
    p.name +
    '" src="' +
    (bottles[id] || bottlePath(p.bottle)) +
    '">'
  );
}
const item = (id: string) => portrait(find(I, id));
const target = () => find(P, find(Q, s.active)?.potionId);
const endingText =
  "전설의 마법 약사 탄생! 수많은 물약을 제조하고도 공방은 무사했습니다. 이것은 마법계의 매우 놀라운 업적입니다.";
function home() {
  $("#menu").innerHTML =
    '<h1>수상한 분수 공방</h1><div class="subtitle">✦　재료 얻기　✦</div><div class="list">' +
    names
      .map((x, i) =>
        btn(
          '<i class="icon icon' +
            i +
            '">' +
            [item("I04"), item("I01"), "", "", "", "⚖"][i] +
            "</i>" +
            x,
          "play" + (i + 1),
        ),
      )
      .join("") +
    "</div>" +
    (s.used < 5
      ? '<div class="progress">선택 보상 ' +
        (s.correct % 5) +
        " / 5　" +
        [1, 2, 3, 4, 5].map((i) => (i <= s.correct % 5 ? "◆" : "◇")).join("") +
        "</div>"
      : "");
  $("#over").innerHTML =
    (certificate(s)
      ? '<div class="award">★ 의뢰 ' + certificate(s) + "회 이상 완료</div>"
      : "") +
    '<button class="potTouch" aria-label="솥에서 물약 만들기" data-a="craft"></button>' +
    btn("물약 만들기", "craft", "brew green") +
    btn(
      "<small>오늘의 의뢰</small>" +
        (s.active ? bottle(target().id) + target().name : "의뢰 고르기"),
      "quests",
      "today",
    );
  $("nav").innerHTML = ["의뢰", "물약 도감", "재료 가방", "설정"]
    .map((x, i) =>
      btn(
        "<b>" + ["✉", "▤", "♧", "⚙"][i] + "</b>" + x,
        ["quests", "book", "bag", "settings"][i],
      ),
    )
    .join("");
  $("aside").textContent = warning;
}
function grid() {
  return (
    '<div class="grid">' +
    I.map((x) =>
      btn(
        portrait(x) +
          "<small>" +
          x.name +
          "</small><b>× " +
          s.bag[x.id] +
          "</b>",
        "i" + x.id,
        selected.includes(x.id) ? "chosen" : "",
        page === "craft" &&
          (!s.bag[x.id] || (selected.length === 3 && !selected.includes(x.id))),
      ),
    ).join("") +
    "</div>"
  );
}
function clues(id: string) {
  const p = find(P, id);
  return (
    '<div class="clues">' +
    bottle(id) +
    "<strong>" +
    p.name +
    "</strong><br>" +
    '<div class="hints">단서 · ' +
    p.clues.map(clueText).join(" / ") +
    "</div>" +
    "</div>"
  );
}
function view(): [string, string] {
  switch (page) {
    case "game":
      return [names[game - 1], gameView()];
    case "bonus":
      return [
        "원하는 재료를 골라요",
        "정답 5개 선물 · " + (s.used + 1) + "번째 선택" + grid(),
      ];
    case "graduate":
      return [
        "초심자 졸업!",
        "다섯 번의 선택을 모두 마쳤어요. 앞으로도 정답마다 재료를 받아요!<br>" +
          btn("계속하기", "home", "green"),
      ];
    case "bag": {
      const x = find(I, info) || I[0];
      return [
        "재료 가방",
        grid() +
          "<footer>" +
          item(x.id) +
          "<b>" +
          x.name +
          " · " +
          x.traits +
          "</b><br>" +
          x.description +
          "</footer>",
      ];
    }
    case "craft":
      return [
        "물약 만들기",
        (s.active ? clues(target().id) : "서로 다른 재료 3개를 골라요.") +
          grid() +
          '<div class="row">' +
          selected.map((id) => btn(item(id), "i" + id, "slot")).join("") +
          (3 - selected.length ? "빈칸 " + (3 - selected.length) : "") +
          btn("비우기", "clear") +
          btn("제조 시작", "brew", "green", selected.length !== 3) +
          "</div>",
      ];
    case "busy":
      return [
        "물약 만드는 중",
        '<div class="bubble">' +
          img("assets/objects/cauldron.png") +
          "</div>보글보글…",
      ];
    case "result": {
      const t = s.result!,
        p = find(potions, t.id),
        q = find(Q, t.quest);
      return [
        t.first ? "새로운 발견!" : q ? "의뢰 완료!" : "제조 완료",
        '<div class="result">' +
          bottle(p.id) +
          "<h2>" +
          p.name +
          "</h2>" +
          p.description +
          "</div>" +
          (q
            ? "<footer>" +
              portrait(find(C, q.customerId)) +
              "의뢰 완료! " +
              q.completionDialogue +
              "<br>선물 " +
              t.gifts.map((id) => item(id) + find(I, id).name).join(" · ") +
              "</footer>"
            : "") +
          btn("확인", "home", "green"),
      ];
    }
    case "book": {
      const x = find(P, info);
      return [
        "물약 도감　" + s.book.length + "/20",
        '<div class="grid book">' +
          P.map((p) =>
            s.book.includes(p.id)
              ? btn(
                  bottle(p.id) + "<small>" + p.name + "</small>",
                  "p" + p.id,
                  info === p.id ? "chosen" : "",
                )
              : '<div class="unknown">?</div>',
          ).join("") +
          "</div><footer>" +
          (x
            ? bottle(x.id) + "<b>" + x.name + "</b><br>" + x.description
            : "새 물약을 만들어 빈칸을 채워 보세요.") +
          "</footer>",
      ];
    }
    case "quests": {
      const q = find(Q, quest),
        c = find(C, q.customerId);
      return [
        "의뢰　" + s.done + "회 완료",
        '<div class="row guests">' +
          s.slots
            .map((id) => {
              const z = find(Q, id),
                x = find(C, z.customerId);
              return btn(
                portrait(x) +
                  "<small>" +
                  (s.active === id ? "★ " : "") +
                  x.name +
                  "</small>",
                "q" + id,
                id === quest ? "chosen" : "",
              );
            })
            .join("") +
          "</div><footer>" +
          portrait(c) +
          "<b>" +
          c.name +
          "</b><br>" +
          q.dialogue +
          "</footer>" +
          clues(q.potionId) +
          btn(
            s.active === quest ? "만들러 가기" : "의뢰 수락",
            "accept",
            "green",
          ) +
          btn("나중에", "home"),
      ];
    }
    case "end":
      return [
        "전설의 마법 약사",
        endingText + "<p>" + btn("계속하기", "home", "green") + "</p>",
      ];
    default:
      return [
        "설정",
        (["music", "sound"] as const)
          .map(
            (key, i) =>
              "<p><label>" +
              (i ? "효과음" : "배경 음악") +
              ' <input type="range" id="' +
              key +
              '" value="' +
              s[key] +
              '"></label>' +
              btn(
                (i ? s.muteSound : s.muteMusic) ? "켜기" : "끄기",
                "mute" + i,
              ) +
              "</p>",
          )
          .join("") +
          "누적 정답 " +
          s.correct +
          "개 · 의뢰 " +
          s.done +
          "회<p>이 브라우저에 자동 저장돼요. 기기를 옮기거나 기록을 지우기 전에 파일로 보관하세요.</p>" +
          btn("내보내기", "export") +
          btn("불러오기", "import") +
          btn("인트로 다시 보기", "story") +
          '<input type="file" hidden accept=".json">' +
          (s.ended ? btn("엔딩 다시 보기", "end") : ""),
      ];
  }
}
function render(next = page) {
  const changed = next !== page;
  page = next;
  if (!page) {
    dialog.close();
    home();
    music(false);
    return;
  }
  const [title, body] = view();
  dialog.className = page;
  dialog.innerHTML =
    "<header>" +
    (["busy", "bonus", "result", "graduate", "end"].includes(page)
      ? ""
      : btn("← 공방", "home")) +
    "<h2>" +
    title +
    "</h2>" +
    (page === "game" ? "<small>획득 " + wins + "개</small>" : "") +
    "</header><section>" +
    body +
    "</section>";
  if (!dialog.open) dialog.showModal();
  if (changed) dialog.scrollTop = 0;
}
function resume() {
  if (s.result) return render("result");
  if (earned(s) > s.used) return render("bonus");
  render(game ? "game" : "");
}
function result() {
  const t = s.result!;
  fx(
    t.quest
      ? "quest_complete"
      : find(P, t.id)
        ? "potion_normal"
        : "potion_weird_" + pick(["puff", "boing", "squeak"]),
  );
  if (t.quest && s.done % 10 === 0) setTimeout(() => fx("certificate"), 500);
  render("result");
}
async function run(a: string) {
  if (busy || !a) return;
  busy = true;
  try {
    if (a === "story") {
      render("");
      await intro();
      return;
    }
    fx("tap");
    if (a === "home") {
      if (page === "busy" || page === "bonus") return;
      if (page === "result") await change((x) => (x.result = null));
      if (ending(s) && !s.ended) {
        await change((x) => (x.ended = true));
        render("end");
        return;
      }
      if (page !== "graduate") game = 0;
      resume();
      return;
    }
    if (a.startsWith("play")) {
      game = +a.slice(4);
      wins = 0;
      start(game);
      music(true);
      render("game");
      return;
    }
    if (page === "game") {
      remember();
      if (act(a)) {
        let id = "";
        await change((x) => {
          id = reward(x);
        });
        wins++;
        fx("correct");
        $("#hint").innerHTML = "정답! " + item(id) + find(I, id).name + " +1";
        $("#hint").scrollIntoView({ block: "nearest" });
        setTimeout(() => fx("ingredient"), 250);
        await new Promise((r) => setTimeout(r, 850));
        start(game);
        resume();
        dialog.scrollTop = 0;
      } else {
        render();
        const focus = Array.from(dialog.querySelectorAll("button")).find(
          (b) => b.dataset.a === a,
        );
        if (a === "check")
          dialog.querySelector<HTMLInputElement>(".eq input")?.select();
        else focus?.focus({ preventScroll: true });
        if (a === "check" || a.startsWith("ans"))
          $("#hint").scrollIntoView({ block: "nearest" });
      }
      return;
    }
    if (a === "quests") {
      quest = s.active || s.slots[0];
      fx("door");
    }
    if (a === "accept") {
      await change((x) => (x.active = quest));
      a = "craft";
    }
    if (a === "clear" || a === "craft") {
      selected = [];
      a = "craft";
    }
    if (a === "bag" || a === "book") info = "";
    if (a.startsWith("qQ")) {
      quest = a.slice(1);
      render();
      return;
    }
    if (a.startsWith("iI") || a.startsWith("pP")) {
      const id = a.slice(1);
      if (page === "bonus") {
        await change((x) => claim(x, id));
        fx("ingredient");
        if (s.used === 5) render("graduate");
        else resume();
        return;
      }
      if (page === "craft") {
        selected = selected.includes(id)
          ? selected.filter((i) => i !== id)
          : [...selected, id];
        fx("drop");
      } else info = id;
      render();
      dialog.querySelector("footer")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (a === "brew") {
      await change((x) => brew(x, selected));
      render("busy");
      fx("bubble");
      await new Promise((r) => setTimeout(r, 2900));
      result();
      return;
    }
    if (a.startsWith("mute")) {
      const key = a === "mute0" ? "muteMusic" : "muteSound";
      await change((x) => (x[key] = !x[key]));
      music();
      render();
      return;
    }
    if (a === "export") {
      const link = document.createElement("a");
      link.download = "분수공방.json";
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(s)], { type: "application/json" }),
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      return;
    }
    if (a === "import") {
      dialog.querySelector<HTMLInputElement>("input[type=file]")!.click();
      return;
    }
    render(a);
  } catch (e) {
    alert("진행을 저장하지 못했어요. " + (e as Error).message);
  } finally {
    busy = false;
  }
}
document.onclick = (e) => {
  const b = (e.target as Element).closest("button");
  if (b?.isConnected) void run(b.dataset.a!);
};
dialog.oncancel = (e) => {
  e.preventDefault();
  void run("home");
};
dialog.oninput = (e) => {
  const x = e.target as HTMLInputElement;
  if (x.closest(".ruler")) slide(x);
  else remember();
};
dialog.onchange = async (e) => {
  const x = e.target as HTMLInputElement;
  try {
    if (x.type === "file") {
      const f = x.files?.[0];
      if (!f) return;
      x.value = "";
      if (f.size > 50000) throw Error();
      const copy = parse(await f.text());
      if (confirm("현재 기록을 파일의 기록으로 교체할까요?")) {
        await change((y) => Object.assign(y, copy), true);
        location.reload();
      }
    } else if (x.id === "music" || x.id === "sound") {
      await change((y) => (y[x.id as "music" | "sound"] = +x.value));
      music();
    }
  } catch {
    alert("파일이나 저장 공간을 확인해 주세요. 기존 기록은 그대로예요.");
  }
};
dialog.onkeydown = (e) => {
  if (
    page === "game" &&
    e.key === "Enter" &&
    (e.target as Element).matches("input")
  ) {
    e.preventDefault();
    void run("check");
  }
};
let drag: HTMLElement | null = null;
dialog.onpointerdown = (e) => {
  const b = (e.target as Element).closest<HTMLElement>(
    ".fruit,.piece,.bag .grid button",
  );
  if (!b) return;
  drag = b;
  b.setPointerCapture(e.pointerId);
  if (page === "bag") timer = window.setTimeout(() => run(b.dataset.a!), 500);
};
dialog.onpointerup = (e) => {
  clearTimeout(timer);
  if (!drag) return;
  const b = drag;
  drag = null;
  const dest = document.elementFromPoint(e.clientX, e.clientY);
  if (
    (b.closest(".source") && dest?.closest(".basket")) ||
    (b.closest(".basket") && dest?.closest(".source")) ||
    (b.matches(".piece") && dest?.closest(".plates"))
  )
    void run(b.dataset.a!);
};
dialog.onpointercancel = () => {
  clearTimeout(timer);
  drag = null;
};
async function boot() {
  const first = needsIntro();
  await init();
  await paint();
  if (first && !s.result && earned(s) === s.used && !ending(s)) await intro();
  home();
  if (ending(s) && !s.ended && !s.result) {
    await change((x) => (x.ended = true));
    render("end");
  } else resume();
}
void boot();
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => console.warn("오프라인 보관을 사용할 수 없습니다."));
