import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from "three";
import { LIGHT, OUT } from "./glsl";
import type { Light, Shared } from "./light";
import { WALL } from "./shapes";

/* The backdrop: one solid field of colour that takes the ribbon's shadow. A
 * new field is pulled across behind the ribbon with a hard slanted edge. Two
 * colours never mix, so none of the colours between them is ever seen. */

export function makeWall(shared: Shared, light: Light) {
  const mat = new ShaderMaterial({
    defines: light.target ? {} : { NO_SHADOW: "" },
    uniforms: {
      ...shared,
      uA: { value: new Color() },
      uB: { value: new Color() },
      uShadeA: { value: new Color() },
      uShadeB: { value: new Color() },
      uEdge: { value: 99 },
      uCalm: { value: 0 },
      uTexel: { value: new Vector2(light.target?.width ?? 1, light.target?.height ?? 1) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vAt;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${LIGHT}
      ${OUT}
      uniform vec3 uA, uB, uShadeA, uShadeB;
      uniform float uEdge;
      uniform float uCalm; // 1 while there are words to read on it
      uniform vec2 uTexel;
      varying vec3 vAt;
      void main() {
        float d = vAt.x + vAt.y * 0.36 - uEdge;
        float m = clamp(d / max(fwidth(d), 1e-4) + 0.5, 0.0, 1.0);
        vec3 field = mix(uA, uB, m);
        vec3 shade = mix(uShadeA, uShadeB, m);
        float s = 0.0;
        #ifndef NO_SHADOW
          vec2 uv = (uSunView * vec4(vAt, 1.0)).xy * 0.5 + 0.5;
          // how far off are the things shading round here: that sets the blur
          vec2 far = textureLod(uSunMap, uv, 5.0).rg;
          vec2 near = textureLod(uSunMap, uv, 3.0).rg;
          float h = (far.x + near.x + 1.6) / (far.y + near.y + 0.14);
          float r = mix(clamp(h * 0.0052, 0.006, 0.075), 0.085, uCalm);
          float lod = log2(r * uTexel.x * 0.42);
          float a0 = hashed(gl_FragCoord.xy) * 6.283;
          for (int i = 0; i < 12; i++) {
            float q = sqrt((float(i) + 0.5) / 12.0) * r;
            float a = a0 + float(i) * 2.399963;
            s += textureLod(uSunMap, uv + q * vec2(cos(a), sin(a)) * vec2(1.0, uTexel.x / uTexel.y), lod).g;
          }
          s /= 12.0;
        #endif
        // the light is up and to the left, and falls off a little
        float fall = smoothstep(-1.0, 1.0, dot(vAt.xy, vec2(-0.03, 0.05)));
        vec3 c = mix(field * mix(vec3(0.86), vec3(1.0), fall), field, 0.35);
        c = mix(c, shade, s * mix(0.94, 0.5, uCalm));
        gl_FragColor = vec4(toScreen(c), 1.0);
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(160, 120), mat);
  mesh.position.z = WALL;
  mesh.frustumCulled = false;
  return { mesh, u: mat.uniforms };
}
