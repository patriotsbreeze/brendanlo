import { Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import { drawn } from "../../../_worlds/kit/textures";
import type { Kit } from "./hole";

/* Things painted by hand on boards: lettering and small pictures on canvas. */

export type Pen = CanvasRenderingContext2D;

/** A painted face w x h units, px dots to a unit. */
export function painted(kit: Kit, w: number, h: number, px: number, draw: (g: Pen, w: number, h: number) => void, o: { clear?: boolean; rough?: number } = {}) {
  const t = drawn(kit.stage, Math.round(w * px), Math.round(h * px), draw);
  const mesh = new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map: t.texture, emissive: "#fff", emissiveMap: t.texture, emissiveIntensity: 0.2, roughness: o.rough ?? 0.55, transparent: Boolean(o.clear), depthWrite: !o.clear }));
  mesh.receiveShadow = true;
  return { mesh, redraw: t.redraw };
}

/** Text no wider than max, at most size tall, on (x, y). */
export function letter(g: Pen, text: string, x: number, y: number, size: number, font: string, color: string, max = 1e9, align: CanvasTextAlign = "center", weight = "400") {
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.font = `${weight} ${size}px ${font}`;
  const w = g.measureText(text).width;
  if (w > max) g.font = `${weight} ${(size * max) / w}px ${font}`;
  g.fillStyle = color;
  g.fillText(text, x, y);
}

/** Words broken into lines no wider than max; returns the lines. */
export function lines(g: Pen, text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (line && g.measureText(next).width > max) {
      out.push(line);
      line = w;
    } else line = next;
  }
  return line ? [...out, line] : out;
}
