import { Color, Group, InstancedMesh, MeshBasicMaterial, Object3D, Shape, SphereGeometry } from "three";
import { Bag, orb, post, rod, sawn } from "../build";
import { letter, painted } from "../art";
import type { Kit } from "../hole";
import { C } from "../look";
import { FLOOR } from "../physics";

/* The course's own sign, as on a road out of town: two tilted poles, a
 * boomerang board, a starburst on top and a string of bulbs that chase. */

export function makeSign(kit: Kit, x: number, z: number, turn: number, size: number, top: string, below: string) {
  const group = new Group();
  group.position.set(x, FLOOR, z);
  group.rotation.y = turn;
  group.scale.setScalar(size);
  const b = new Bag();
  b.add(post(0.09, 5.1, 0.07, 0.03, 14), C.white, { x: -0.75, z: -0.16 });
  b.add(post(0.09, 4.0, 0.07, 0.03, 14), C.white, { x: 0.95, z: -0.16 });

  // the board, wider at the left, with a point that swings down to the ball
  const s = new Shape();
  s.moveTo(-1.95, 0.75);
  s.quadraticCurveTo(-2.15, 1.05, -1.75, 1.08);
  s.lineTo(1.55, 0.78);
  s.quadraticCurveTo(1.95, 0.72, 1.86, 0.35);
  s.lineTo(1.7, -0.55);
  s.quadraticCurveTo(1.62, -0.82, 1.3, -0.8);
  s.lineTo(-1.35, -0.72);
  s.quadraticCurveTo(-1.68, -0.7, -1.74, -0.4);
  s.closePath();
  const outline = s.getSpacedPoints(46);
  b.add(sawn(s, 0.2, 0.05, 10), C.red, { y: 3.15 });
  // the lower board
  b.add(sawn([[-1.0, 0.3], [1.35, 0.26], [1.22, -0.34], [-0.86, -0.3]], 0.16, 0.04), C.yellow, { y: 1.95, z: 0.02 });
  // starburst
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI;
    b.add(rod(0.022, i % 2 ? 1.2 : 1.75, 8), i % 2 ? C.yellow : C.white, { x: -0.75, y: 5.15, z: -0.16, rz: a });
    for (const k of [-1, 1]) {
      const l = (i % 2 ? 0.6 : 0.875) * k;
      b.add(orb(i % 2 ? 0.045 : 0.065, 10, 8), i % 2 ? C.white : C.yellow, { x: -0.75 - Math.sin(a) * l, y: 5.15 + Math.cos(a) * l, z: -0.16 });
    }
  }
  b.add(orb(0.17, 16, 12), C.red, { x: -0.75, y: 5.15, z: -0.16 });
  group.add(b.mesh(kit.look.paint));

  const face = painted(
    kit,
    3.5,
    1.7,
    200,
    (g, w, h) => {
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(-0.035);
      letter(g, top, 6, 66, 236, kit.club, "rgba(74,13,48,.75)", w * 0.84);
      letter(g, top, 0, 58, 236, kit.club, C.white, w * 0.84);
      g.restore();
    },
    { clear: true },
  );
  face.mesh.position.set(-0.05, 3.18, 0.106);
  const low = painted(kit, 2.1, 0.5, 200, (g, w, h) => letter(g, below, w / 2, h * 0.72, 74, kit.club, C.plum, w * 0.94), { clear: true });
  low.mesh.position.set(0.2, 1.93, 0.106);
  group.add(face.mesh, low.mesh);

  const bulbs = new InstancedMesh(new SphereGeometry(0.055, 12, 8), new MeshBasicMaterial({ toneMapped: false }), outline.length);
  const o = new Object3D();
  const on = new Color("#fff3c4");
  const off = new Color("#ff9d3c");
  outline.forEach((p, i) => {
    o.position.set(p.x * 0.945 - 0.003, 3.15 + (p.y - 0.13) * 0.9 + 0.13, 0.12);
    o.updateMatrix();
    bulbs.setMatrixAt(i, o.matrix);
    bulbs.setColorAt(i, i % 3 ? off : on);
  });
  group.add(bulbs);
  let step = -1;
  return {
    group,
    step(t: number, run: boolean): boolean {
      const n = run ? Math.floor(t * 5) : step < 0 ? 0 : step;
      if (n !== step) {
        step = n;
        for (let i = 0; i < outline.length; i++) bulbs.setColorAt(i, (i + n) % 3 ? off : on);
        bulbs.instanceColor!.needsUpdate = true;
      }
      return run;
    },
  };
}
