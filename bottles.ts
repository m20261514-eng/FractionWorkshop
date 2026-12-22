import { P, bottlePath } from "./dataLoader.ts";
export const bottles: Record<string, string> = {};
export async function paint() {
  async function load(id: string) {
    const i = new Image();
    i.src = bottlePath(id);
    await i.decode();
    return i;
  }
  for (const id of ["B01", "B02", "B03"]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(await load(id + "_liquid_mask"), 0, 0);
    const mask = ctx.getImageData(0, 0, 128, 128).data;
    const image = await load(id);
    for (const p of P.filter((x) => x.bottle === id)) {
      ctx.clearRect(0, 0, 128, 128);
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, 128, 128),
        v = pixels.data;
      for (let i = 0; i < v.length; i += 4) {
        if (mask[i] < 128 || !mask[i + 3]) continue;
        const t = Math.min(
          1,
          Math.max(0, Math.floor((Math.floor(i / 512) - 48) / 10) / 5),
        );
        const shade = (v[i] + v[i + 1] + v[i + 2]) / 3;
        if (shade > 235) continue;
        for (let c = 0; c < 3; c++) {
          const [a, b] = p.gradient.map((x) =>
            parseInt(x.slice(1 + c * 2, 3 + c * 2), 16),
          );
          v[i + c] = (a + (b - a) * t) * (0.65 + shade / 430);
        }
      }
      ctx.putImageData(pixels, 0, 0);
      bottles[p.id] = canvas.toDataURL();
    }
  }
}
