import { Color, MeshStandardMaterial, Vector2, Vector3, type Matrix4, type PerspectiveCamera, type Texture } from "three";

/* The room is lit by what is on its screens. Three has no cheap light shaped
 * like a screen, so every material here shares this one: each glowing screen
 * is a slot with a place, a direction, a size and a color, and the shader adds
 * up what a point gets from all of them, with their reflections. */

export const SLOTS = 12;

export type Slot = { at: Vector3; out: Vector3; half: Vector2; color: Color };

export function makeGlow() {
  const slots: Slot[] = Array.from({ length: SLOTS }, () => ({
    at: new Vector3(0, 0, -50),
    out: new Vector3(0, 0, 1),
    half: new Vector2(0.01, 0.01),
    color: new Color(0, 0, 0),
  }));
  const uniforms = {
    uLp: { value: slots.map(() => new Vector3()) },
    uLn: { value: slots.map(() => new Vector3()) },
    uLs: { value: slots.map((s) => s.half) },
    uLc: { value: slots.map((s) => s.color) },
    uLup: { value: new Vector3(0, 1, 0) },
    /** What comes back off the lit carpet, from below and in front. */
    uBounce: { value: new Color(0, 0, 0) },
    uFront: { value: new Vector3() },
    /** The window's light: where from (view space) and its color. */
    uWin: { value: new Vector3() },
    uWinC: { value: new Color("#b8763a") },
  };
  /** Same slots in world space, for the carpet, which is lit per vertex. */
  const world = {
    uLp: { value: slots.map((s) => s.at) },
    uLn: { value: slots.map((s) => s.out) },
    uLs: uniforms.uLs,
    uLc: uniforms.uLc,
    uWinC: uniforms.uWinC,
  };
  const front = new Vector3(0, -0.45, 1).normalize();
  const win = new Vector3(0.75, 0.8, 0.35).normalize();
  return {
    slots,
    uniforms,
    world,
    /** Slots are set in the room; the shader works from the eye. */
    look(camera: PerspectiveCamera) {
      const v: Matrix4 = camera.matrixWorldInverse;
      slots.forEach((s, i) => {
        uniforms.uLp.value[i].copy(s.at).applyMatrix4(v);
        uniforms.uLn.value[i].copy(s.out).transformDirection(v);
      });
      uniforms.uLup.value.set(0, 1, 0).transformDirection(v);
      uniforms.uFront.value.copy(front).transformDirection(v);
      uniforms.uWin.value.copy(win).transformDirection(v);
    },
  };
}
export type Glow = ReturnType<typeof makeGlow>;

const LIGHT = /* glsl */ `
uniform vec3 uLp[${SLOTS}];
uniform vec3 uLn[${SLOTS}];
uniform vec2 uLs[${SLOTS}];
uniform vec3 uLc[${SLOTS}];
uniform vec3 uLup;
uniform vec3 uBounce;
uniform vec3 uFront;
uniform vec3 uWin;
uniform vec3 uWinC;
uniform float uSpill;
uniform vec2 uKeep;
// dif: what lights the side that faces a screen, all: what arrives at all
void screens(vec3 p, vec3 n, vec3 v, float rough, out vec3 dif, out vec3 spec, out vec3 all) {
  dif = vec3(0.); spec = vec3(0.); all = vec3(0.);
  vec3 rv = reflect(-v, n);
  float gloss = (1. - rough) * (1. - rough);
  for (int i = 0; i < ${SLOTS}; i++) {
    vec3 d = uLp[i] - p;
    float r2 = dot(d, d);
    vec3 l = d * inversesqrt(r2 + 1e-5);
    float area = 4. * uLs[i].x * uLs[i].y;
    float ce = max(0., -dot(l, uLn[i])) * (1. - uSpill) + uSpill;
    float cs = max(0., dot(n, l) * .82 + .18);
    vec3 got = uLc[i] * (ce * area / (3.1416 * r2 + area * .6));
    dif += got * cs;
    all += got;
    float dn = dot(rv, uLn[i]);
    if (gloss > .02 && dn < -.02) {
      float t = dot(d, uLn[i]) / dn;
      if (t > 0.) {
        vec3 q = rv * t - d;
        vec3 right = normalize(cross(uLup, uLn[i]));
        vec2 e = abs(vec2(dot(q, right), dot(q, uLup))) / uLs[i];
        float soft = .12 + rough * t * 2.2 / max(uLs[i].x, .1);
        vec2 m = 1. - smoothstep(vec2(1. - min(soft, .9)), vec2(1. + soft), e);
        spec += uLc[i] * (m.x * m.y * gloss);
      }
    }
  }
}
`;

const SURFACE = /* glsl */ `
varying vec3 vSurf;
varying vec3 vObj;
varying vec3 vObjN;
uniform sampler2D uWood;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
vec2 facing() { vec3 a = abs(vObjN);
  return a.y > a.x && a.y > a.z ? vObj.xz : (a.x > a.z ? vObj.zy : vObj.xy); }
`;

/** What a vertex of a merged object is made of. See PAT for patterns. */
export const PAT = { plain: 0, wood: 1, cloth: 2, brushed: 3, fabric: 4, planks: 5 } as const;

/* One material for nearly everything: color from the vertices, and rough,
 * metal and pattern from the attribute surf, so an object made of ten
 * materials is still one draw call. */
export function surface(glow: Glow, wood: Texture, o: { spill?: number; env?: number; bounce?: number; rim?: number } = {}) {
  const m = new MeshStandardMaterial({ vertexColors: true, envMapIntensity: o.env ?? 1 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, glow.uniforms, { uWood: { value: wood }, uSpill: { value: o.spill ?? 0.16 }, uKeep: { value: new Vector2(o.bounce ?? 1, o.rim ?? 0) } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 surf;\nvarying vec3 vSurf;\nvarying vec3 vObj;\nvarying vec3 vObjN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSurf = surf; vObj = position; vObjN = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${LIGHT}\n${SURFACE}`)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        float pat = floor(vSurf.z + .5);
        float rough = vSurf.x;
        float hgt = 0.;
        vec2 fuv = facing();
        if (pat == 1. || pat == 5.) {
          // every board is its own cut of the picture, told apart by its shade
          vec2 w = pat == 5. ? fuv.yx * vec2(.42, .9) + vColor.rg * vec2(91., 57.) : fuv * vec2(.55, 1.1);
          vec3 g = texture2D(uWood, w).rgb;
          if (pat == 5.) g = mix(vec3(.5, .47, .44), g, .62);
          diffuseColor.rgb *= g * 1.75;
          rough = clamp(rough + (.45 - g.r) * .35, .08, 1.);
        } else if (pat == 2.) {
          vec2 t = fuv * 260.;
          float fw = clamp(fwidth(t.x) * .9, 0., 1.);
          float weave = mix(.5 + .5 * sin(t.x * 3.1416) * sin(t.y * 3.1416), .5, smoothstep(.35, .9, fw));
          float slub = vn(vec2(fuv.x * 30., fuv.y * 420.)) * .5 + vn(vec2(fuv.x * 420., fuv.y * 30.)) * .5;
          diffuseColor.rgb *= .55 + weave * .5 + (slub - .5) * .5;
        } else if (pat == 3.) {
          float b = vn(vec2(fuv.x * 14., fuv.y * 900.));
          diffuseColor.rgb *= .86 + b * .22; rough += (b - .5) * .16;
        } else if (pat == 4.) {
          float k = vn(fuv * 180.) * .5 + vn(fuv * 70.) * .5;
          diffuseColor.rgb *= .8 + k * .4;
        } else {
          float k = vn(fuv * 9.) * .6 + vn(fuv * 38.) * .4;
          rough = clamp(rough + (k - .5) * .16, .05, 1.);
          // years of dust, where dust lies
          float dust = smoothstep(.75, 1., vObjN.y) * (.25 + .5 * k);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .3, .2), dust * .3); rough = mix(rough, .9, dust * .5);
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vSurf.y;")
      .replace(
        "#include <lights_fragment_end>",
        /* glsl */ `#include <lights_fragment_end>
        vec3 sd, ss, sa;
        screens(geometryPosition, geometryNormal, geometryViewDir, material.roughness, sd, ss, sa);
        float up = max(0., dot(geometryNormal, uFront) * .6 + .4);
        sd += uBounce * up * uKeep.x + uWinC * max(0., dot(geometryNormal, uWin)) * .22;
        reflectedLight.directDiffuse += sd * 2.6 * material.diffuseContribution;
        float fr = pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 5.);
        reflectedLight.directSpecular += ss * mix(material.specularColorBlended, vec3(1.), fr * .7) * 1.6;
        // fuzz catches the light from behind, all along the outline
        float edge = pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 2.6);
        reflectedLight.directDiffuse += sa * edge * uKeep.y * mix(material.diffuseContribution, vec3(1.), .25);`,
      );
  };
  return m;
}
