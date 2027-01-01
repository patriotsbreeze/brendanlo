import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture, Vector3 } from "three";
import { makePhone } from "../../../../(exp)/exp/_gl/device";
import { Spring } from "../../../../_worlds/kit/motion";
import { picture } from "../../../../_worlds/kit/textures";
import { Bag, orb, post, sawn, rounded } from "../build";
import type { Kit, Tap } from "../hole";
import { C } from "../look";
import { FLOOR } from "../physics";

/* A phone as big as a road sign, on two poles by the cup, with the real app's
 * screens on it. It turns once round to change them. */

export type Board = { group: Group; tap: Tap; show(i: number): void; next(): void; step(dt: number): boolean };

function turner(kit: Kit, group: Group, face: Group, count: number, put: (i: number) => void) {
  const spin = new Spring(0, 1.15, 0.62);
  let want = 0;
  let shown = 0;
  let turns = 0;
  const go = (i: number) => {
    if (i === want || !count) return;
    want = i;
    if (kit.reduced) return void put((shown = i));
    turns++;
    spin.to = turns;
  };
  return {
    show: go,
    next: () => go((want + 1) % count),
    step(dt: number): boolean {
      const busy = spin.step(dt);
      // changed while its back is to you
      if (shown !== want && spin.x > turns - 0.62) put((shown = want));
      face.rotation.y = spin.x * Math.PI * 2;
      return busy;
    },
  };
}

export function phoneSign(kit: Kit, shots: string[], x: number, z: number, turn: number, h: number, paint: string): Board {
  const group = new Group();
  group.position.set(x, FLOOR, z);
  group.rotation.y = turn;
  const phone = makePhone({ aspect: 471 / 1024 });
  const k = h / phone.H;
  const face = new Group();
  face.position.y = 0.62 + h / 2;
  phone.group.scale.setScalar(k);
  phone.group.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = o.geometry.attributes.position.count > 300;
  });
  face.add(phone.group);
  const b = new Bag();
  b.add(post(0.085, 0.66 + h / 2, 0.07, 0.02, 12), C.white, { z: -0.16 });
  b.add(post(0.42, 0.12, 0.34, 0.05, 24), paint, {});
  b.add(orb(0.1, 14, 10), C.yellow, { y: 0.66 + h, z: -0.12 });
  group.add(b.mesh(kit.look.paint), face);

  const texs: (Texture | null)[] = shots.map(() => null);
  let at = 0;
  const put = (i: number) => {
    at = i;
    if (texs[i]) phone.setScreen(texs[i]);
    kit.stage.wake();
  };
  shots.forEach((src, i) =>
    picture(kit.stage, src, { top: true })
      .then((t) => {
        texs[i] = t;
        if (i === at) put(i);
      })
      .catch(() => {}),
  );
  const t = turner(kit, group, face, shots.length, put);
  return { group, tap: { at: new Vector3(x, FLOOR + 0.6 + h / 2, z), r: h * 0.36, go: () => t.next() }, ...t };
}

/** A billboard for a web page's wide screens, with a scalloped top. */
export function billboard(kit: Kit, shots: string[], x: number, z: number, turn: number, w: number, aspect: number, paint: string, lift = 0.8): Board {
  const group = new Group();
  group.position.set(x, FLOOR, z);
  group.rotation.y = turn;
  const h = w / aspect;
  const face = new Group();
  face.position.y = lift + h / 2;
  const legs = new Bag();
  for (const s of [-1, 1]) legs.add(post(0.09, lift + h * 0.6, 0.075, 0.02, 12), C.white, { x: s * w * 0.3, z: -0.17 });
  group.add(legs.mesh(kit.look.paint), face);
  const b = new Bag();
  b.add(sawn(rounded(w + 0.34, h + 0.34, 0.14), 0.16, 0.04), paint);
  const n = Math.round(w / 0.5);
  for (let i = 0; i < n; i++) b.add(orb(0.055, 10, 8), C.white, { x: ((i + 0.5) / n - 0.5) * w, y: h / 2 + 0.1, z: 0.1 });
  for (let i = 0; i < n; i++) b.add(orb(0.055, 10, 8), C.white, { x: ((i + 0.5) / n - 0.5) * w, y: -h / 2 - 0.1, z: 0.1 });
  face.add(b.mesh(kit.look.paint));
  const mat = new MeshBasicMaterial({ color: "#fff0dc", toneMapped: false });
  const pic = new Mesh(new PlaneGeometry(w, h), mat);
  pic.position.z = 0.085;
  face.add(pic);

  const texs: (Texture | null)[] = shots.map(() => null);
  let at = 0;
  const put = (i: number) => {
    at = i;
    const t = texs[i];
    if (!t) return;
    mat.map = t;
    mat.color.set("#ffffff");
    mat.needsUpdate = true;
    kit.stage.wake();
  };
  shots.forEach((src, i) =>
    picture(kit.stage, src)
      .then((t) => {
        texs[i] = t;
        if (i === at) put(i);
      })
      .catch(() => {}),
  );
  const t = turner(kit, group, face, shots.length, put);
  return { group, tap: { at: new Vector3(x, FLOOR + lift + h / 2, z), r: w * 0.4, go: () => t.next() }, ...t };
}
