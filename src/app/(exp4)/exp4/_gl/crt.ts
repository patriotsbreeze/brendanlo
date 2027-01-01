import { BufferAttribute, BufferGeometry, Color, ShaderMaterial, Vector2, type Texture, type Vector4 } from "three";

/* The face of a tube: bulging glass with a picture on it.
 *
 * Scanlines and the shadow mask are drawn from how many picture lines land on
 * one pixel, and fade to their average before they get finer than a pixel, so
 * a set far away has none of them rather than a moire of them. */

export function glass(w: number, h: number, r: number, bulge: number): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const RINGS = 7;
  const SEG = 64;
  const n = 4.2; // a superellipse, as tubes are: no straight run into a round corner
  const z = (x: number, y: number) => bulge * (1 - (x / (w / 2)) ** 2 * 0.62) * (1 - (y / (h / 2)) ** 2 * 0.62);
  const put = (x: number, y: number) => {
    const e = 0.002;
    const dx = (z(x + e, y) - z(x - e, y)) / (2 * e);
    const dy = (z(x, y + e) - z(x, y - e)) / (2 * e);
    const l = Math.hypot(dx, dy, 1);
    pos.push(x, y, z(x, y));
    nor.push(-dx / l, -dy / l, 1 / l);
    uv.push(x / w + 0.5, y / h + 0.5);
  };
  put(0, 0);
  for (let k = 1; k <= RINGS; k++)
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const x = (Math.sign(c) * Math.abs(c) ** (2 / n) * w) / 2;
      const y = (Math.sign(s) * Math.abs(s) ** (2 / n) * h) / 2;
      put((x * k) / RINGS, (y * k) / RINGS);
      const j = (i + 1) % SEG;
      if (k === 1) idx.push(0, 1 + i, 1 + j);
      else {
        const a0 = 1 + (k - 2) * SEG;
        const b0 = 1 + (k - 1) * SEG;
        idx.push(a0 + i, b0 + i, b0 + j, a0 + i, b0 + j, a0 + j);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

const COMMON = /* glsl */ `
float hash(vec3 p) { p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
// what a tube adds to a picture; uv 0..1 with y up, L picture lines
vec3 tube(sampler2D tex, vec2 uv, float L, float amount, float t, float snow, float roll) {
  vec2 px = vec2(1. / (L * 1.33), 1. / L);
  float fwY = fwidth(uv.y) * L;
  float fwX = fwidth(uv.x) * L * 1.33;
  uv.y = fract(uv.y + roll);
  float jit = (hash(vec3(floor(uv.y * L), floor(t * 24.), 3.)) - .5) * snow * .06;
  uv.x += jit;
  float bleed = min(px.x * .9 * amount, fwidth(uv.x) * 1.3 * amount);
  vec3 c = vec3(texture2D(tex, uv + vec2(bleed, 0.)).r, texture2D(tex, uv).g, texture2D(tex, uv - vec2(bleed, 0.)).b);
  float lines = .5 + .5 * cos(uv.y * L * 6.2832);
  float lf = (1. - smoothstep(.3, .62, fwY)) * amount;
  c *= mix(1., .62 + .62 * lines, lf * .55);
  float tri = fract(uv.x * L * 1.33);
  vec3 mask = clamp(1.6 - abs(tri * 3. - vec3(.5, 1.5, 2.5)) * 1.1, .55, 1.35);
  c *= mix(vec3(1.), mask, (1. - smoothstep(.16, .34, fwX)) * amount * .5);
  float hum = fract(uv.y * .8 + t * .085);
  c *= 1. + (smoothstep(.0, .5, hum) - smoothstep(.5, .56, hum)) * .09 * amount;
  if (snow > .001) {
    float cell = max(1., fwY);
    float s = hash(vec3(floor(uv.x * L * 1.33 / 2.), floor(uv.y * L), floor(t * 24.)));
    s = mix(s, .5, clamp((cell - 1.) * .5, 0., .75));
    vec3 grey = vec3(s * .82 + .06) * vec3(1., .96, .86);
    c = mix(c, grey, snow);
  }
  return c;
}
`;

const VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vUp;
void main() {
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  vUp = normalize(normalMatrix * vec3(0., 1., 0.));
  vec4 p = modelViewMatrix * vec4(position, 1.);
  vP = p.xyz;
  gl_Position = projectionMatrix * p;
}`;

const FRAG = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vUp;
uniform sampler2D uTex; uniform sampler2D uWall; uniform sampler2D uFull;
uniform vec4 uCell; uniform vec2 uRes;
uniform float uT, uOn, uSnow, uBright, uLines, uWallMix, uFullMix, uRoll, uHue, uNear;
${COMMON}
vec3 hue(vec3 c, float a) {
  const vec3 k = vec3(.57735);
  float s = sin(a), co = cos(a);
  return c * co + cross(k, c) * s + k * dot(k, c) * (1. - co);
}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(-vP);
  vec2 uv = vUv;
  vec2 sc = gl_FragCoord.xy / uRes;
  // off: the picture folds to a line, the line to a dot, the dot fades
  float line = smoothstep(.45, .95, uOn);
  float dot_ = smoothstep(.12, .5, uOn);
  vec2 q = uv - .5;
  float hh = mix(.004, .5, line * line), ww = mix(.004, .5, dot_);
  vec2 f = vec2(q.x / (2. * ww), q.y / (2. * hh));
  float in_ = step(abs(f.x), .5) * step(abs(f.y), .5);
  vec3 c = tube(uTex, clamp(f + .5, .001, .999), uLines, 1. - uNear * .6, uT, uSnow, uRoll);
  if (uWallMix > .001) {
    // this set's own letter, one cell of a sheet of them
    vec3 wc = tube(uWall, uCell.xy + clamp(uv, .01, .99) * uCell.zw, uLines * 4., .8, uT, uSnow, 0.);
    c = mix(c, wc, uWallMix);
  }
  if (uHue != 0.) c = max(vec3(0.), hue(c, uHue));
  c = c * in_ * uBright;
  // the beam's own heat as it folds
  float beam = (1. - line) * smoothstep(.0, .12, uOn);
  c += vec3(1., .93, .8) * beam * exp(-pow(abs(q.y) / (.006 + hh * .4), 2.)) * step(abs(q.x), ww + .01) * 1.4;
  // darker toward the edges of the tube
  vec2 e = abs(q) * 2.;
  c *= 1. - .42 * pow(max(e.x, e.y), 5.) * (1. - uNear);
  // the glass itself: green-grey when dark, and the room in it
  vec3 r = reflect(-v, n);
  float fr = .04 + .5 * pow(1. - max(0., dot(n, v)), 4.);
  vec3 dead = vec3(.010, .013, .011);
  float win = smoothstep(.50, .56, r.x) * (1. - smoothstep(.72, .78, r.x)) * smoothstep(.30, .36, r.y) * (1. - smoothstep(.52, .58, r.y));
  float sheen = smoothstep(-.1, .9, dot(r, vUp)) * .5;
  vec3 room = vec3(.50, .24, .10) * smoothstep(.1, -.6, r.y) * .5 + vec3(.9, .55, .25) * win * 1.6 + vec3(.55, .42, .3) * sheen * .35;
  c += (dead + room * (fr + .012)) * (1. - uNear);
  if (uFullMix > .001) {
    vec3 fc = tube(uFull, sc, uRes.y > 1200. ? 340. : 260., .5, uT, uSnow, 0.);
    vec2 o = abs(sc - .5) * 2.;
    fc *= 1. - .22 * pow(max(o.x, o.y), 6.);
    c = mix(c, fc, uFullMix);
  }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

export type Tube = ReturnType<typeof tubeMaterial>;

export type Shared = { uT: { value: number }; uRes: { value: Vector2 }; uWall: { value: Texture | null }; uFull: { value: Texture | null } };

export function tubeMaterial(shared: Shared, tex: Texture, lines: number, cell: Vector4) {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    toneMapped: false,
    uniforms: {
      ...shared,
      uTex: { value: tex },
      uOn: { value: 0 },
      uSnow: { value: 0 },
      uBright: { value: 1 },
      uLines: { value: lines },
      uWallMix: { value: 0 },
      uCell: { value: cell },
      uFullMix: { value: 0 },
      uRoll: { value: 0 },
      uHue: { value: 0 },
      uNear: { value: 0 },
    },
  });
}

/** Mustard, for a program that has not said what color it is. */
export const WARM = new Color("#e2a11f");
