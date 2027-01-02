import { Color, Mesh, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils, Vector2, Vector3 } from "three";
import { LOOKS, STOPS, type StopId } from "../_lib/look";

/* The floor: one flat color to the edge of the frame, equal to the page's own
 * CSS color, with shadows in its own darker hue. When a marble hits a drum
 * the next color runs out from that spot in a circle. */

/** next: how far apart the machines stand. sun: toward it, at each stop. */
export function makeGround(next: number, sun: (id: StopId) => Vector3) {
  const mat = new ShaderMaterial({
    lights: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.lights,
      {
        a: { value: new Color() },
        aShade: { value: new Color() },
        b: { value: new Color() },
        bShade: { value: new Color() },
        band: { value: new Color() },
        from: { value: new Vector2() },
        radius: { value: 0 },
        beat: { value: new Vector3(0, 0, 0) },
        beatR: { value: -1 },
        winA: { value: new Vector2() },
        winB: { value: new Vector2() },
        sunA: { value: new Vector2(1, 0) },
        sunB: { value: new Vector2(1, 0) },
        sway: { value: 0 },
        glint: { value: new Vector3(0, 0, 0) },
        glintR: { value: 0 },
        glintColor: { value: new Color("#FFF6E0") },
      },
    ]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 vW;
      void main(){
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <project_vertex>
        #include <worldpos_vertex>
        #include <shadowmap_vertex>
        // three only makes worldPosition when shadows are on
        vW = (modelMatrix * vec4(transformed, 1.)).xyz;
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform vec3 a, aShade, b, bShade, band, glintColor, beat, glint;
      uniform vec2 from, winA, winB, sunA, sunB; uniform float sway; uniform float radius, beatR, glintR;
      varying vec3 vW;
      // a tall window's light lying on the floor: two panes by three, softer
      // the further it has come, with a few leaves in one corner
      float window(vec2 p, vec2 sunAt){
        vec2 q = vec2(dot(p, sunAt), dot(p, vec2(-sunAt.y, sunAt.x)));
        float soft = .16 + .035*(q.x+10.);
        vec2 half_ = vec2(10., 6.6);
        if (abs(q.x) > half_.x+2. || abs(q.y) > half_.y+2.) return 0.;
        float m = smoothstep(half_.x+soft, half_.x-soft, abs(q.x)) * smoothstep(half_.y+soft, half_.y-soft, abs(q.y));
        m *= smoothstep(.3-soft, .3+soft, abs(q.y));
        m *= smoothstep(.3-soft, .3+soft, abs(abs(q.x)-3.35));
        for (int i=0;i<8;i++){
          float k = float(i);
          vec2 c = vec2(8.6 - k*1.05, -5.9 + 1.5*sin(k*1.9) + .2*k) + .16*vec2(sin(sway*.9+k), cos(sway*.7+k*1.7));
          float a = .5 + 1.1*sin(k*2.3) + .07*sin(sway+k);
          vec2 e = mat2(cos(a),-sin(a),sin(a),cos(a)) * (q-c);
          m *= smoothstep(1.-.32, 1.+.32, length(e/vec2(1.05, .42*max(.2, 1.-e.x*e.x*.35))));
        }
        return m;
      }
      void main(){
        float lit = getShadowMask();
        float d = distance(vW.xz, from);
        float px = fwidth(d);
        float inB = 1. - smoothstep(radius-px, radius+px, d);
        vec3 col = mix(mix(a, vec3(1.,.94,.78), .09*window(vW.xz-winA, sunA)), mix(b, vec3(1.,.94,.78), .09*window(vW.xz-winB, sunB)), inB), shade = mix(aShade, bShade, inB);
        // a second ring runs just ahead of the color
        float w = min(1.6, radius*.16);
        float ring = smoothstep(radius+w*.55-px, radius+w*.55+px, d) * (1.-smoothstep(radius+w-px, radius+w+px, d)) * step(.01, radius);
        col = mix(col, band, ring);
        // rings the chest sends out, one a beat
        if (beatR > 0.) {
          float e = distance(vW.xz, beat.xy);
          float q = fwidth(e);
          float t = .34*(1.-beat.z)+.02;
          float r2 = (1.-smoothstep(t-q, t+q, abs(e-beatR))) * (1.-beat.z);
          col = mix(col, mix(col, vec3(1.), .55), r2);
        }
        vec3 outc = mix(shade, col, lit);
        // the sun through the marble: a bright spot inside its own shadow
        if (glintR > 0.) {
          float e = distance(vW.xz, glint.xy) / glintR;
          outc = mix(outc, mix(col, glintColor, .55), .8 * smoothstep(1., .2, e) * glint.z * (1.-lit));
        }
        gl_FragColor = vec4(outc, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(700, 700, 1);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const u = mat.uniforms;
  const bg = new Color();
  return {
    mesh,
    uniforms: u,
    /** a is the color under everything; b floods it from a spot, radius r. */
    paint(a: StopId, b: StopId, x: number, z: number, r: number) {
      (u.a.value as Color).set(LOOKS[a].ground);
      (u.aShade.value as Color).set(LOOKS[a].shade);
      (u.b.value as Color).set(LOOKS[b].ground);
      (u.bShade.value as Color).set(LOOKS[b].shade);
      (u.band.value as Color).set("#FFF3DC");
      (u.from.value as Vector2).set(x, z);
      u.radius.value = r;
      for (const [id, win, way] of [[a, u.winA, u.sunA], [b, u.winB, u.sunB]] as const) {
        // on the machine's side, and away from the words
        const s = sun(id);
        (win.value as Vector2).set(id === "top" ? 8.4 : s.x < 0 ? 4.6 : -3.4, STOPS.indexOf(id) * next - 2.2);
        (way.value as Vector2).set(-s.x, -s.z).normalize();
      }
    },
    /** The ground's color near the middle of things, for light bouncing up. */
    bounce(out: Color, a: StopId, b: StopId, mix: number) {
      return out.set(LOOKS[a].ground).lerp(bg.set(LOOKS[b].ground), mix);
    },
  };
}
