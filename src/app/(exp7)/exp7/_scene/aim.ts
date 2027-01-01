import { CircleGeometry, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, RingGeometry } from "three";
import { damp } from "../../../_worlds/kit/motion";
import { bent, block, Bag, post } from "./build";
import { C, type Look } from "./look";
import { R } from "./physics";

/* The putter, and the dots that show where the ball would go. */

const DOTS = 30;

export function makeAim(look: Look) {
  const group = new Group();

  const mat = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, depthWrite: false });
  const dots = new InstancedMesh(new CircleGeometry(1, 16).rotateX(-Math.PI / 2), mat, DOTS);
  dots.frustumCulled = false;
  dots.renderOrder = 3;
  dots.count = 0;
  const ring = new Mesh(new RingGeometry(R * 1.7, R * 2.15, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#fff6ea", transparent: true, opacity: 0, depthWrite: false }));
  ring.renderOrder = 2;

  // the club: a painted mallet head with a sight line, bent neck, striped grip
  const bag = new Bag();
  bag.add(block(0.62, 0.2, 0.24, 0.07, 3), C.red, { y: 0.13 });
  bag.add(block(0.06, 0.03, 0.2, 0.01), C.white, { y: 0.225 });
  bag.add(block(0.6, 0.16, 0.03, 0.01), C.white, { y: 0.13, z: -0.115 });
  bag.add(
    bent(
      [
        [0.2, 0.2, 0.03],
        [0.2, 0.42, 0.05],
        [0.28, 0.75, 0.16],
        [0.36, 1.1, 0.27],
      ],
      0.035,
      14,
      10,
    ),
    C.white,
  );
  const tilt = 0.31;
  bag.add(post(0.036, 2.1, 0.042, 0.02, 12), C.white, { x: 0.36, y: 1.08, z: 0.265, rx: tilt, rz: -0.16 });
  bag.add(post(0.068, 1.05, 0.08, 0.03, 14), (_x, y) => (Math.floor(y * 9) % 2 ? C.yellow : C.blue), { x: 0.36 + 0.33, y: 1.08 + 1.98, z: 0.265 + 0.64, rx: tilt, rz: -0.16 });
  const club = new Group();
  club.add(bag.mesh(look.paint));
  club.visible = false;
  group.add(dots, ring, club);

  const o = new Object3D();
  const calm = new Color("#fff6ea");
  const hot = new Color("#ffcf3a");
  const tone = new Color();
  let back = 0; // how far the club stands behind the ball
  let swing = -1; // seconds into the stroke, or -1
  let struck: (() => void) | null = null;
  let hide = 0;
  let pulse = 0;

  return {
    group,
    club,
    /** Aim along (dx, dz) with power 0..1 at a ball at (x, y, z). */
    show(x: number, y: number, z: number, dx: number, dz: number, power: number, path: { x: number; y: number; z: number }[]) {
      const n = Math.min(DOTS, path.length);
      tone.copy(calm).lerp(hot, power);
      mat.color.copy(tone);
      for (let i = 0; i < n; i++) {
        const p = path[i];
        o.position.set(p.x, p.y - R + 0.016, p.z);
        o.scale.setScalar(0.085 * (1 - (i / DOTS) * 0.65));
        o.updateMatrix();
        dots.setMatrixAt(i, o.matrix);
      }
      dots.count = n;
      dots.instanceMatrix.needsUpdate = true;
      club.visible = true;
      hide = 0;
      club.position.set(x, y - R, z);
      club.rotation.y = Math.atan2(-dx, -dz);
      back = 0.2 + power * 1.25;
      club.children[0].position.z = R + 0.13 + back;
    },
    /** Let go: the club comes down and then() is the moment it meets the ball. */
    strike(then: () => void, now = false) {
      dots.count = 0;
      if (now) {
        club.visible = false;
        return then();
      }
      struck = then;
      swing = 0;
    },
    cancel() {
      dots.count = 0;
      club.visible = false;
      swing = -1;
    },
    /** The ring that says the ball is waiting for you. */
    ready(x: number, y: number, z: number, on: boolean) {
      ring.position.set(x, y - R + 0.012, z);
      ring.visible = on;
    },
    step(dt: number, loop: boolean): boolean {
      let busy = false;
      if (ring.visible) {
        pulse += dt;
        const k = loop ? (pulse * 0.7) % 1 : 0.2;
        ring.scale.setScalar(0.85 + k * 0.9);
        (ring.material as MeshBasicMaterial).opacity = loop ? 0.95 * (1 - k) : 0.8;
        busy = loop;
      }
      if (swing >= 0) {
        swing += dt;
        const k = Math.min(1, swing / 0.09);
        club.children[0].position.z = R + 0.13 + back * (1 - k * k);
        if (k >= 1) {
          swing = -1;
          hide = 0.0001;
          struck?.();
          struck = null;
        }
        busy = true;
      } else if (hide > 0) {
        // follow through, then up and away
        hide += dt;
        const b = club.children[0];
        b.position.z = damp(b.position.z, R - 0.35, 12, dt);
        b.position.y = hide > 0.22 ? b.position.y + dt * 14 : 0;
        if (hide > 0.7) {
          club.visible = false;
          b.position.y = 0;
          hide = 0;
        }
        busy = true;
      }
      return busy;
    },
  };
}
