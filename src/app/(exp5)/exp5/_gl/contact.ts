import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from "three";
import { clamp } from "../../../_worlds/kit/motion";
import { LOOKS } from "../_lib/look";
import type { Bench, Part } from "./bench";

/* Where a thing meets the floor it is a little darker than its shadow. One
 * soft patch under every foot, worked out from what stands below ankle
 * height; the patch goes when its part sinks or leaves the floor. */

const LOW = 0.24;
const CELL = 0.7;
const SOFT = 0.42;

type Foot = { part: Part; x: number; z: number; w: number; d: number };

function feet(part: Part, v: Vector3): Foot[] {
  const cells = new Map<string, { i: number; k: number; x0: number; x1: number; z0: number; z1: number; seen?: boolean }>();
  part.body.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh || "isInstancedMesh" in mesh) return;
    const a = mesh.geometry.attributes.position;
    for (let n = 0; n < a.count; n++) {
      v.fromBufferAttribute(a, n).applyMatrix4(mesh.matrixWorld);
      if (v.y > LOW) continue;
      const i = Math.floor(v.x / CELL);
      const k = Math.floor(v.z / CELL);
      const c = cells.get(`${i},${k}`);
      if (!c) cells.set(`${i},${k}`, { i, k, x0: v.x, x1: v.x, z0: v.z, z1: v.z });
      else {
        c.x0 = Math.min(c.x0, v.x);
        c.x1 = Math.max(c.x1, v.x);
        c.z0 = Math.min(c.z0, v.z);
        c.z1 = Math.max(c.z1, v.z);
      }
    }
  });
  // cells that touch are one foot; big flat bases have corners far apart
  const all = [...cells.values()];
  const out: Foot[] = [];
  for (const c of all) {
    if (c.seen) continue;
    c.seen = true;
    const todo = [c];
    let [x0, x1, z0, z1] = [c.x0, c.x1, c.z0, c.z1];
    while (todo.length) {
      const e = todo.pop()!;
      x0 = Math.min(x0, e.x0);
      x1 = Math.max(x1, e.x1);
      z0 = Math.min(z0, e.z0);
      z1 = Math.max(z1, e.z1);
      for (const q of all)
        if (!q.seen && Math.abs(q.i - e.i) < 2 && Math.abs(q.k - e.k) < 2) {
          q.seen = true;
          todo.push(q);
        }
    }
    out.push({ part, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: (x1 - x0) / 2, d: (z1 - z0) / 2 });
  }
  return out;
}

export function contact(b: Bench) {
  const v = new Vector3();
  b.group.updateMatrixWorld(true);
  const all = b.parts.flatMap((p) => feet(p, v));
  const half = new Float32Array(all.length * 2);
  all.forEach((f, i) => half.set([f.w, f.d], i * 2));
  const geo = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  geo.setAttribute("foot", new InstancedBufferAttribute(half, 2));
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { shade: { value: new Color(LOOKS[b.id].shade).multiplyScalar(0.72) } },
    vertexShader: /* glsl */ `
      attribute vec2 foot;
      varying vec2 vQ, vH; varying float vA;
      void main(){
        vH = foot;
        vQ = position.xz * 2. * (foot + ${SOFT});
        vA = length(instanceMatrix[0].xyz) / (2.*(foot.x + ${SOFT}));
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 shade; varying vec2 vQ, vH; varying float vA;
      void main(){
        float r = min(min(vH.x, vH.y), .8);
        vec2 q = abs(vQ) - vH + r;
        float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
        float a = smoothstep(${SOFT}, -.05, d);
        gl_FragColor = vec4(shade, a*a*.62*vA);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(geo, mat, Math.max(1, all.length));
  mesh.count = all.length;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.position.y = 0.012;
  mesh.raycast = () => {};
  b.group.add(mesh);
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  const g = b.group.position;
  return () => {
    all.forEach((f, i) => {
      const up = f.part.body.position.y;
      const k = f.part.pop.visible ? clamp(1 + f.part.pop.position.y / 0.8) * clamp(1 - up / 0.8) : 0;
      m.compose(v.set(f.x - g.x, 0, f.z - g.z), q, s.set(2 * (f.w + SOFT) * k, 1, 2 * (f.d + SOFT) * k));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
