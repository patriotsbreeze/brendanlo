import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, type IUniform } from "three";
import { DS, MID, N } from "./frames";
import { LIGHT, OUT, PATH } from "./glsl";
import { CAST, type Light, type Shared } from "./light";

/* The ribbon itself: a closed band with a front, a back and two round edges,
 * dyed by which project's stretch each part of it is. */

const ACROSS = 14;
const THICK = 0.035;
export const CUTS = 12;

function band(every: number) {
  // once round the cross-section: front, top edge, back, bottom edge
  const ring: [number, number, number][] = []; // v, off, side (1 front, 0 edge, -1 back)
  for (let i = 0; i <= ACROSS; i++) ring.push([-1 + (2 * i) / ACROSS, THICK / 2, 1]);
  ring.push([1, THICK / 2, 0], [1.012, 0, 0], [1, -THICK / 2, 0]);
  for (let i = 0; i <= ACROSS; i++) ring.push([1 - (2 * i) / ACROSS, -THICK / 2, -1]);
  ring.push([-1, -THICK / 2, 0], [-1.012, 0, 0], [-1, THICK / 2, 0]);
  const m = ring.length;
  const n = Math.floor((N - 1) / every);
  const pos = new Float32Array((n + 1) * m * 3);
  const side = new Float32Array((n + 1) * m);
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < m; j++) {
      const k = i * m + j;
      pos[k * 3] = (i * every - MID) * DS;
      pos[k * 3 + 1] = ring[j][0];
      pos[k * 3 + 2] = ring[j][1];
      side[k] = ring[j][2];
    }
  const idx = new Uint32Array(n * (m - 1) * 6);
  let o = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m - 1; j++) {
      if (ring[j][2] !== ring[j + 1][2]) continue; // two points in one place
      const a = i * m + j;
      idx.set([a, a + m, a + 1, a + 1, a + m, a + m + 1], o);
      o += 6;
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("side", new BufferAttribute(side, 1));
  g.setIndex(new BufferAttribute(idx.slice(0, o), 1));
  return g;
}

// Past either end of the ribbon its points fold up into the end, which is cut
// in a swallowtail.
const ENDS = /* glsl */ `
uniform vec2 uEnds;
float inEnds(float s, float v) {
  float notch = (1.0 - abs(v)) * uWidth * 0.32;
  return clamp(s, uEnds.x - uTravel + notch, uEnds.y - uTravel - notch);
}`;

export function makeSatin(shared: Shared, light: Light, o: { cuts: number[]; fronts: Color[]; backs: Color[]; ends: [number, number]; every: number }) {
  const pad = <T>(a: T[], fill: T) => [...a, ...Array<T>(CUTS - a.length).fill(fill)];
  const own: Record<string, IUniform> = {
    uCuts: { value: pad(o.cuts, 1e6) },
    uFronts: { value: pad(o.fronts, o.fronts.at(-1)!) },
    uBacks: { value: pad(o.backs, o.backs.at(-1)!) },
    uEnds: { value: o.ends },
  };
  const geo = band(o.every);
  const mat = new ShaderMaterial({
    side: DoubleSide,
    defines: light.target ? {} : { NO_SHADOW: "" },
    uniforms: { ...shared, ...own },
    vertexShader: /* glsl */ `
      ${PATH}
      ${ENDS}
      attribute float side;
      varying vec3 vAt, vN, vT;
      varying vec2 vUv;
      varying float vSide;
      void main() {
        float s = inEnds(position.x, position.y);
        float v = position.y;
        vec3 p = onRibbon(s, v, position.z);
        vec3 ds = onRibbon(s + 0.05, v, position.z) - onRibbon(s - 0.05, v, position.z);
        vec3 dv = onRibbon(s, v + 0.04, position.z) - onRibbon(s, v - 0.04, position.z);
        vec3 n = normalize(cross(ds, dv));
        vN = side == 0.0 ? normalize(dv) * sign(v) : n * side;
        vT = normalize(ds);
        vAt = p;
        vUv = vec2(s + uTravel, v);
        vSide = side;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${LIGHT}
      ${OUT}
      uniform float uCuts[${CUTS}];
      uniform vec3 uFronts[${CUTS}], uBacks[${CUTS}];
      varying vec3 vAt, vN, vT;
      varying vec2 vUv;
      varying float vSide;
      void main() {
        // which stretch this is; the seams run on a slant
        float u = vUv.x - vUv.y * 0.55;
        int k = 0;
        float seam = 1e3;
        for (int i = 0; i < ${CUTS}; i++) {
          if (u > uCuts[i]) k = i + 1;
          seam = min(seam, abs(u - uCuts[i]));
        }
        k = min(k, ${CUTS - 1});
        vec3 dye = vSide < 0.0 ? uBacks[k] : uFronts[k];
        vec3 v = normalize(cameraPosition - vAt);
        vec3 n = normalize(vN);
        // the weave, gone before it is too fine to draw
        float px = fwidth(vUv.y) * 60.0;
        float weave = (sin(vUv.y * 380.0) * 0.5 + sin(vUv.x * 97.0 + vUv.y * 40.0) * 0.5) * (1.0 - smoothstep(0.35, 1.1, px));
        dye *= 1.0 + weave * 0.035;
        // a woven edge
        float edge = abs(vUv.y);
        float w = fwidth(edge) + 0.002;
        dye = mix(dye, deep(dye) * 1.5, 0.35 * (smoothstep(0.945, 0.945 + w, edge) - smoothstep(0.958, 0.958 + w, edge)));
        // seams are stitched: two rows of thread either side of a crease
        float sw = fwidth(u);
        dye = mix(dye, deep(dye), 0.7 * (1.0 - smoothstep(0.012, 0.03 + sw, seam)));
        float dash = smoothstep(0.35, 0.42, abs(fract(vUv.y * 13.0) - 0.5) + 0.16);
        float thread = (1.0 - smoothstep(0.012, 0.018 + sw, abs(seam - 0.11))) * dash;
        dye = mix(dye, min(dye * 1.6 + 0.16, 1.0), thread * 0.8);
        float shade = lit(vAt, n, 0.0);
        vec3 c = satin(dye, n, normalize(vT), v, shade, vSide == 0.0 ? 0.6 : 1.0);
        gl_FragColor = vec4(toScreen(c), 1.0);
      }`,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;

  const cast = new Mesh(
    geo,
    new ShaderMaterial({
      side: DoubleSide,
      blending: CAST.blending,
      uniforms: { ...shared, ...own },
      vertexShader: /* glsl */ `
        ${PATH}
        ${ENDS}
        varying vec3 vAt;
        varying float vGone;
        void main() {
          vAt = onRibbon(inEnds(position.x, position.y), position.y, position.z);
          vGone = 0.0;
          gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
        }`,
      fragmentShader: CAST.fragmentShader,
    }),
  );
  cast.frustumCulled = false;
  light.casters.add(cast);
  return { mesh, u: own };
}
