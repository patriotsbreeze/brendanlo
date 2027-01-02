import {
  BackSide,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type WebGLRenderer,
} from "three";
import type { Tier } from "../../../_worlds/kit/useWorld";

/* Lacquer over beech, and brass. One material covers wood, paint and felt, so
 * a part that has all three is one draw call: the grain attribute (shapes.ts)
 * says which. The wood is solid: its rings are worked out from where a point
 * sat in the plank, so a sawn end shows rings and a side shows long grain
 * without a texture. */

const NOISE = /* glsl */ `
float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);
}`;

// At a round edge the blended normal can point away from the eye, and that
// pixel would be lit as black: turn it just back into view.
const FACING = /* glsl */ `{
  vec3 vd = normalize(vViewPosition);
  float nd = dot(normal, vd);
  if (nd < .04) normal = normalize(normal + vd*(.04-nd));
  nonPerturbedNormal = normal;
}`;

export function toyMaterial(tier: Tier) {
  const m =
    tier === "low"
      ? new MeshStandardMaterial({ vertexColors: true, roughness: 0.38 })
      : new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08 });
  m.envMapIntensity = 0.8;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 grain;\nvarying vec4 vGrain;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGrain = grain;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec4 vGrain;\nfloat bareW;\nfloat feltW;\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        bareW = vGrain.w > .5 && vGrain.w < 1.5 ? 1. : 0.;
        feltW = vGrain.w > 1.5 ? 1. : 0.;
        {
          vec3 q = vGrain.xyz;
          if (bareW > .5) {
            float px = max(length(fwidth(q)), 1e-4);
            float keep = clamp(.09/px - .3, 0., 1.); // rings fade out before they can shimmer
            float wob = n3(vec3(q.x*.35, q.yz*.9))*1.5 + n3(vec3(q.x*.9, q.yz*3.))*.22;
            float r = length(q.yz)*5.2 + wob*1.6;
            float ring = fract(r);
            ring = smoothstep(0.,.72,ring)*(1.-smoothstep(.82,1.,ring));
            float fine = n3(vec3(q.x*1.6, q.yz*26.));
            float fleck = smoothstep(.7,.86,n3(vec3(q.x*5.5, q.y*34., q.z*34.)));
            vec3 pale = vec3(.86,.60,.345), deep = vec3(.66,.375,.165);
            vec3 w = mix(pale, deep, ring*.5*mix(.35,1.,keep));
            w *= .93 + .13*fine*keep;
            w = mix(w, vec3(.42,.21,.09), fleck*.3*keep);
            w *= .94 + .12*n3(q*.7);
            diffuseColor.rgb = w;
          } else if (feltW > .5) {
            diffuseColor.rgb *= .86 + .28*n3(q*38.)*step(length(fwidth(q)),.05);
          } else {
            // a brush leaves a little more here and a little less there
            diffuseColor.rgb *= .965 + .07*n3(vec3(q.x*.8, q.yz*2.2));
          }
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .72, bareW); roughnessFactor = mix(roughnessFactor, 1., feltW);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${FACING}`)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>\n${tier === "low" ? "" : "material.clearcoat *= (1.-feltW)*(1.-.8*bareW);"}`);
  };
  return m;
}

export function brassMaterial() {
  const m = new MeshStandardMaterial({ color: new Color("#F2B64A"), metalness: 0.78, roughness: 0.3, envMapIntensity: 2.6 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${FACING}`);
  };
  return m;
}

/** What the lacquer sees: a bright room with one tall window at the left. */
export function studio(renderer: WebGLRenderer) {
  const s = new Scene();
  const dome = new Mesh(
    new SphereGeometry(30, 32, 20),
    new ShaderMaterial({
      side: BackSide,
      vertexShader: "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec3 p; void main(){
        float y=normalize(p).y;
        vec3 c=mix(vec3(.30,.285,.265),vec3(.34,.36,.40),smoothstep(-.1,.9,y));
        c=mix(c,vec3(.30,.25,.21),smoothstep(0.02,-.25,y));
        gl_FragColor=vec4(c,1.); }`,
    }),
  );
  s.add(dome);
  const pane = new MeshBasicMaterial({ color: new Color(16, 15, 13.6) });
  const soft = new MeshBasicMaterial({ color: new Color(3.4, 3.5, 3.7) });
  const g = new PlaneGeometry(1, 1);
  // two by three panes, with the bars between them left dark
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < 3; k++) {
      const p = new Mesh(g, pane);
      p.scale.set(4.4, 3.3, 1);
      p.position.set(-15 + i * 4.1, 5 + k * 3.7, 11 + i * 2.6);
      p.lookAt(0, 2, 0);
      s.add(p);
    }
  const back = new Mesh(g, soft);
  back.scale.set(14, 3, 1);
  back.position.set(9, 10, -14);
  back.lookAt(0, 0, 0);
  s.add(back);
  const pm = new PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.012);
  pm.dispose();
  [dome.geometry, dome.material as ShaderMaterial, pane, soft, g].forEach((x) => x.dispose());
  return rt.texture;
}
