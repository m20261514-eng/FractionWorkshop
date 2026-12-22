import { fx } from "./audio.ts";
import { cfg } from "./dataLoader.ts";
import "./intro.css";

const key = "fraction-workshop-intro-v1";
export function needsIntro() {
  try {
    const seen = localStorage.getItem(key);
    if (seen) return seen === "pending";
    // Returning players with pre-intro progress can replay from Settings.
    if (localStorage.getItem(cfg.saveKey) !== null) {
      localStorage.setItem(key, "seen");
      return false;
    }
    localStorage.setItem(key, "pending");
  } catch {}
  return true;
}
const story = [
  "깊은 숲속, 조금 수상한 마법 공방이 문을 열었어요.",
  "이곳에는 특별한 물약을 원하는 손님들이 찾아온답니다.",
  "분수 미니게임을 풀어 마법 재료를 모으고, 손님의 의뢰에 맞는 재료 3개를 솥에 넣어 보세요.",
  "보글보글! 신비한 물약이 완성될 거예요.",
  "물론, 가끔은 아주 괴상한 물약이 만들어질 수도 있답니다.",
  "방귀가 멈추지 않거나, 머리에서 버섯이 자라거나…",
  "쉿! 그것도 나름대로 훌륭한 마법 실험이니까요.",
  "자, 오늘도 공방을 무사히 운영해 볼까요?",
];
export function intro(): Promise<void> {
  return new Promise((resolve) => {
    const root = document.createElement("dialog");
    root.className = "story";
    root.setAttribute("aria-labelledby", "storyTitle");
    root.innerHTML = `<div class="motes" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => '<i style="left:' + ((i * 47) % 100) + "%;top:" + ((i * 29) % 100) + "%;animation-delay:-" + i * 0.47 + 's"></i>').join("")}</div>
 <button class="skipStory">건너뛰기 ›</button>
 <div class="scrollCase">
 <div class="parchment">
 <div class="vellum">
 <h2 id="storyTitle">수상한 분수 공방</h2>
 <div class="tale" aria-live="polite"></div>
 <div class="storyActions"></div>
 </div></div>
 <div class="rod topRod"></div><div class="rod bottomRod"></div>
 <div aria-hidden="true" class="wax"><span>✦</span></div></div>`;
    document.body.append(root);
    const tale = root.querySelector<HTMLElement>(".tale")!,
      actions = root.querySelector<HTMLElement>(".storyActions")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size =
      innerHeight < 460 || innerWidth < 370
        ? 2
        : innerWidth < 740 || innerHeight < 760
          ? 4
          : 8;
    const timers: number[] = [];
    let offset = 0,
      closing = false;
    function later(ms: number, fn: () => void) {
      timers.push(window.setTimeout(fn, reduced ? 0 : ms));
    }
    function leave() {
      if (closing) return;
      closing = true;
      timers.forEach(clearTimeout);
      try {
        localStorage.setItem(key, "seen");
      } catch {}
      fx("intro-door");
      root.classList.add("leaving");
      later(410, () => {
        root.close();
        root.remove();
        resolve();
      });
    }
    function show() {
      tale.style.visibility = "visible";
      const last = offset + size >= story.length;
      tale.innerHTML = story
        .slice(offset, offset + size)
        .map(
          (line, i) =>
            '<p style="animation-delay:' + i * 0.38 + 's">' + line + "</p>",
        )
        .join("");
      tale.scrollTop = 0;
      actions.innerHTML =
        (offset ? '<button class="previous">이전</button>' : "") +
        (size < 8
          ? "<span>" + (1 + offset / size) + " / " + 8 / size + "</span>"
          : "") +
        '<button class="enterStory">' +
        (last ? "공방 문 열기" : "다음 장") +
        "</button>";
      const next = actions.querySelector<HTMLButtonElement>(".enterStory")!;
      next.hidden = true;
      later(size * 380, () => {
        next.hidden = false;
      });
      next.onclick = () => {
        if (last) leave();
        else {
          offset += size;
          show();
        }
      };
      const prev = actions.querySelector<HTMLButtonElement>(".previous");
      if (prev)
        prev.onclick = () => {
          offset -= size;
          show();
        };
      fx("intro-magic");
    }
    root.querySelector<HTMLButtonElement>(".skipStory")!.onclick = leave;
    root.oncancel = (e) => {
      e.preventDefault();
      leave();
    };
    tale.innerHTML = story
      .slice(0, size)
      .map((line) => "<p>" + line + "</p>")
      .join("");
    tale.style.visibility = "hidden";
    root.showModal();
    later(320, () => fx("intro-bell"));
    later(960, () => {
      root.classList.add("unroll");
      fx("intro-paper");
    });
    later(1920, show);
  });
}
