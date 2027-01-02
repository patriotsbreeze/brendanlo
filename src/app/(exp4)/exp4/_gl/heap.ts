import { Color, Group, Mesh, Quaternion, Vector2, Vector3, type Material } from "three";
import type { Stage } from "../../../_worlds/kit/stage";
import { damp, Spring } from "../../../_worlds/kit/motion";
import { makeShow } from "../_shows/index";
import type { Ctx, Frame, Show } from "../_shows/types";
import { glass, tubeMaterial, type Shared, type Tube } from "./crt";
import type { Letter } from "../_art/wall";
import { SETS, type SetPlan, type Spot } from "./layout";
import type { Glow } from "./light";
import { Screen } from "./screen";
import { ball } from "./sets/ball";
import { console_ } from "./sets/console";
import { cube } from "./sets/cube";
import { monitor } from "./sets/monitor";
import { pocket } from "./sets/pocket";
import { portable } from "./sets/portable";
import { silver } from "./sets/silver";
import { table } from "./sets/table";
import type { Built, Knob } from "./sets/types";

/* The heap: every set, what is on it, how it is switched on and tuned, and
 * the light it gives the room. */

function build(p: SetPlan): Built {
  switch (p.model) {
    case "console":
      return console_();
    case "silver":
      return silver();
    case "monitor":
      return monitor();
    case "portable":
      return portable(p.color);
    case "ball":
      return ball(p.color);
    case "table":
      return table(p.color, { legs: p.legs });
    case "cube":
      return cube(p.color, { strip: p.panel, ear: p.ear });
    case "pocket":
      return pocket(p.color);
  }
}

export type Turn = { mesh: Mesh; knob: Knob; angle: Spring; set: TvSet };

export class TvSet {
  group = new Group();
  tube: Mesh<ReturnType<typeof glass>, Tube>;
  body: Mesh;
  knobs: Turn[] = [];
  /** 0 off, 1 on; it takes its time either way. */
  on = 0;
  onTo = 0;
  hot = 0;
  hotTo = 0;
  snow = 0;
  /** 1 while this set shows its letter of his name. */
  wall = 0;
  /** Where the middle of the glass is, which way it looks. */
  at = new Vector3();
  out = new Vector3();
  up = new Vector3();
  size = new Vector2();
  color = new Color(0, 0, 0);

  constructor(
    readonly plan: SetPlan,
    readonly built: Built,
    readonly screen: Screen,
    mat: Material,
    shared: Shared,
    readonly letter: Letter,
  ) {
    this.body = new Mesh(built.body, mat);
    const gl = built.glass;
    this.tube = new Mesh(glass(gl.w, gl.h, 0.04, gl.bulge), tubeMaterial(shared, screen.texture, plan.model === "pocket" ? 120 : plan.ch === 8 ? 160 : 210, letter.cell));
    this.tube.position.set(gl.x, gl.y, gl.z);
    this.group.add(this.body, this.tube);
    for (const k of built.knobs) {
      const mesh = new Mesh(k.geo, mat);
      mesh.position.set(k.x, k.y, k.z);
      this.group.add(mesh);
      this.knobs.push({ mesh, knob: k, angle: new Spring(0, 4, 0.6), set: this });
    }
  }
  get show(): Show {
    return this.screen.show;
  }
  place(s: Spot) {
    this.group.position.set(s.x, s.y, s.z);
    this.group.rotation.set(0, s.ry ?? 0, s.rz ?? 0);
    this.group.scale.setScalar(s.s ?? 1);
    this.group.updateMatrixWorld(true);
    const gl = this.built.glass;
    this.at.set(gl.x, gl.y, gl.z).applyMatrix4(this.group.matrixWorld);
    const q = this.group.getWorldQuaternion(new Quaternion());
    this.out.set(0, 0, 1).applyQuaternion(q);
    this.up.set(0, 1, 0).applyQuaternion(q);
    this.size.set(gl.w, gl.h).multiplyScalar(s.s ?? 1);
  }
  step(dt: number, still: boolean) {
    const u = this.tube.material.uniforms;
    if (still) {
      this.on = this.onTo;
      this.hot = this.hotTo;
    } else {
      const rate = this.onTo > this.on ? 2.6 : 2.4;
      this.on = this.onTo > this.on ? Math.min(this.onTo, this.on + dt * rate) : Math.max(this.onTo, this.on - dt * rate);
      this.hot = damp(this.hot, this.hotTo, 14, dt);
    }
    this.snow = damp(this.snow, 0, 5, dt);
    let detune = 0;
    for (const k of this.knobs) {
      k.angle.step(dt);
      k.mesh.rotation.z = -k.angle.x;
      if (k.knob.does === "tune") {
        const step = Math.PI / 4;
        const off = k.angle.x / step - Math.round(k.angle.x / step);
        detune = Math.abs(off) * 2;
        u.uRoll.value = Math.sign(off) * Math.max(0, Math.abs(off) - 0.12) * 0.9;
      } else u.uHue.value = k.angle.x;
    }
    u.uSnow.value = Math.min(1, this.snow + detune * 0.75);
    u.uOn.value = this.on;
    u.uBright.value = 1.02 + this.hot * 0.42;
    u.uWallMix.value = this.wall;
    const g = this.wall > 0.5 ? this.letter.glow : this.show.glow;
    const k = this.on * this.on * (1 + this.hot * 0.9);
    const w = Math.min(1, this.snow);
    this.color.setRGB(g[0] * (1 - w) + 0.3 * w, g[1] * (1 - w) + 0.29 * w, g[2] * (1 - w) + 0.24 * w).multiplyScalar(k);
  }
}

export function heap(stage: Stage, glow: Glow, mat: Material, shared: Shared, ctx: Ctx, wide: boolean, letters: Letter[]) {
  const group = new Group();
  const sets = SETS.map((p, i) => {
    const small = p.ch === 8;
    const show = makeShow(p.ch, ctx, { auto: true, item: p.item });
    const screen = new Screen(stage, show, small ? 288 : 480, small ? 216 : 360);
    const s = new TvSet(p, build(p), screen, mat, shared, letters[i]);
    group.add(s.group);
    return s;
  });
  const place = (w: boolean) => {
    for (const s of sets) s.place(w ? s.plan.wide : s.plan.tall);
  };
  place(wide);
  const main = sets.filter((s) => s.plan.ch !== 8);
  const small = sets.filter((s) => s.plan.ch === 8);
  /** One slot a big set; the small ones share what is left by distance. */
  function light() {
    main.forEach((s, i) => {
      const o = glow.slots[i];
      o.at.copy(s.at).addScaledVector(s.out, 0.03);
      o.out.copy(s.out);
      o.half.copy(s.size).multiplyScalar(0.5);
      o.color.copy(s.color);
    });
    const left = glow.slots.length - main.length;
    for (let i = 0; i < left; i++) {
      const o = glow.slots[main.length + i];
      const mine = small.filter((_, k) => k % left === i);
      o.at.set(0, 0, 0);
      o.color.setRGB(0, 0, 0);
      let area = 0;
      for (const s of mine) {
        const a = s.size.x * s.size.y;
        o.at.addScaledVector(s.at, 1 / mine.length);
        o.color.r += s.color.r * a;
        o.color.g += s.color.g * a;
        o.color.b += s.color.b * a;
        area += a;
      }
      o.at.z += 0.05;
      o.color.multiplyScalar(1 / Math.max(area, 1e-6));
      o.out.set(0, 0, 1);
      o.half.set(Math.sqrt(area * 1.33) / 2, Math.sqrt(area / 1.33) / 2);
    }
  }
  let turn = 0;
  return {
    group,
    sets,
    place,
    light,
    /** Two or three screens get a new picture each frame; a pointed-at one always. */
    paint(t: number, dt: number, all = false) {
      const n = all ? sets.length : 2;
      for (const s of sets) if (s.hotTo > 0 && !all && s.on > 0) s.screen.paint(t);
      for (let i = 0; i < n; i++) {
        const s = sets[turn++ % sets.length];
        if (s.on > 0 || all) s.screen.paint(t);
      }
    },
  };
}
export type { Frame };
