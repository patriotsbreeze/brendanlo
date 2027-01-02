import {
  BackSide,
  BufferAttribute,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  PlaneGeometry,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { seeded } from "../../../_worlds/kit/motion";
import type { Stage } from "../../../_worlds/kit/stage";

/* The course's paint pots, its materials and its one late sun. Nearly
 * everything is a single enamel material that takes its color from the
 * shape's own points, so a whole green is a few draws. */

export const C = {
  pink: "#f4849c",
  rose: "#ec6f8c",
  turf: "#1d8f5b",
  plum: "#4a0d30",
  yellow: "#ffbb22",
  red: "#e0301f",
  blue: "#1d5fd0",
  sky: "#7fd0ea",
  magenta: "#cf2263",
  white: "#fff0dc",
  wood: "#c7803f",
  leaf: "#17804f",
  leafLight: "#4fb05a",
} as const;

/** What shade looks like on the plaza's color of the moment. */
export const shadeOn = { value: new Color("#7d1440") };

/** Shared by everything that sways. */
export const wind = { value: 0 };

const sway = (amount: string) => (s: WebGLProgramParametersWithUniforms) => {
  s.uniforms.uWind = wind;
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\nuniform float uWind;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${amount}`);
};

export type Look = ReturnType<typeof makeLook>;

export function makeLook(stage: Stage) {
  const { renderer, scene } = stage;

  // the sky the enamel mirrors: warm above, pink bounce below, one bright bank
  const pm = new PMREMGenerator(renderer);
  const sky = new Scene();
  const dome = new SphereGeometry(10, 32, 24);
  const pos = dome.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new Color();
  const top = new Color("#a9d8ff").multiplyScalar(1.15);
  const mid = new Color("#ffe3c0").multiplyScalar(1.2);
  const low = new Color("#c9577a").multiplyScalar(0.75);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 10;
    if (y > 0) c.copy(mid).lerp(top, Math.min(1, y * 1.6));
    else c.copy(mid).lerp(low, Math.min(1, -y * 5));
    c.toArray(col, i * 3);
  }
  dome.setAttribute("color", new BufferAttribute(col, 3));
  sky.add(new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
  const bank = new Mesh(new PlaneGeometry(7, 3.4), new MeshBasicMaterial({ color: new Color(9, 7.6, 5.6), side: DoubleSide }));
  bank.position.set(-5, 5, 3.6);
  bank.lookAt(0, 0, 0);
  sky.add(bank);
  const env = pm.fromScene(sky, 0.02).texture;
  sky.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
  });
  pm.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.7;

  const sun = new DirectionalLight("#ffdba6", 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(stage.env.tier === "high" ? 2048 : stage.env.tier === "mid" ? 1536 : 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 2.2;
  scene.add(sun, sun.target);

  const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.46 });
  const gloss = new MeshStandardMaterial({ vertexColors: true, roughness: 0.14 });
  const matte = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const metal = new MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.26, envMapIntensity: 1.7 });
  const glow = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  /** Painted-on shade where things meet the ground: color with alpha. */
  const shade = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // the shade on the plaza is the red one; on the grass it's green and stays so
  shade.onBeforeCompile = (s) => {
    s.uniforms.uShade = shadeOn;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uShade;").replace("#include <color_fragment>", "#include <color_fragment>\nif (vColor.r > vColor.g) diffuseColor.rgb = uShade;");
  };
  /** Cloth on a pole: free toward +x. */
  const cloth = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: DoubleSide });
  cloth.onBeforeCompile = sway("transformed.z += sin(uWind * 5.0 - position.x * 5.5) * position.x * 0.2; transformed.y += sin(uWind * 4.0 - position.x * 4.0) * position.x * 0.06;");
  /** Palm leaves. */
  const leaf = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: DoubleSide });
  leaf.onBeforeCompile = sway("transformed.y += sin(uWind * 1.7 + position.x * 1.3 + position.z) * 0.035 * dot(position.xz, position.xz);");
  // lit from above on both sides, or the undersides go grey
  const bend = leaf.onBeforeCompile;
  leaf.onBeforeCompile = (s, r) => {
    bend(s, r);
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;");
  };

  const turfTex = turfTexture(stage);
  const turf = new MeshStandardMaterial({ map: turfTex, roughness: 0.96, bumpMap: turfTex, bumpScale: 0.6 });

  return { env, sun, paint, gloss, matte, metal, glow, shade, cloth, leaf, turf, turfTex };
}

/** Cut grass, four units to a tile: two light and two dark mown stripes with
 * short blades all over. */
function turfTexture(stage: Stage): Texture {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d")!;
  const rnd = seeded(7);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? "#1c9360" : "#25a56c";
    g.fillRect(0, (i * S) / 4, S, S / 4 + 1);
  }
  for (let i = 0; i < 26000; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const up = rnd();
    g.strokeStyle = up > 0.5 ? `rgba(120,220,140,${0.06 + rnd() * 0.16})` : `rgba(4,70,46,${0.08 + rnd() * 0.2})`;
    g.lineWidth = 1.2 + rnd() * 1.4;
    const a = rnd() * 6.28;
    const l = 4 + rnd() * 8;
    for (const ox of x > S - 12 ? [0, -S] : [0]) {
      g.beginPath();
      g.moveTo(x + ox, y);
      g.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  }
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
  return t;
}
