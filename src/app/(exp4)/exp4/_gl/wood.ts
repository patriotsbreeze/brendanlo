import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import type { Stage } from "../../../_worlds/kit/stage";
import { seeded } from "../../../_worlds/kit/motion";

/* Walnut, as a picture that repeats: long grain along x, a few cathedral
 * figures, pores. Used over a darker color, so it is kept light. */
export function walnut(stage: Stage) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const im = g.createImageData(S, S);
  const rnd = seeded(7);
  // value noise that wraps
  const N = 64;
  const lat = Float32Array.from({ length: N * N }, rnd);
  const noise = (x: number, y: number, px: number, py: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const at = (a: number, b: number) => lat[(((b % py) + py) % py) * N + (((a % px) + px) % px)];
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
  };
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      const warp = noise(u * 3, v * 5, 3, 5) * 0.9 + noise(u * 7, v * 11, 7, 11) * 0.25;
      const rings = 0.5 + 0.5 * Math.sin((v * 9 + warp * 1.6) * Math.PI * 2);
      const fine = noise(u * 6, v * 64, 6, 64);
      const fibre = noise(u * 20, v * 64 * 3, 20, 64);
      const pore = Math.max(0, noise(u * 40, v * 64 * 2, 40, 64) - 0.78) * 3;
      const k = 0.34 + rings ** 1.5 * 0.34 + (fine - 0.5) * 0.3 + (fibre - 0.5) * 0.2 - pore * 0.35;
      const i = (y * S + x) * 4;
      im.data[i] = 255 * Math.min(1, Math.max(0.12, 0.42 + k * 0.62));
      im.data[i + 1] = 255 * Math.min(1, Math.max(0.1, 0.36 + k * 0.6));
      im.data[i + 2] = 255 * Math.min(1, Math.max(0.08, 0.3 + k * 0.58));
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
  return t;
}
