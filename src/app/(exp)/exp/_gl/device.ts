import {
  BoxGeometry,
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Shape,
  ShapeGeometry,
  Vector3,
  BufferAttribute,
  BufferGeometry,
  type Texture,
} from "three";

/** One geometry from several with the same attributes (boxes, cylinders),
 * indexed, no groups. Stands in for three's mergeGeometries, whose checks
 * and messages cost more of the engine chunk than the merge itself. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const out = new BufferGeometry();
  for (const n of Object.keys(parts[0].attributes)) {
    const all = parts.map((g) => g.getAttribute(n).array as Float32Array);
    const arr = new Float32Array(all.reduce((s, a) => s + a.length, 0));
    all.reduce((o, a) => (arr.set(a, o), o + a.length), 0);
    out.setAttribute(n, new BufferAttribute(arr, parts[0].getAttribute(n).itemSize));
  }
  const index: number[] = [];
  let base = 0;
  for (const g of parts) {
    const count = g.getAttribute("position").count;
    for (let i = 0; i < (g.index?.count ?? count); i++) index.push((g.index ? g.index.getX(i) : i) + base);
    base += count;
  }
  out.setIndex(index);
  return out;
}

/* The phone, in units of its own width (W = 1). Proportions as the CSS phone
 * (Device.tsx): bezel 2.24% of the width and outer corner 13.7% (pickle-ai
 * scripts/build-store-screenshots.mjs:145-148), depth 11.5% (iPhone 16 Pro,
 * 8.25 / 71.5 mm). Corners are superellipses (n = 5), not arcs, so the
 * outline reads as an iphone's.
 *
 * Four draw calls: the titanium body, the glass, the screen and the buttons
 * (merged). No glare layer: on a phone leaning back it washed the screen
 * white. The screen is unlit and not tone mapped, so the capture's pixels
 * are the capture's.
 *
 * Screen textures are uploaded unflipped (row 0 is the capture's top), so
 * screen v runs from the top: v = 0.5 - y / sh. */

export const BEZEL = 0.0224;
export const R_OUT = 0.137;
export const DEPTH = 0.115;
const BEVEL = 0.018;

export function squircle(w: number, h: number, r: number, n = 5, seg = 14): Shape {
  const s = new Shape();
  const hw = w / 2;
  const hh = h / 2;
  const e = Math.min(r * 1.25, hw, hh);
  const corner = (cx: number, cy: number, a0: number) => {
    for (let k = 0; k <= seg; k++) {
      const t = a0 + (k / seg) * (Math.PI / 2);
      const c = Math.cos(t);
      const si = Math.sin(t);
      s.lineTo(
        cx + Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * e,
        cy + Math.sign(si) * Math.pow(Math.abs(si), 2 / n) * e,
      );
    }
  };
  s.moveTo(-hw + e, -hh);
  s.lineTo(hw - e, -hh);
  corner(hw - e, -hh + e, -Math.PI / 2);
  s.lineTo(hw, hh - e);
  corner(hw - e, hh - e, 0);
  s.lineTo(-hw + e, hh);
  corner(-hw + e, hh - e, Math.PI / 2);
  s.lineTo(-hw, -hh + e);
  corner(-hw + e, -hh + e, Math.PI);
  return s;
}

export type Phone = {
  group: Group;
  W: number;
  H: number;
  /** screen width and height */
  sw: number;
  sh: number;
  setScreen(tex: Texture | null): void;
  /** A point on the screen, in the group's space; u, v from the capture's top left. */
  screenPoint(u: number, v: number, out?: Vector3): Vector3;
  /** The phone's outline corners, in the group's space. */
  corners(): Vector3[];
  dispose(): void;
};

// frame: black titanium, the feasibility prototype's (redesign3d proto/device.js)
export function makePhone({ aspect, frame = "#2e2e30" }: { aspect: number; frame?: string }): Phone {
  const sw = 1 - 2 * BEZEL;
  const sh = sw / aspect;
  const W = 1;
  const H = sh + 2 * BEZEL;

  const bodyGeo = new ExtrudeGeometry(squircle(W - 2 * BEVEL, H - 2 * BEVEL, R_OUT - BEVEL), {
    depth: DEPTH - 2 * BEVEL,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 5,
    curveSegments: 4,
  });
  bodyGeo.translate(0, 0, -(DEPTH - 2 * BEVEL) / 2);
  bodyGeo.computeVertexNormals();
  // black titanium, lit only by the room environment
  const metal = new MeshPhysicalMaterial({
    color: new Color(frame),
    metalness: 1,
    roughness: 0.24,
    clearcoat: 0.5,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.15,
  });

  // the glass, inset to leave a hairline of metal round it; #050506 is the
  // screen black of proto/device.js (and the CSS phone's front,
  // device.module.css)
  const RIM = 0.006;
  const glassGeo = new ShapeGeometry(squircle(W - 2 * RIM, H - 2 * RIM, R_OUT - RIM));
  const glassMat = new MeshPhysicalMaterial({
    color: 0x050506,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  });
  const glass = new Mesh(glassGeo, glassMat);
  glass.position.z = DEPTH / 2 + 0.0004;

  const screenGeo = new ShapeGeometry(squircle(sw, sh, R_OUT - BEZEL, 5, 18));
  {
    const p = screenGeo.attributes.position;
    const uv = screenGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / sw + 0.5, 0.5 - p.getY(i) / sh);
    uv.needsUpdate = true;
  }
  const screenMat = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const screen = new Mesh(screenGeo, screenMat);
  screen.position.z = DEPTH / 2 + 0.0008;
  screen.visible = false;

  // action, volume up and down on the left; power and camera control on the right
  const btn = (len: number, y: number, side: number): BufferGeometry => {
    const b = new BoxGeometry(0.012, len, DEPTH * 0.42);
    b.translate(side * (W / 2 + 0.002), y, 0);
    return b;
  };
  const parts = [btn(0.07, H * 0.3, -1), btn(0.13, H * 0.19, -1), btn(0.13, H * 0.06, -1), btn(0.2, H * 0.14, 1), btn(0.12, -H * 0.12, 1)];
  const buttonsGeo = merge(parts);
  parts.forEach((p) => p.dispose());
  const buttons = new Mesh(buttonsGeo, metal);

  const group = new Group();
  group.add(new Mesh(bodyGeo, metal), glass, screen, buttons);

  return {
    group,
    W,
    H,
    sw,
    sh,
    setScreen(tex) {
      screenMat.map = tex;
      screenMat.needsUpdate = true;
      screen.visible = Boolean(tex);
    },
    screenPoint(u, v, out = new Vector3()) {
      return out.set((u - 0.5) * sw, (0.5 - v) * sh, DEPTH / 2 + 0.001);
    },
    corners() {
      const z = DEPTH / 2;
      return [new Vector3(-W / 2, -H / 2, z), new Vector3(W / 2, -H / 2, z), new Vector3(W / 2, H / 2, z), new Vector3(-W / 2, H / 2, z)];
    },
    dispose() {
      bodyGeo.dispose();
      glassGeo.dispose();
      screenGeo.dispose();
      buttonsGeo.dispose();
      metal.dispose();
      glassMat.dispose();
      screenMat.dispose();
    },
  };
}
