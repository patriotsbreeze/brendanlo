import { BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator, Scene, type Material } from "three";
import type { Stage } from "../../../_worlds/kit/stage";
import { drawn } from "../../../_worlds/kit/textures";
import { seeded } from "../../../_worlds/kit/motion";
import type { Built } from "./sets/types";
import { PLACES, WALL_Z, type Spot } from "./layout";
import { Parts, type Stuff } from "./parts";

/* Panelling, ceiling, the little high window, and the shade the heap throws
 * on what is behind and under it. */

export const FLOOR = { x: 5.2, z0: WALL_Z, z1: 6.2 };

export function panelling(mat: Material, wide: boolean) {
  const rnd = seeded(41);
  const p = new Parts();
  const { wall: H, half: X } = PLACES[wide ? "wide" : "tall"];
  let x = -X;
  while (x < X) {
    const w = [0.12, 0.2, 0.28][Math.floor(rnd() * 3)];
    const tone = 0.8 + rnd() * 0.4;
    const c = new Color("#7d4a2a").multiplyScalar(tone);
    // each board is its own cut of the picture: moved along the grain
    p.slab(w - 0.004, H, 0.02, 0.002, { color: `#${c.getHexString()}`, rough: 0.4 + rnd() * 0.12, pat: "planks" }, { x: x + w / 2, y: H / 2, z: WALL_Z }, 0.0044);
    x += w;
  }
  const trim: Stuff = { color: "#5a2a10", rough: 0.36, pat: "wood" };
  p.slab(X * 2, 0.11, 0.03, 0.004, trim, { y: 0.055, z: WALL_Z + 0.022 }, 0.008);
  p.slab(X * 2, 0.05, 0.05, 0.004, trim, { y: H - 0.025, z: WALL_Z + 0.04 }, 0.01);
  return new Mesh(p.done(), mat);
}

/** A picture of where the heap keeps the light off, soft at the edges. */
function shadeOf(stage: Stage, rects: { x: number; y: number; w: number; h: number; a: number; blur: number }[], X: number, Y0: number, Y1: number, flip: boolean) {
  const S = 512;
  const sx = S / (2 * X);
  const sy = S / (Y1 - Y0);
  return drawn(stage, S, S, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, S, S);
    for (const r of rects) {
      g.filter = `blur(${Math.round(r.blur * sx)}px)`;
      g.fillStyle = `rgba(0,0,0,${r.a})`;
      const top = flip ? Y1 - r.y - r.h / 2 : r.y - r.h / 2 - Y0;
      g.fillRect((r.x - r.w / 2 + X) * sx, top * sy, r.w * sx, r.h * sy);
    }
    g.filter = "none";
  }).texture;
}

export function shades(stage: Stage, sets: { at: Spot; built: Built }[], extra: { x: number; z: number; w: number; d: number }[]) {
  const floor: Parameters<typeof shadeOf>[1] = [];
  const wall: Parameters<typeof shadeOf>[1] = [];
  for (const { at, built } of sets) {
    const s = at.s ?? 1;
    const w = built.w * s;
    const h = built.h * s;
    const d = built.d * s;
    if (at.y < 0.05) {
      floor.push({ x: at.x, y: at.z - d / 2 - 0.05, w: w * 1.02, h: d + 0.2, a: 0.8, blur: 0.06 });
      floor.push({ x: at.x, y: at.z - d / 2, w: w * 0.98, h: d + 0.03, a: 0.9, blur: 0.02 });
    }
    wall.push({ x: at.x, y: at.y + h / 2, w: w * 1.0, h: h * 1.02, a: 0.55, blur: 0.16 });
    wall.push({ x: at.x, y: at.y + h / 2 - 0.05, w: w * 0.9, h: h * 0.95, a: 0.6, blur: 0.08 });
  }
  for (const e of extra) floor.push({ x: e.x, y: e.z, w: e.w, h: e.d, a: 0.75, blur: 0.05 });
  const floorT = shadeOf(stage, floor, FLOOR.x, FLOOR.z0, FLOOR.z1, true) as CanvasTexture;
  // the floor is looked up by z, row 0 at the far wall
  const wallT = shadeOf(stage, wall, 3, 0, 5, true);
  const m = new Mesh(new PlaneGeometry(6, 5), new MeshBasicMaterial({ color: "#1a0803", transparent: true, alphaMap: null, depthWrite: false, toneMapped: false }));
  m.material.onBeforeCompile = (s) => {
    s.uniforms.uShade = { value: wallT };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vU;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvU = uv;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vU; uniform sampler2D uShade;")
      .replace("#include <color_fragment>", "diffuseColor.a = (1. - texture2D(uShade, vU).r) * .92;");
  };
  m.position.set(0, 2.5, WALL_Z + 0.006);
  m.renderOrder = 1;
  return { floor: floorT, wall: m, wallT };
}

/** Out there: a street lamp, wet grass at the level of your eyes, and now and
 * then a car. */
export function window_(stage: Stage, mat: Material) {
  const g = new Group();
  const w = 0.92;
  const h = 0.4;
  const view = drawn(stage, 512, 224, (c, W, H) => {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0c2a30");
    sky.addColorStop(0.6, "#1b4a4a");
    sky.addColorStop(1, "#3d5a40");
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    // houses across the road, lamps in two windows
    c.fillStyle = "#0a1f24";
    c.fillRect(0, 96, 150, 90);
    c.beginPath();
    c.moveTo(-10, 98);
    c.lineTo(70, 48);
    c.lineTo(160, 98);
    c.fill();
    c.fillRect(300, 110, 230, 80);
    c.fillStyle = "#e8a13c";
    c.fillRect(48, 118, 18, 22);
    c.fillRect(420, 128, 15, 20);
    const lamp = c.createRadialGradient(232, 58, 2, 232, 58, 120);
    lamp.addColorStop(0, "#ffe2a8");
    lamp.addColorStop(0.08, "#f6b45a");
    lamp.addColorStop(0.35, "rgba(214,120,40,.4)");
    lamp.addColorStop(1, "rgba(214,120,40,0)");
    c.fillStyle = lamp;
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#081a1c";
    c.fillRect(229, 60, 5, 130);
    const rnd = seeded(5);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * W;
      const t = 26 + rnd() * 54;
      c.strokeStyle = rnd() > 0.75 ? "#6d8a3a" : rnd() > 0.5 ? "#23422c" : "#12302a";
      c.lineWidth = 2 + rnd() * 2.5;
      c.beginPath();
      c.moveTo(x, H);
      c.quadraticCurveTo(x + (rnd() - 0.5) * 12, H - t * 0.6, x + (rnd() - 0.5) * 34, H - t);
      c.stroke();
    }
  });
  const pane = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: view.texture, toneMapped: false }));
  pane.position.z = -0.012;
  const p = new Parts();
  const wood: Stuff = { color: "#8a4820", rough: 0.36, pat: "wood" };
  const t = 0.055;
  p.slab(w + t * 2, t, 0.09, 0.004, wood, { y: h / 2 + t / 2, z: 0.05 }, 0.01);
  p.slab(w + t * 2 + 0.06, t * 0.8, 0.12, 0.004, wood, { y: -h / 2 - t / 2, z: 0.08 }, 0.01);
  for (const s of [-1, 1]) p.slab(t, h, 0.09, 0.004, wood, { x: s * (w / 2 + t / 2), z: 0.05 }, 0.01);
  p.slab(0.018, h, 0.03, 0.002, wood, { z: 0.02 }, 0.004);
  p.slab(0.05, 0.014, 0.02, 0.004, { color: "#d9a441", rough: 0.3, metal: 1 }, { y: -h / 2 + 0.02, z: 0.012 }, 0.004);
  g.add(pane, new Mesh(p.done(), mat));
  return { group: g, pane };
}

/** What shiny things see: a dark warm room with a few lit shapes in front. */
export function reflections(stage: Stage) {
  const s = new Scene();
  const room = new Mesh(new BoxGeometry(12, 6, 12), new MeshStandardMaterial({ color: "#000", emissive: "#2a1006", emissiveIntensity: 1, side: 1 }));
  room.position.y = 2;
  s.add(room);
  const lit = (color: string, k: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), side: 2 }));
    m.position.set(x, y, z);
    m.lookAt(0, 1, 0);
    s.add(m);
  };
  lit("#f4b46a", 5, 1.6, 3.2, -4.6, 2.6, 4.2); // light from the stairs
  lit("#c0522a", 1.4, 9, 4, 0, -0.9, 4); // the shag, lit
  lit("#2f8a84", 1.6, 2.4, 1, 4.8, 2.8, 2.6);
  lit("#f0a050", 3, 1, 0.5, 3.6, 4, -2);
  const pm = new PMREMGenerator(stage.renderer);
  const rt = pm.fromScene(s, 0.03);
  pm.dispose();
  s.traverse((n) => {
    const m = n as Mesh;
    m.geometry?.dispose();
    (m.material as Material | undefined)?.dispose();
  });
  stage.scene.environment = rt.texture;
  stage.scene.environmentIntensity = 0.55;
  return () => rt.dispose();
}
