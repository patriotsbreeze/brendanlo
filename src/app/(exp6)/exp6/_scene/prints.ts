import { Color, CustomBlending, DoubleSide, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Vector2, Vector4, type IUniform, type Texture } from "three";
import { DS } from "./frames";
import { LIGHT, OUT, PATH } from "./glsl";
import { CAST, none4, type Light, type Shared } from "./light";

/* Whatever is printed on the ribbon: a name, a picture, a stamp. Each is its
 * own piece of cloth lying on the ribbon, so it can also come off: one edge
 * lets go first, it flattens, and it hangs in front as a sheet. */

export type Place = { u0: number; u1: number; v0: number; v1: number };

const VERT = /* glsl */ `
${PATH}
uniform float uUp;
uniform vec4 uRect;   // u0, u1, v0, v1
uniform float uPeel;  // 0 on the ribbon, 1 a sheet
uniform mat4 uSheet;
uniform vec2 uSize;
uniform float uCurl;
uniform vec4 uBumps[3];  // x, y, half width, half height, of the sheet: 0..1 from its top left
uniform vec3 uBumpUp;    // how high each stands
uniform vec3 uBumpTurn;
uniform vec4 uFold;      // where (0..1 from the top), how far, 0, 0
uniform vec4 uRings[3];  // x, y, how far it has run, how strong

vec3 onSheet(vec2 q) {
  vec3 p = vec3(q * uSize, 0.0);
  vec2 t = vec2(q.x + 0.5, 0.5 - q.y);
  p.z -= uCurl * (q.x * q.x * 1.6 + q.y * q.y * 0.6) * uSize.x * 0.35;
  for (int i = 0; i < 3; i++) {
    vec2 d = (t - uBumps[i].xy) * uSize;
    float c = cos(uBumpTurn[i]), s = sin(uBumpTurn[i]);
    d = vec2(d.x * c + d.y * s, -d.x * s + d.y * c) / (max(uBumps[i].zw, vec2(1e-3)) * uSize);
    float r = dot(d, d);
    p.z += uBumpUp[i] * sqrt(max(0.0, 1.0 - r)) * smoothstep(1.0, 0.86, r);
  }
  for (int i = 0; i < 3; i++) {
    vec4 g = uRings[i];
    float r = length((t - g.xy) * uSize);
    float w = (r - g.z) * 1.6;
    p.z += g.w * (sin((r - g.z) * 5.0) * exp(-w * w) * 0.22);
    p.z -= g.w * exp(-r * r * 4.0) * 0.3 * exp(-g.z * 1.5);
  }
  if (t.y < uFold.x) {
    // the top comes forward about its crease
    float l = (uFold.x - t.y) * uSize.y;
    float a = uFold.y;
    p.y = (0.5 - uFold.x) * uSize.y + l * cos(a);
    p.z += l * sin(a);
  }
  return (uSheet * vec4(p, 1.0)).xyz;
}

vec3 place(vec2 q) {
  float s = mix(uRect.x, uRect.y, q.x + 0.5) - uTravel;
  float v = mix(uRect.z, uRect.w, q.y + 0.5);
  vec3 a = uPeel < 1.0 ? onRibbon(s, v, 0.034 + uUp) : vec3(0.0);
  if (uPeel <= 0.0) return a;
  float m = clamp(uPeel * 1.9 - (0.5 - q.x) * 0.5 - (q.y + 0.5) * 0.2, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec3 b = onSheet(q);
  vec3 up = normalize((uSheet * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
  return mix(a, b, m) + up * sin(3.14159 * m) * 1.3;
}
`;

/** One geometry for each length, since many prints are as long as another. */
function grids() {
  const made = new Map<string, PlaneGeometry>();
  return (nx: number, ny: number) => {
    const k = `${nx}/${ny}`;
    let g = made.get(k);
    if (!g) made.set(k, (g = new PlaneGeometry(1, 1, nx, ny)));
    return g;
  };
}

export type Look = {
  /** corner radius, in the ribbon's units */
  round?: number;
  /** a stamp's bites, how far apart; 0 for none */
  bites?: number;
  /** how much of the satin shows: 1 for ink, less for a picture */
  sheen?: number;
  /** how far it stands off what it lies on */
  up?: number;
  /** its other side */
  back?: Color;
};

export function makePrints(shared: Shared, light: Light) {
  const grid = grids();

  function add(at: Place, look: Look = {}) {
    const own: Record<string, IUniform> = {
      uRect: { value: new Vector4(at.u0, at.u1, at.v0, at.v1) },
      uUp: { value: look.up ?? 0 },
      uPeel: { value: 0 },
      uSheet: { value: new Matrix4() },
      uSize: { value: new Vector2(at.u1 - at.u0, 1) },
      uCurl: { value: 0 },
      uBumps: { value: none4(3) },
      uBumpUp: { value: [0, 0, 0] },
      uBumpTurn: { value: [0, 0, 0] },
      uFold: { value: new Vector4() },
      uRings: { value: [new Vector4(0, 0, 0, 0), new Vector4(0, 0, 0, 0), new Vector4(0, 0, 0, 0)] },
      uMap: { value: null },
      uTop: { value: 0 },
      uHave: { value: 0 },
      uRound: { value: look.round ?? 0 },
      uBites: { value: look.bites ?? 0 },
      uFlat: { value: new Vector2(at.u1 - at.u0, ((at.v1 - at.v0) * (shared.uWidth.value as number)) / 2) },
      uSheen: { value: look.sheen ?? 1 },
      uBack: { value: look.back ?? new Color("#fff") },
      uGlow: { value: 0 },
    };
    const len = at.u1 - at.u0;
    const geo = grid(Math.max(12, Math.min(220, Math.ceil(len / (DS * 1.3)))), 20);
    const mat = new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      defines: light.target ? {} : { NO_SHADOW: "" },
      uniforms: { ...shared, ...own },
      vertexShader: /* glsl */ `
        ${VERT}
        varying vec3 vAt, vN, vT;
        varying vec2 vUv;
        void main() {
          vec2 q = position.xy;
          vec3 p = place(q);
          float e = 0.012;
          vec3 ds = place(q + vec2(e, 0.0)) - place(q - vec2(e, 0.0));
          vec3 dv = place(q + vec2(0.0, e)) - place(q - vec2(0.0, e));
          vN = normalize(cross(ds, dv));
          vT = normalize(ds);
          vAt = p;
          vUv = uv;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        ${LIGHT}
        ${OUT}
        uniform sampler2D uMap;
        uniform float uTop, uHave, uRound, uBites, uSheen, uPeel, uGlow;
        uniform vec2 uFlat;
        uniform vec3 uBack;
        varying vec3 vAt, vN, vT;
        varying vec2 vUv;
        void main() {
          // its outline, measured on the ribbon
          vec2 p = (vUv - 0.5) * uFlat;
          float d;
          if (uBites > 0.0) {
            vec2 b = uFlat * 0.5;
            d = max(abs(p.x) - b.x, abs(p.y) - b.y);
            vec2 n = max(vec2(1.0), floor(uFlat / uBites + 0.5));
            vec2 c = uFlat / n;
            vec2 near = (floor(p / c + n * 0.5 + 0.5) - n * 0.5) * c; // middle of the nearest bite
            vec2 r = uBites * vec2(0.27);
            float bx = length(vec2(p.x - near.x, abs(p.y) - b.y)) - r.x;
            float by = length(vec2(p.y - near.y, abs(p.x) - b.x)) - r.y;
            d = max(d, -min(bx, by));
          } else {
            vec2 k = abs(p) - uFlat * 0.5 + uRound;
            d = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - uRound;
          }
          float a = clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0) * uHave;
          if (a < 0.004) discard;
          vec4 t = texture2D(uMap, vec2(vUv.x, mix(vUv.y, 1.0 - vUv.y, uTop)));
          vec3 v = normalize(cameraPosition - vAt);
          vec3 n = normalize(vN);
          vec3 dye = t.a > 0.0 ? t.rgb / t.a : vec3(0.0);
          float sheen = uSheen;
          if (dot(n, v) < 0.0 && uPeel > 0.0) { n = -n; dye = uBack; t.a = 1.0; sheen = 1.0; }
          // a shadow falls on a print too, but never so deep that it can't be read
          float shade = uPeel >= 1.0 ? 1.0 : mix(0.62, 1.0, lit(vAt, n, 0.0));
          vec3 c = satin(dye, n, normalize(vT), v, shade, sheen);
          c += dye * uGlow;
          a *= t.a;
          gl_FragColor = vec4(toScreen(c) * a, a);
        }`,
    });
    const mesh = new Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    const cast = new Mesh(
      geo,
      new ShaderMaterial({
        side: DoubleSide,
        blending: CAST.blending,
        uniforms: { ...shared, ...own },
        vertexShader: /* glsl */ `
          ${VERT}
          varying vec3 vAt;
          varying float vGone;
          void main() { vAt = place(position.xy); vGone = 0.0; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }`,
        fragmentShader: CAST.fragmentShader,
      }),
    );
    cast.frustumCulled = false;
    cast.visible = false;
    light.casters.add(cast);
    return {
      at,
      mesh,
      cast,
      u: own,
      flat: (on: boolean) => void (mat.depthTest = !on),
      map(t: Texture | null, top: boolean) {
        own.uMap.value = t;
        own.uTop.value = top ? 1 : 0;
      },
    };
  }
  return { add };
}
export type Print = ReturnType<ReturnType<typeof makePrints>["add"]>;
