import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from "three";
import { DUSK, shared } from "./paint";
import { glsl } from "./palette";

/** The sky: dusk(), painted clouds lit from below, a few first stars, the sun. */
export function sky() {
  const m = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uBrush;
      varying vec3 vDir;
      ${DUSK}
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = dusk(d);
        // clouds on a flat ceiling far up, stretched along the street
        float y = max(d.y, 0.0);
        vec2 p = vec2(d.x, d.z) / (y + 0.14);
        vec2 q = p * vec2(0.085, 0.034);
        float n = texture2D(uBrush, q + 0.21).r * 0.6 + texture2D(uBrush, q * 2.3 + 0.4).r * 0.26 + texture2D(uBrush, q * vec2(4.0, 7.0)).g * 0.14;
        float cover = smoothstep(0.58, 0.78, n) * smoothstep(0.02, 0.14, y);
        float edge = smoothstep(0.58, 0.65, n) - smoothstep(0.65, 0.8, n);
        float toward = 0.5 - 0.5 * d.z / max(1e-4, length(d.xz));
        float low = exp(-y * 5.2);
        vec3 lit = mix(${glsl("#b07a92")}, ${glsl("#ffa069", 1.25)}, clamp(low * (0.3 + toward), 0.0, 1.0));
        vec3 dark = mix(${glsl("#1f5166")}, ${glsl("#a5627a")}, low * toward);
        c = mix(c, mix(dark, lit, 0.35 + edge * 0.75), cover * 0.74);
        // broad strokes, so it is paint and not a gradient
        c *= 1.0 + (texture2D(uBrush, p * vec2(0.3, 0.12)).g - 0.5) * 0.09;
        // stars where it is dark enough
        vec2 s = floor(d.xz / (y + 0.4) * 90.0);
        float r = fract(sin(dot(s, vec2(12.98, 78.23))) * 43758.5);
        c += step(0.9965, r) * smoothstep(0.45, 0.8, y) * (1.0 - cover) * 0.5;
        // half the sun, on the horizon
        float sun = smoothstep(0.99935, 0.99942, dot(d, DISC));
        c = mix(c, mix(vec3(1.5, 0.62, 0.2), vec3(2.2, 1.65, 0.85), smoothstep(-0.012, 0.05, d.y)), sun);
        gl_FragColor = vec4(soft(c), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const s = new Mesh(new SphereGeometry(1, 32, 24), m);
  s.frustumCulled = false;
  s.renderOrder = -1;
  return s;
}
