import { DataTexture, Group, Matrix4, Mesh, PlaneGeometry, Vector3, type Object3D, type Texture } from "three";
import type { Stage } from "../../../../_worlds/kit/stage";
import { drawn } from "../../../../_worlds/kit/textures";
import { Build, dress, type At } from "./build";
import { lin } from "./palette";
import { paint } from "./paint";

/* A piece of the block. Lots are built facing +z with the pavement at y 0, x
 * to the right as you look at them, and then turned to face the road.
 * -1 is the left side, 1 the right, 0 stands in the road facing you. */

type V3 = [number, number, number];
export type Bulb = { at: Vector3; r: number; color: string; lamp: number; halo: number; bright: number };
export type Glow = { at: Vector3; color: [number, number, number]; reach: number; lamp: number };
/** A window upstairs that a press switches on and off. */
export type Pane = { mesh: Mesh; from: number; count: number; at: Vector3; w: number; h: number; side: number; on: boolean };
export type Fonts = { sign: string; fat: string; deco: string; round: string; hand: string };

/** What everything on the street is built with. */
export type Kit = {
  stage: Stage;
  street: Group;
  skin: ReturnType<typeof paint>;
  bulbs: Bulb[];
  glows: Glow[];
  panes: Pane[];
  fonts: Fonts;
  /** Pictures already loaded, by address. */
  low: boolean;
};

export const FACADE = 7;
export const KERB = 3.8;
export const CURB_Y = 0.15;

export class Lot {
  group = new Group();
  b = new Build();
  private waiting: { from: number; count: number; at: Vector3; w: number; h: number; on: boolean }[] = [];
  readonly toWorld: Matrix4;

  constructor(
    readonly kit: Kit,
    readonly side: -1 | 0 | 1,
    readonly z: number,
    /** Which lamp switch this lot's lights are on. */
    readonly lamp = 0,
    x?: number,
  ) {
    this.group.position.set(x ?? side * FACADE, side ? CURB_Y : 0, z);
    this.group.rotation.y = side ? -side * (Math.PI / 2) : 0;
    this.group.updateMatrixWorld();
    this.toWorld = this.group.matrixWorld.clone();
    kit.street.add(this.group);
  }

  world(p: V3) {
    return new Vector3(...p).applyMatrix4(this.toWorld);
  }

  /** A light bulb: a bright bead and the glow round it. */
  bulb(p: V3, r: number, color: string, o: { lamp?: number; halo?: number; bright?: number } = {}) {
    this.kit.bulbs.push({ at: this.world(p), r, color, lamp: o.lamp ?? this.lamp, halo: o.halo ?? r * 14, bright: o.bright ?? 0.5 });
  }
  /** Light falling on what is near. reach: where it has dropped by two thirds. */
  glow(p: V3, color: string, power: number, reach: number, lamp = this.lamp) {
    const c = lin(color);
    this.kit.glows.push({ at: this.world(p), color: [c[0] * power, c[1] * power, c[2] * power], reach, lamp });
  }
  pane(from: number, p: V3, w: number, h: number, on: boolean) {
    this.waiting.push({ from, count: this.b.count - from, at: this.world(p), w, h, on });
  }

  /** Something drawn on a flat piece. Returns it, to redraw. */
  art(
    w: number,
    h: number,
    at: At,
    px: number,
    draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
    o: { lit?: number; lamp?: number; gloss?: number; sky?: number; double?: boolean; into?: Object3D } = {},
  ) {
    const d = drawn(this.kit.stage, Math.round(w * px), Math.round(h * px), draw);
    const m = this.sheet(w, h, at, d.texture, o);
    return { ...d, mesh: m };
  }
  sheet(w: number, h: number, at: At, tex: Texture, o: { lit?: number; lamp?: number; gloss?: number; sky?: number; double?: boolean; into?: Object3D } = {}) {
    const g = dress(new PlaneGeometry(w, h), "#ffffff", { gloss: o.gloss ?? 0.05, glow: 1, lamp: o.lamp ?? this.lamp, sky: o.sky ?? 1 });
    const m = new Mesh(g, paint("ART", { art: tex, lit: o.lit ?? 0, double: o.double }));
    if (at.p) m.position.set(...at.p);
    if (at.r) m.rotation.set(...at.r);
    if (at.s) m.scale.setScalar(typeof at.s === "number" ? at.s : 1);
    m.receiveShadow = true;
    (o.into ?? this.group).add(m);
    return m;
  }

  /** Close the building: everything added so far becomes one mesh. */
  done() {
    const m = this.b.mesh(this.kit.skin);
    this.group.add(m);
    for (const p of this.waiting) this.kit.panes.push({ ...p, mesh: m, side: this.side });
    return m;
  }
}

export const blank = () => {
  const t = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
