import {
  BufferAttribute,
  CanvasTexture,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { SLOTS, type Glow } from "./light";

/* Shag: the floor drawn a dozen times, each a little higher and only where a
 * tuft of yarn still is. The light is worked out at the vertices, for every
 * screen, with the sitter in the way: so there are as many soft shadows as
 * there are sets, each the color of the others. */

export function carpet(glow: Glow, shade: CanvasTexture, area: { x: number; z0: number; z1: number }, layers: number) {
  const flat = new PlaneGeometry(area.x * 2, area.z1 - area.z0, 56, 34);
  flat.rotateX(-Math.PI / 2);
  flat.translate(0, 0, (area.z0 + area.z1) / 2);
  const geo = new InstancedBufferGeometry();
  geo.index = flat.index;
  geo.setAttribute("position", flat.attributes.position);
  geo.setAttribute("normal", flat.attributes.normal as BufferAttribute);
  geo.setAttribute("layer", new InstancedBufferAttribute(Float32Array.from({ length: layers }, (_, i) => i / (layers - 1)), 1));
  geo.instanceCount = layers;

  const sitter = { value: new Vector3(0, -9, 0) };
  const mat = new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      ...glow.world,
      uShade: { value: shade },
      uArea: { value: new Vector3(area.x, area.z0, area.z1) },
      uSitter: sitter,
      uRoot: { value: new Color("#4a160a") },
      uYarn: { value: new Color("#c9501f") },
      uTip: { value: new Color("#f0924a") },
      uAmb: { value: new Color("#3d1a0c") },
    },
    vertexShader: /* glsl */ `
      attribute float layer;
      uniform vec3 uLp[${SLOTS}]; uniform vec3 uLn[${SLOTS}]; uniform vec2 uLs[${SLOTS}]; uniform vec3 uLc[${SLOTS}];
      uniform vec3 uSitter; uniform vec3 uWinC;
      varying vec3 vE; varying float vH; varying vec2 vXZ;
      float blocked(vec3 p, vec3 l, vec3 c, float r) {
        vec3 d = l - p; float len = length(d); d /= len;
        float t = clamp(dot(c - p, d), 0., len);
        float m = length(p + d * t - c);
        return smoothstep(r * .55, r * 1.5 + t * .12, m);
      }
      void main() {
        vH = layer;
        vec3 p = position;
        // yarn leans, in patches, where people have walked
        vec2 lean = vec2(sin(p.x * 2.3 + p.z * 1.1) + sin(p.z * 3.7), cos(p.z * 2.1 - p.x * 1.7)) * .008;
        p.xz += lean * layer * layer;
        p.y += layer * .05 * (.85 + .15 * sin(p.x * 4.1) * cos(p.z * 3.3));
        vXZ = position.xz;
        vec3 E = vec3(0.);
        for (int i = 0; i < ${SLOTS}; i++) {
          vec3 d = uLp[i] - p; float r2 = dot(d, d); vec3 l = d / sqrt(r2);
          float area = 4. * uLs[i].x * uLs[i].y;
          float ce = max(0., -dot(l, uLn[i])) * .86 + .14;
          float cs = max(0., l.y * .7 + .3);
          float s = blocked(p, uLp[i], uSitter + vec3(0., .3, 0.), .42) * blocked(p, uLp[i], uSitter + vec3(0., .86, -.03), .17);
          E += uLc[i] * ce * cs * s * area / (3.1416 * r2 + area);
        }
        E += uWinC * .05 * smoothstep(1.6, .2, length(p.xz - vec2(1.3, 2.6)));
        vE = E;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uShade; uniform vec3 uArea; uniform vec3 uRoot, uYarn, uTip, uAmb;
      varying vec3 vE; varying float vH; varying vec2 vXZ;
      vec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      void main() {
        vec2 g = vXZ * vec2(62., 54.) + sin(vXZ.yx * 9.) * .7;
        vec2 cell = floor(g);
        vec3 r = h3(cell);
        vec2 c = fract(g) - .5 - (r.xy - .5) * .5 - (r.yz - .5) * vH * .7;
        float tall = .5 + .5 * r.z;
        float rad = .52 * (1. - .75 * pow(vH / tall, 2.));
        float d = length(c);
        float fw = fwidth(g.x);
        if (vH > .01 && (vH > tall || d > rad)) discard;
        float k = vH * vH * .75 + vH * .25;
        vec3 col = mix(uRoot, mix(uYarn, uTip, k * (.35 + .65 * r.x)), smoothstep(0., .75, vH));
        col *= .72 + .5 * r.y;
        // twist of the yarn
        col *= .86 + .22 * sin((c.x + c.y) * 26. + vH * 20.) * (1. - smoothstep(.1, .3, fw));
        float shade = texture2D(uShade, vec2(vXZ.x / uArea.x * .5 + .5, (vXZ.y - uArea.y) / (uArea.z - uArea.y))).r;
        vec3 lit = (vE * 7.5 + uAmb * 1.6) * mix(shade, 1., .06);
        gl_FragColor = vec4(col * lit, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  flat.dispose();
  return { mesh, sitter: sitter.value };
}
