import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from "three";
import { seeded } from "../../../_worlds/kit/motion";
import type { Stage } from "../../../_worlds/kit/stage";
import { C } from "./look";
import { FLOOR } from "./physics";

/* The plaza everything stands on: painted concrete, flecked. */

export function makeGround(stage: Stage) {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, S, S);
  const rnd = seeded(3);
  for (let i = 0; i < 5200; i++) {
    const v = rnd();
    g.fillStyle = v > 0.5 ? `rgba(255,255,255,${rnd() * 0.5})` : `rgba(170,60,100,${rnd() * 0.12})`;
    const r = 0.5 + rnd() * 1.5;
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, r, 0, 7);
    g.fill();
  }
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.setScalar(70);
  t.anisotropy = 4;
  const plane = new Mesh(new PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: C.pink, map: t, roughness: 0.92 }));
  plane.position.y = FLOOR;
  plane.receiveShadow = true;

  stage.scene.add(plane);
}
