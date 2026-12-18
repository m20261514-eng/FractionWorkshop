import { state as s } from "./saveStore.ts";
let started = false,
  game = false;
const bg = ["main", "game"].map((name) => {
  const a = new Audio("./assets/audio/bgm/bgm-" + name + ".m4a");
  a.loop = true;
  return a;
});
const playing = new Set<HTMLAudioElement>();
export function music(inGame = game) {
  game = inGame;
  bg.forEach((a, i) => {
    a.volume = s.music / 100;
    if (started && !document.hidden && !s.muteMusic && i === +game)
      a.play().catch(() => {});
    else a.pause();
  });
  if (document.hidden || s.muteSound)
    playing.forEach((a) => {
      a.pause();
      playing.delete(a);
    });
}
export function fx(name: string) {
  if (document.hidden || s.muteSound || !started) return;
  const a = new Audio("./assets/audio/sfx/" + name + ".wav");
  a.volume = s.sound / 100;
  playing.add(a);
  a.onended = () => playing.delete(a);
  a.play().catch(() => playing.delete(a));
}
document.addEventListener("visibilitychange", () => music());
for (const e of ["pointerdown", "keydown"])
  document.addEventListener(
    e,
    () => {
      started = true;
      music();
    },
    { once: true },
  );
