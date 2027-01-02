import { CanvasTexture, Color, type Fog, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector2, type MeshBasicMaterial } from "three";
import { seeded } from "../../../_worlds/kit/motion";
import type { Stage } from "../../../_worlds/kit/stage";
import { shadeOn } from "./look";
import { FLOOR } from "./physics";

/* The plaza everything stands on: painted concrete, flecked, with broad rings
 * round the hole you're at. Go to the next one and its color spills out from
 * under it, over the whole plaza. */

/** Ground, far haze, and what shade looks like on it. */
const COATS = {
  pink: ["#f4849c", "#f79bab", "#7d1440"],
  sky: ["#62bfe2", "#93d8ec", "#0c3f7c"],
  yellow: ["#f3b200", "#ffc53a", "#8f3304"],
} as const;
export type Coat = keyof typeof COATS;
/** How far the paint runs before it's everywhere. */
const ALL = 150;

export function makeGround(stage: Stage, fog: Fog, haze: MeshBasicMaterial) {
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
  const plane = new Mesh(new PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: t, roughness: 0.92 }));
  plane.position.y = FLOOR;
  plane.receiveShadow = true;
  const u = {
    uWas: { value: new Color(COATS.pink[0]) },
    uNow: { value: new Color(COATS.pink[0]) },
    uOld: { value: new Vector2() },
    uAt: { value: new Vector2() },
    uRun: { value: ALL },
  };
  plane.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vFloor;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFloor = position.xz;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vFloor;
uniform vec3 uWas, uNow;
uniform vec2 uOld, uAt;
uniform float uRun;
vec3 coat(vec3 c, float d) {
  float w = fwidth(d) + 0.01;
  // three rings, each a little wider than the last
  float k = smoothstep(9.4 - w, 9.4 + w, d) - smoothstep(11.6 - w, 11.6 + w, d)
    + smoothstep(13.4 - w, 13.4 + w, d) - smoothstep(16.2 - w, 16.2 + w, d)
    + smoothstep(18.4 - w, 18.4 + w, d) - smoothstep(22.0 - w, 22.0 + w, d);
  return c * mix(vec3(1.0), vec3(0.93, 0.89, 0.92), k);
}`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
float d = distance(vFloor, uAt);
float e = fwidth(d) + 0.01;
vec3 paint = mix(coat(uNow, d), coat(uWas, distance(vFloor, uOld)), smoothstep(uRun - e, uRun + e, d));
// the wet edge
float lip = smoothstep(uRun - 1.4 - e, uRun - 1.4 + e, d) * (1.0 - smoothstep(uRun - e, uRun + e, d));
diffuseColor.rgb *= mix(paint, vec3(1.0, 0.87, 0.72), lip);`,
      );
  };
  stage.scene.add(plane);

  let now: Coat = "pink";
  const tone = { fog: [new Color(COATS.pink[1]), new Color(COATS.pink[1])], shade: [new Color(COATS.pink[2]), new Color(COATS.pink[2])] };
  const air = (k: number) => {
    fog.color.lerpColors(tone.fog[0], tone.fog[1], k);
    haze.color.copy(fog.color);
    shadeOn.value.lerpColors(tone.shade[0], tone.shade[1], k);
  };
  air(1);
  let t01 = 1;
  return {
    /** Paint it: this coat, spilling from here. */
    paint(c: Coat, x: number, z: number, cut: boolean) {
      if (c !== now || cut || t01 === 1) {
        u.uWas.value.copy(u.uNow.value);
        u.uOld.value.copy(u.uAt.value);
        tone.fog[0].copy(fog.color);
        tone.shade[0].copy(shadeOn.value);
      }
      u.uNow.value.set(COATS[c][0]);
      // the sky's sheen puts a little blue on everything; yellow goes dull with it
      if (c === "yellow") u.uNow.value.b = -0.028;
      tone.fog[1].set(COATS[c][1]);
      tone.shade[1].set(COATS[c][2]);
      u.uAt.value.set(x, z);
      now = c;
      t01 = cut ? 1 : 0;
      u.uRun.value = cut ? ALL : 0;
      if (cut) air(1);
    },
    step(dt: number): boolean {
      if (t01 === 1) return false;
      t01 = Math.min(1, t01 + dt / 1.15);
      // slow off the mark, then it runs
      u.uRun.value = t01 === 1 ? ALL : 90 * t01 ** 2.2;
      air(Math.min(1, t01 * 1.4));
      return true;
    },
  };
}
