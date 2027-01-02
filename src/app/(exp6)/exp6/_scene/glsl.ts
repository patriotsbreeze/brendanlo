import { DS, MID, N } from "./frames";
import { WALL } from "./shapes";

/* What every shader here shares: how to find a point on the ribbon, how the
 * light falls, and the shadow. All colours are worked out in linear light and
 * written out as they are, with no tone mapping, so a dye on the page and in
 * the scene is the same dye. */

const f = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`);

/** Vertex shaders: the path, and what moves the cloth off it. */
export const PATH = /* glsl */ `
uniform highp sampler2D uFrames;
uniform float uWidth, uTime, uFlutter, uTravel;
uniform vec4 uDents[4];  // s, v, depth, reach
uniform vec4 uPulses[6]; // s, height, reach, 0

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }

void frameAt(float s, out vec3 p, out vec4 q) {
  float i = clamp(s / ${f(DS)} + ${f(MID)}, 0.0, ${f(N - 1.01)});
  int k = int(i);
  float m = i - float(k);
  p = mix(texelFetch(uFrames, ivec2(k, 0), 0).xyz, texelFetch(uFrames, ivec2(k + 1, 0), 0).xyz, m);
  q = normalize(mix(texelFetch(uFrames, ivec2(k, 1), 0), texelFetch(uFrames, ivec2(k + 1, 1), 0), m));
}

// how far the cloth stands off its path, along its own normal
float lift(float s, float v) {
  float u = s + uTravel;
  float h = 0.028 * sin(u * 0.83 + v * 1.7) + 0.018 * sin(u * 2.1 - v * 2.3);
  h -= 0.07 * v * v; // a little hollow: it never lies dead flat
  h += uFlutter * (0.55 + 0.45 * v * v) * (sin(s * 1.25 - uTime * 11.0 + v * 0.5) + 0.45 * sin(s * 2.7 - uTime * 17.0 - v * 1.6));
  for (int i = 0; i < 4; i++) {
    vec4 d = uDents[i];
    float r = length(vec2(s - d.x, (v - d.y) * uWidth * 0.5)) / d.w;
    h -= d.z * exp(-r * r) ;
    h += d.z * 0.32 * exp(-(r - 1.75) * (r - 1.75) * 2.2);
  }
  for (int i = 0; i < 6; i++) {
    float r = (s - uPulses[i].x) / uPulses[i].z;
    h += uPulses[i].y * exp(-r * r) * (1.0 - 0.25 * v * v);
  }
  return h;
}

vec3 onRibbon(float s, float v, float off) {
  vec3 p; vec4 q;
  frameAt(s, p, q);
  return p + qrot(q, vec3(0.0, v * uWidth * 0.5, lift(s, v) + off));
}
`;

/** Fragment shaders: the light and the shadow. */
export const LIGHT = /* glsl */ `
uniform vec3 uSun;          // toward the light
uniform mat4 uSunView;      // world to the shadow map
uniform sampler2D uSunMap;  // r: how far off the backdrop, g: is anything there
uniform vec3 uField;        // the backdrop's colour, for its bounce

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

// a dye in the shade: darker and more itself, never grey
vec3 deep(vec3 c) {
  float l = max(luma(c), 0.02);
  vec3 d = l * pow(c / l, vec3(1.35));
  return d * mix(0.16, 0.34, smoothstep(0.0, 0.5, l));
}

float hashed(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

// how much of the light reaches a point of the ribbon past the rest of it
float lit(vec3 p, vec3 n, float turn) {
#ifdef NO_SHADOW
  return 1.0;
#else
  vec4 c = uSunView * vec4(p + n * 0.12, 1.0);
  vec2 uv = c.xy * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 1.0;
  float h = dot(p - vec3(0.0, 0.0, ${f(WALL)}), uSun);
  float s = 0.0;
  float a0 = hashed(gl_FragCoord.xy) * 6.283;
  for (int i = 0; i < 9; i++) {
    float r = sqrt((float(i) + 0.5) / 9.0) * 0.018;
    float a = a0 + float(i) * 2.399963;
    float d = textureLod(uSunMap, uv + r * vec2(cos(a), sin(a)), 0.0).r - h;
    s += smoothstep(0.28, 0.75, d);
  }
  return 1.0 - s / 9.0;
#endif
}

/* Satin. n faces the viewer; t runs along the ribbon. Facing the camera a dye
 * comes out as itself, which is what keeps the pictures true. */
vec3 satin(vec3 dye, vec3 n, vec3 t, vec3 v, float shade, float sheen) {
  float nl = dot(n, uSun);
  float k = clamp((nl + 0.30) / 1.02, 0.0, 1.0);
  k *= mix(0.34, 1.0, shade);
  k = k * k * (3.0 - 2.0 * k);
  vec3 c = mix(deep(dye), dye, k);
  // past facing it: a breath brighter
  c += (dye * 0.35 + 0.05) * smoothstep(0.74, 1.0, nl) * shade * sheen;
  // threads run along the ribbon, so the glint is a band across it
  vec3 h = normalize(uSun + v);
  float th = dot(t, h);
  float g = pow(max(0.0, 1.0 - th * th), 26.0) * smoothstep(-0.05, 0.5, nl) * shade;
  float graze = 1.0 - abs(dot(n, v));
  c += (dye * 0.55 + 0.12) * g * sheen * (0.12 + 1.1 * graze);
  // the backdrop's colour comes back into the shade side
  c += uField * dye * (1.0 - k) * 0.55 * (0.4 + 0.6 * clamp(-n.z * 0.5 + 0.5 - n.y * 0.4, 0.0, 1.0));
  return c;
}
`;

/** The last lines of every fragment shader. */
export const OUT = /* glsl */ `
vec3 toScreen(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
`;
