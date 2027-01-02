import {
  AdditiveBlending,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
  Vector4,
  type IUniform,
  type Texture,
} from "three";
import { glsl, SKY } from "./palette";

/* The one surface everything on the street is painted with.
 *
 * dusk(direction) is the sky's color that way. The sky, the light from it,
 * reflections and the haze over distance all read it, so far things sink
 * into the very sky behind them.
 *
 * Each vertex carries tint (its color, and how much sky it can see) and mat
 * (gloss, how much it glows, which lamp it glows with, and a pattern), so a
 * whole building is one draw call. */

export const LAMPS = 16;
const NEAR = 5;

export const PAT = { none: 0, brick: 1, boards: 2, slabs: 3, tile: 4, town: 5, ribs: 6, steel: 7 } as const;

/** Toward the sun: low, down the end of the street, a little to the right so the left side catches it. */
export const SUN = new Vector3(0.13, 0.15, -1).normalize();

/** Shared by every material here: set once, seen by all. */
export const shared: Record<string, IUniform> = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uLit: { value: new Float32Array(LAMPS).fill(0) },
  uLampAt: { value: Array.from({ length: NEAR }, () => new Vector4(0, 0, 0, 1)) },
  uLampCol: { value: Array.from({ length: NEAR }, () => new Vector3()) },
  uBrush: { value: null as Texture | null },
  uMirror: { value: null as Texture | null },
  uMirrorAt: { value: new Matrix4() },
  uMirrorOn: { value: 0 },
};
(shared.uLit.value as Float32Array)[0] = 1;

export const DUSK = /* glsl */ `
const vec3 SUN = vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)});
const vec3 DISC = normalize(vec3(0.0, 0.034, -1.0));
vec3 dusk(vec3 d) {
  float toward = 0.5 - 0.5 * d.z / max(1e-4, length(d.xz));
  float w = toward * toward;
  float k = max(d.y, 0.0) * mix(3.4, 1.75, w);
  vec3 c = mix(${glsl(SKY.horizon, 1.25)}, ${glsl(SKY.low, 1.05)}, smoothstep(0.0, 0.12, k));
  c = mix(c, ${glsl(SKY.middle)}, smoothstep(0.07, 0.3, k));
  c = mix(c, ${glsl(SKY.upper)}, smoothstep(0.2, 0.52, k));
  c = mix(c, ${glsl(SKY.zenith)}, smoothstep(0.45, 1.0, k));
  c = mix(c, ${glsl(SKY.back)}, (1.0 - w) * 0.72 * exp(-k * 1.6));
  float s = max(dot(d, DISC), 0.0);
  c += ${glsl("#ff9a3c")} * (pow(s, 60.0) * 0.5 + pow(s, 9.0) * 0.12);
  return c;
}
// keeps what is bright from burning out, and its hue with it
vec3 soft(vec3 c) {
  float m = max(c.r, max(c.g, c.b));
  float k = m > 0.62 ? (0.62 + 0.36 * (1.0 - exp(-(m - 0.62) / 0.55))) / m : 1.0;
  c *= k;
  return mix(c, vec3(k * m), 0.22 * smoothstep(0.8, 2.6, m));
}
`;

const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
attribute vec4 tint;
attribute vec4 mat;
uniform float uTime, uWind;
uniform float uLit[${LAMPS}];
varying vec3 vWorld, vNorm, vLocal, vFlat;
varying vec4 vTint, vMat;
varying vec2 vPic;
#ifdef DENT
uniform vec4 uDent;
#endif
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  vLocal = position;
  vFlat = normal;
  #ifdef DENT
    float dent = exp(-dot((position.xy - uDent.xy), (position.xy - uDent.xy)) / 0.011) * uDent.w * step(0.0, position.z);
    transformed.z -= dent;
  #endif
  #include <skinning_vertex>
  #ifdef LEAF
    vec3 at = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    transformed.y += sin(uTime * 2.1 + at.x * 1.7 + at.z * 1.3) * 0.12 * position.x * uWind;
  #endif
  #include <project_vertex>
  #include <worldpos_vertex>
  #ifndef USE_SHADOWMAP
    vec4 worldPosition = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      worldPosition = instanceMatrix * worldPosition;
    #endif
    worldPosition = modelMatrix * worldPosition;
  #endif
  #ifdef LEAF
    vec3 sway = vec3(sin(uTime * 1.1 + worldPosition.z * 0.4), 0.0, cos(uTime * 0.9 + worldPosition.x * 0.5)) * 0.035 * uWind * max(0.0, worldPosition.y - 2.4);
    worldPosition.xyz += sway;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #endif
  #include <shadowmap_vertex>
  vWorld = worldPosition.xyz;
  vNorm = inverseTransformDirection(transformedNormal, viewMatrix);
  vTint = tint;
  #ifdef USE_INSTANCING_COLOR
    vTint.rgb *= instanceColor;
  #endif
  vMat = mat;
  vMat.y = mat.y * uLit[int(mat.z + 0.5)];
  vPic = uv;
}
`;

const FRAG = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform float uTime;
uniform vec4 uLampAt[${NEAR}];
uniform vec3 uLampCol[${NEAR}];
uniform sampler2D uBrush;
uniform float uFade;
#ifdef ART
uniform sampler2D uArt;
uniform float uArtLit;
#endif
#ifdef GROUND
uniform sampler2D uMirror;
uniform mat4 uMirrorAt;
uniform float uMirrorOn;
#endif
varying vec3 vWorld, vNorm, vLocal, vFlat;
varying vec4 vTint, vMat;
varying vec2 vPic;
${DUSK}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }

// bricks, in metres: how far into the mortar, and a number for each brick
vec2 bricks(vec2 p, vec2 size, float gap) {
  float row = floor(p.y / size.y);
  p.x += mod(row, 2.0) * size.x * 0.5;
  vec2 cell = floor(p / size);
  vec2 f = (p - cell * size);
  vec2 e = min(f, size - f);
  float w = max(fwidth(p.x), fwidth(p.y));
  float m = 1.0 - smoothstep(gap - w, gap + w, min(e.x, e.y));
  return vec2(m * clamp(1.4 - w / gap * 0.5, 0.25, 1.0), hash(cell));
}

void main() {
  vec3 N = normalize(vNorm);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float dist = length(cameraPosition - vWorld);
  float gloss = vMat.x;
  float glow = vMat.y;
  int pat = int(vMat.w + 0.5);

  vec3 a = abs(vFlat);
  vec2 q = a.y > a.x && a.y > a.z ? vLocal.xz : (a.x > a.z ? vLocal.zy : vLocal.xy);

  vec3 c = vTint.rgb;
  float sky = vTint.a;
  #ifdef ART
    vec4 pic = texture2D(uArt, vPic);
    if (pic.a < 0.35) discard;
    c = pic.rgb;
    glow = uArtLit * vMat.y;
  #endif

  // paint is never one flat color: broad strokes, fine ones, a drift of hue
  vec4 b = texture2D(uBrush, q * 0.19 + 0.13);
  vec4 f = texture2D(uBrush, q * vec2(0.8, 1.1) + b.xy * 0.12);
  #ifndef ART
  c *= 1.0 + (b.r - 0.5) * 0.42 + (f.g - 0.5) * 0.26;
  c *= mix(vec3(0.9, 0.98, 1.12), vec3(1.12, 1.0, 0.86), clamp(b.b, 0.0, 1.0));
  #endif

  if (pat == 1) {
    vec2 k = bricks(q, vec2(0.27, 0.094), 0.0075);
    float far = clamp(max(fwidth(q.x), fwidth(q.y)) / 0.07, 0.0, 1.0);
    float n = mix(k.y, 0.5, far);
    c *= 0.8 + n * 0.42;
    c = mix(c, c * vec3(0.62, 0.55, 0.78), step(0.86, k.y) * 0.75 * (1.0 - far));
    c = mix(c, c * 1.35 + vec3(0.035, 0.03, 0.045), k.x * 0.55);
  } else if (pat == 2) {
    float w = fwidth(q.x);
    float x = q.x / 0.17;
    float e = abs(fract(x) - 0.5);
    c *= 0.86 + 0.26 * hash(vec2(floor(x), 3.0));
    c *= 1.0 - 0.45 * smoothstep(0.46 - w * 5.0, 0.49, e);
    c *= 0.93 + 0.16 * texture2D(uBrush, vec2(q.x * 3.0, q.y * 0.22)).g;
  } else if (pat == 4) {
    vec2 k = bricks(q * vec2(1.0, 1.0), vec2(0.2, 0.1), 0.005);
    c *= 0.88 + k.y * 0.24;
    c = mix(c, c * 0.6, k.x * 0.7);
    gloss = max(gloss, 0.35);
  } else if (pat == 5) {
    // a tower far off: rows of small windows, some of them on
    vec2 u = q / vec2(0.95, 1.35);
    vec2 cell = floor(u);
    vec2 g = fract(u);
    float win = step(0.25, g.x) * step(g.x, 0.75) * step(0.25, g.y) * step(g.y, 0.8) * step(a.y, 0.5);
    float on = step(0.72, hash(cell + floor(vWorld.x * 0.05)));
    c = mix(c, c * 0.72, win);
    glow = win * on * 0.75;
    c = mix(c, ${glsl("#ffbf63")}, win * on);
  } else if (pat == 6) {
    N = normalize(N + vec3(0.0, sin(q.y * 62.0) * 0.55, 0.0));
    c *= 0.9 + 0.1 * sin(q.y * 62.0 + 1.0);
  } else if (pat == 7) {
    c *= 0.94 + 0.12 * texture2D(uBrush, vec2(q.x * 0.4, q.y * 5.0)).g;
  }

  float wet = 0.0;
  #ifdef GROUND
    // asphalt with old paint on it, or paving slabs
    vec2 g = vWorld.xz;
    float puddle = smoothstep(0.52, 0.66, texture2D(uBrush, g * vec2(0.075, 0.042) + 0.31).r * 0.75 + texture2D(uBrush, g * 0.21).b * 0.25);
    float grain = texture2D(uBrush, g * 1.7).g;
    if (pat == 3) {
      vec2 k = bricks(g, vec2(1.5, 1.35), 0.012);
      c *= 0.9 + k.y * 0.2;
      c = mix(c, c * 0.5, k.x);
      wet = 0.42 + puddle * 0.3;
    } else {
      c *= 0.82 + grain * 0.4;
      float worn = smoothstep(0.34, 0.62, texture2D(uBrush, g * 0.55).r * 0.6 + grain * 0.4);
      float line = step(abs(abs(g.x) - 0.13), 0.05);
      float zebra = step(abs(g.x), 3.3) * step(fract((g.x + 3.3) / 0.94), 0.55);
      zebra *= step(abs(g.y - 3.2), 1.35) + step(abs(g.y + 87.5), 1.35);
      line *= 1.0 - (step(abs(g.y - 3.2), 1.9) + step(abs(g.y + 87.5), 1.9));
      c = mix(c, ${glsl("#d99a35")}, line * worn * 0.85);
      c = mix(c, ${glsl("#b9b2bd")}, zebra * worn * 0.85);
      wet = 0.6 + puddle * 0.4;
    }
    c *= mix(1.0, 0.55, wet * 0.6);
    N = normalize(vec3((grain - 0.5) * 0.10 * (1.0 - puddle), 1.0, (texture2D(uBrush, g * 1.3 + 0.5).g - 0.5) * 0.10 * (1.0 - puddle)));
  #endif

  float ground = smoothstep(-0.1, 1.3, vWorld.y);
  float up = N.y * 0.5 + 0.5;
  float facing = 0.5 + 0.5 * dot(N, SUN);
  // light from the sky: cool from above and behind, warm from the sunset
  vec3 amb = mix(${glsl("#3a3358", 0.9)}, ${glsl("#6b86a6", 1.0)}, up * (0.55 + 0.45 * ground));
  amb = mix(amb, ${glsl("#f08a5c", 1.05)}, pow(facing, 3.0) * 0.75);
  amb *= mix(0.16, 1.0, sky) * mix(0.62, 1.0, ground);

  float sh = getShadowMask();
  float s = smoothstep(-0.12, 0.8, dot(N, SUN)) * sh * smoothstep(0.1, 0.7, sky);
  vec3 light = amb + ${glsl("#ff9a4a", 2.5)} * s;

  vec3 spill = vec3(0.0);
  vec3 shine = vec3(0.0);
  for (int i = 0; i < ${NEAR}; i++) {
    vec3 L = uLampAt[i].xyz - vWorld;
    float d = length(L);
    L /= max(d, 1e-3);
    float fall = 1.0 / (1.0 + pow(d / uLampAt[i].w, 2.0) * 2.2);
    fall *= smoothstep(uLampAt[i].w * 3.6, uLampAt[i].w * 1.2, d);
    float n = dot(N, L);
    spill += uLampCol[i] * fall * smoothstep(-0.25, 1.0, n);
    vec3 H = normalize(L + V);
    shine += uLampCol[i] * fall * pow(max(dot(N, H), 0.0), mix(24.0, 160.0, gloss));
  }
  light += spill * 1.3;

  vec3 col = c * light;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  #ifndef GROUND
    vec3 R = reflect(-V, N);
    R.y = abs(R.y) + 0.02;
    col += dusk(normalize(R)) * (gloss * (0.1 + 0.75 * fres)) * mix(0.25, 1.0, sky);
    col += shine * gloss * 0.9;
    // the last light catches every edge that faces it
    col += ${glsl("#ff8a4a")} * fres * pow(facing, 2.0) * 0.30 * sky * (1.0 - gloss) * (0.4 + 0.6 * sh);
  #else
    vec3 R = reflect(-V, N);
    R.y = abs(R.y) + 0.01;
    vec3 image = dusk(normalize(R)) * 0.8;
    if (uMirrorOn > 0.5) {
      vec4 m = uMirrorAt * vec4(vWorld.x, 0.0, vWorld.z, 1.0);
      vec2 u = m.xy / m.w;
      u += N.xz * vec2(0.35, 0.2);
      float lod = mix(3.6, 0.6, puddle * wet);
      // smeared down toward you, as wet roads do
      vec3 t = vec3(0.0);
      for (int i = 0; i < 5; i++) {
        float k = float(i) - 1.0;
        t += textureLod(uMirror, u + vec2(0.0, k * 0.018 * (1.25 - puddle)), lod).rgb;
      }
      image = t / 5.0;
    } else image += spill * 0.5;
    float rf = mix(0.18, 1.0, pow(1.0 - max(V.y, 0.0), 3.0));
    col = mix(col, image, clamp(wet * rf, 0.0, 0.94));
    col += shine * 0.35 * wet;
  #endif

  #ifndef ART
    vec3 bright = c * glow * (0.86 + 0.3 * b.r);
  #else
    vec3 bright = c * glow;
  #endif
  col = mix(col, bright, clamp(glow, 0.0, 1.0));

  // haze: the sky behind, a touch deeper
  vec3 D = -V;
  float haze = 1.0 - exp(-pow(max(dist - 6.0, 0.0) / 92.0, 1.35));
  haze *= mix(1.0, 0.55, clamp(glow, 0.0, 1.0));
  // (low down it is the warm band, but by the first floor it is already violet)
  vec3 air = dusk(normalize(vec3(D.x, clamp(D.y * 0.8, 0.0, 0.5) + 0.085, D.z)));
  col = mix(col, air * vec3(0.66, 0.68, 0.78), haze * 0.9);

  gl_FragColor = vec4(soft(col), uFade);
  #include <colorspace_fragment>
}
`;

type Kind = "PLAIN" | "ART" | "GROUND" | "LEAF" | "DENT";

/** The street's paint. ART shows a picture in place of the vertex colors. */
export function paint(kind: Kind = "PLAIN", o: { art?: Texture; lit?: number; double?: boolean; fade?: boolean } = {}) {
  const m = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    lights: true,
    defines: kind === "PLAIN" ? {} : { [kind]: "" },
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights),
      uFade: { value: 1 },
      ...(kind === "ART" ? { uArt: { value: o.art }, uArtLit: { value: o.lit ?? 0 } } : {}),
      ...(kind === "DENT" ? { uDent: { value: new Vector4(0, 0, 0, 0) } } : {}),
      ...shared,
    },
    side: o.double || kind === "LEAF" ? DoubleSide : 0,
    transparent: Boolean(o.fade),
  });
  return m;
}

/** Soft light round a bulb: quads that face you and only ever add. */
export function halo() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      attribute vec4 at;
      attribute vec4 hue;
      uniform float uTime, uWind;
      uniform float uLit[${LAMPS}];
      varying vec2 vUvs;
      varying vec3 vHue;
      void main() {
        vec4 p = viewMatrix * modelMatrix * vec4(at.xyz, 1.0);
        float d = -p.z;
        p.xy += position.xy * at.w;
        // nearer along the line of sight, so it clears the wall but stays on its bulb
        p.xyz *= 1.0 - min(0.25 + at.w * 0.4, d * 0.3) / d;
        gl_Position = projectionMatrix * p;
        vUvs = position.xy;
        vHue = hue.rgb * uLit[int(hue.w + 0.5)] * smoothstep(0.4, 2.0, d);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUvs;
      varying vec3 vHue;
      void main() {
        float r = length(vUvs) * 2.0;
        float a = pow(max(0.0, 1.0 - r), 2.6);
        gl_FragColor = vec4(vHue * a, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Tiling noise the brush strokes come from: broad (r), streaked (g), hue (b). */
export function brush(): Texture {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  const lattice = (seed: number, px: number, py: number) => {
    const v = new Float32Array(px * py);
    let s = seed;
    for (let i = 0; i < v.length; i++) {
      s = (Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) | 0;
      v[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967295;
    }
    return (x: number, y: number) => {
      const fx = (x / n) * px;
      const fy = (y / n) * py;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const u = fx - x0;
      const w = fy - y0;
      const a = u * u * (3 - 2 * u);
      const b = w * w * (3 - 2 * w);
      const g = (i: number, j: number) => v[(j % py) * px + (i % px)];
      return (g(x0, y0) * (1 - a) + g(x0 + 1, y0) * a) * (1 - b) + (g(x0, y0 + 1) * (1 - a) + g(x0 + 1, y0 + 1) * a) * b;
    };
  };
  const r = [lattice(11, 6, 6), lattice(23, 14, 12), lattice(37, 34, 30)];
  const g = [lattice(41, 22, 60), lattice(53, 48, 120), lattice(67, 10, 26)];
  const b = [lattice(71, 5, 5), lattice(83, 11, 11)];
  // stretched to fill 0..1, or the noise only ever hovers round the middle
  const wide = (x: number) => Math.max(0, Math.min(255, ((x - 0.5) * 1.7 + 0.5) * 255));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      data[i] = wide(r[0](x, y) * 0.5 + r[1](x, y) * 0.33 + r[2](x, y) * 0.17);
      data[i + 1] = wide(g[0](x, y) * 0.4 + g[1](x, y) * 0.3 + g[2](x, y) * 0.3);
      data[i + 2] = wide(b[0](x, y) * 0.65 + b[1](x, y) * 0.35);
      data[i + 3] = 255;
    }
  const t = new DataTexture(data, n, n, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
