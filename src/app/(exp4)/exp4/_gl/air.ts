import { AdditiveBlending, BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, Points, ShaderMaterial, Vector3 } from "three";
import { seeded } from "../../../_worlds/kit/motion";
import type { TvSet } from "./heap";

/* The air: each screen's glow spilling past its edges, and dust that takes
 * the color of whatever it drifts in front of. */

export function halos(sets: TvSet[]) {
  const SPREAD = 2.6;
  const geo = new PlaneGeometry(1, 1);
  const tint = new InstancedBufferAttribute(new Float32Array(sets.length * 3), 3);
  geo.setAttribute("tint", tint);
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    vertexShader: `attribute vec3 tint; varying vec3 vT; varying vec2 vP;
      void main() { vT = tint; vP = (uv - .5) * ${SPREAD.toFixed(1)} * 2.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 vT; varying vec2 vP;
      void main() {
        // nothing over the picture itself, only round it
        vec2 q = abs(vP) - .72; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .27;
        float a = smoothstep(-.05, .06, d) * exp(-max(d, 0.) * 4.2);
        float edge = 1. - smoothstep(.9, ${(SPREAD - 1.02).toFixed(2)}, d);
        gl_FragColor = vec4(vT * a * edge * .2, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(geo, mat, sets.length);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  const M = new Matrix4();
  return {
    mesh,
    place() {
      sets.forEach((s, i) => {
        const sc = s.plan.model ? s.group.scale.x : 1;
        const gl = s.built.glass;
        M.copy(s.group.matrixWorld);
        M.multiply(new Matrix4().makeTranslation(gl.x, gl.y, gl.z + gl.bulge + 0.03 / sc));
        M.multiply(new Matrix4().makeScale(gl.w * SPREAD, gl.h * SPREAD, 1));
        mesh.setMatrixAt(i, M);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    step() {
      sets.forEach((s, i) => tint.setXYZ(i, s.color.r, s.color.g, s.color.b));
      tint.needsUpdate = true;
    },
  };
}

export function dust(sets: TvSet[], wide: boolean) {
  const N = wide ? 170 : 90;
  const rnd = seeded(21);
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const seed = Float32Array.from({ length: N }, () => rnd() * 6.28);
  for (let i = 0; i < N; i++) pos.set([(rnd() - 0.5) * (wide ? 5 : 2.4), rnd() * (wide ? 2.7 : 4), 1.1 + rnd() * 2.2], i * 3);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("tint", new BufferAttribute(col, 3));
  geo.setAttribute("seed", new BufferAttribute(seed, 1));
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { uT: { value: 0 }, uSize: { value: 1 } },
    vertexShader: `attribute vec3 tint; attribute float seed; uniform float uT, uSize; varying vec3 vT;
      void main() { vT = tint * (.5 + .5 * sin(uT * .8 + seed * 3.));
        vec3 p = position + vec3(sin(uT * .11 + seed) * .16, sin(uT * .07 + seed * 2.) * .12, cos(uT * .09 + seed) * .1);
        vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = uSize * (.6 + fract(seed * 7.) * .9) / -q.z; }`,
    fragmentShader: `varying vec3 vT; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .2, d); gl_FragColor = vec4(vT * a * .5, 1.);
      #include <colorspace_fragment>
    }`,
  });
  const pts = new Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 6;
  const v = new Vector3();
  let k = 0;
  return {
    pts,
    mat,
    /** A few motes at a time find out what light they are in. */
    step(t: number) {
      mat.uniforms.uT.value = t;
      for (let n = 0; n < 24; n++) {
        const i = k++ % N;
        v.fromArray(pos, i * 3);
        let r = 0;
        let g = 0;
        let b = 0;
        for (const s of sets) {
          const d2 = v.distanceToSquared(s.at);
          const w = 0.12 / (0.1 + d2);
          r += s.color.r * w;
          g += s.color.g * w;
          b += s.color.b * w;
        }
        col.set([r, g, b], i * 3);
      }
      geo.attributes.tint.needsUpdate = true;
    },
  };
}
