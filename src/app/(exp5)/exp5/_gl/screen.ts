import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { easeInOut } from "../../../_worlds/kit/motion";
import { picture } from "../../../_worlds/kit/textures";
import type { Paint } from "../_lib/look";
import type { Bench, Part } from "./bench";
import { all, at, box, move, roundRect, sawn, turned, type Geo } from "./shapes";

/* His real screens, on a phone that belongs to the toy: a thick painted board
 * with the screen let into it, on a turned foot. A press slides on to the
 * next picture. */

export type Screen = {
  part: Part;
  /** The board, screen and all, for turning it. */
  board: Group;
  show(i: number, now?: boolean): void;
  readonly on: number;
  step(dt: number): boolean;
  /** Fetch the pictures; the first shows as soon as it is there. */
  load(): Promise<void>;
  setTexture(i: number, t: Texture): void;
  dispose(): void;
};

export function screen(
  b: Bench,
  o: { shots: string[]; count?: number; aspect: number; w: number; x: number; z: number; ry: number; paint: Paint; foot?: Paint; lift?: number; onTap?: (u: number, v: number) => boolean | void },
): Screen {
  const W = o.w;
  const H = W / o.aspect;
  const M = 0.17;
  const rad = o.aspect < 1 ? 0.36 : 0.2;
  const lift = o.lift ?? 0.5;
  const outer = roundRect(W + M * 2, H + M * 2, rad + M * 0.8, 10);
  const inner = roundRect(W, H, rad, 10);
  const geos: Geo[] = [
    // the frame's front is painted and its edge is left as wood
    sawn(outer, 0.42, { paint: o.paint, bare: (n) => Math.abs(n.z) < 0.35, grain: "y" }, { holes: [inner], bevel: 0.06 }),
    at(sawn(roundRect(W + M, H + M, rad, 6), 0.1, { paint: "navy" }, { bevel: 0.02 }), 0, 0, -0.12),
  ];
  all(geos, 0, H / 2 + M + lift, 0, -0.06);
  const foot: Geo[] = [
    at(box(Math.min(W * 0.8, 3), 0.3, 1.5, { paint: o.foot ?? "cream", bare: "x" }, 0.1), 0, 0.15, 0),
    at(turned([[0, 0], [0.24, 0], [0.24, lift + 0.4], [0, lift + 0.4]], { grain: "y" }), -W * 0.22, 0.2, -0.3),
    at(turned([[0, 0], [0.24, 0], [0.24, lift + 0.4], [0, lift + 0.4]], { grain: "y" }), W * 0.22, 0.2, -0.3),
  ];
  const part = b.part([...geos, ...foot], { x: o.x, z: o.z, ry: o.ry, h: H + lift + 1, late: 0.08, axis: "z", role: "screen" });

  const blank = new Color("#16203f");
  const mat = new ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, hasA: { value: 0 }, hasB: { value: 0 }, u: { value: 1 }, size: { value: [W, H] }, rad: { value: rad }, blank: { value: blank } },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D a, b; uniform float hasA, hasB, u, rad; uniform vec2 size; uniform vec3 blank; varying vec2 v;
      void main(){
        vec2 q = v; q.x += u;
        vec3 c;
        // the next picture comes in from the right and pushes the last one out
        vec3 ca = hasA > .5 ? texture2D(a, vec2(v.x+u, v.y)).rgb : blank;
        vec3 cb = hasB > .5 ? texture2D(b, vec2(v.x+u-1., v.y)).rgb : blank;
        c = v.x + u < 1. ? ca : cb;
        // let in a little below the frame
        vec2 p = (v-.5)*size; vec2 d = abs(p) - size*.5 + rad;
        float e = length(max(d,0.)) + min(max(d.x,d.y),0.) - rad;
        if (e > 0.) discard;
        float sh = smoothstep(-.10, 0., e) * .22 + smoothstep(-.32,0., p.x < 0. ? -(p.x+size.x*.5) : -1.)*.12;
        c *= 1.-sh;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const face = new Mesh(new PlaneGeometry(W, H), mat);
  face.rotation.x = -0.06;
  face.position.set(0, H / 2 + M + lift, 0.08);
  part.body.add(face);

  const tex: (Texture | null)[] = Array(o.count ?? o.shots.length).fill(null);
  let on = 0;
  let was = 0;
  let u = 1;
  const set = () => {
    const k = mat.uniforms;
    k.a.value = tex[was];
    k.hasA.value = tex[was] ? 1 : 0;
    k.b.value = tex[on];
    k.hasB.value = tex[on] ? 1 : 0;
    k.u.value = easeInOut(u);
  };
  set();
  const show = (i: number, now = false) => {
    const n = tex.length;
    const to = ((i % n) + n) % n;
    if (to === on) return;
    was = on;
    on = to;
    u = now || b.s.reduced ? 1 : 0;
    set();
    b.say({ screen: on });
    b.s.stage.wake();
  };
  b.press(face, part, (p) => {
    const l = face.worldToLocal(p.clone());
    if (o.onTap?.(l.x / W + 0.5, 0.5 - l.y / H)) return;
    b.s.sound.knock(520, 0.4, 0.05);
    show(on + 1);
  });
  return {
    part,
    board: part.body,
    show,
    get on() {
      return on;
    },
    step(dt) {
      if (u >= 1) return false;
      u = Math.min(1, u + dt / 0.42);
      set();
      return u < 1;
    },
    async load() {
      await Promise.all(
        o.shots.map(async (url, i) => {
          tex[i] = await picture(b.s.stage, url);
          set();
          b.s.stage.wake();
        }),
      );
    },
    setTexture(i, t) {
      tex[i] = t;
      set();
    },
    dispose() {
      tex.forEach((t) => t?.dispose());
    },
  };
}
export { move };
