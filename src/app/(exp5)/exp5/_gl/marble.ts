import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import type { Tier } from "../../../_worlds/kit/useWorld";

/* Glass marbles. Nothing is really refracted: the shader bends the eye's ray
 * into the ball, walks along it through three twisted ribbons, and works out
 * what the ray would meet on the way out (floor or window), which is upside
 * down as it is in a real one. Marble 0 is the one that runs. */

export const R = 0.46;
export const MARBLES = 25;

export function makeMarbles(tier: Tier, sun: Vector3) {
  const geo = new SphereGeometry(R, tier === "low" ? 24 : 36, tier === "low" ? 16 : 24);
  const swirlA = new Float32Array(MARBLES * 3);
  const swirlB = new Float32Array(MARBLES * 3);
  const sets: [string, string][] = [
    ["#F03A22", "#FFF2DC"],
    ["#FFC21F", "#1C46E8"],
    ["#12A877", "#FFF2DC"],
    ["#FF7FA6", "#D81F3F"],
    ["#1C46E8", "#9BD8FF"],
  ];
  const c = new Color();
  for (let i = 0; i < MARBLES; i++) {
    const s = sets[i % sets.length];
    c.set(s[0]).toArray(swirlA, i * 3);
    c.set(s[1]).toArray(swirlB, i * 3);
  }
  geo.setAttribute("swirlA", new InstancedBufferAttribute(swirlA, 3));
  geo.setAttribute("swirlB", new InstancedBufferAttribute(swirlB, 3));
  const mat = new ShaderMaterial({
    uniforms: { floorColor: { value: new Color() }, sun: { value: sun.clone().normalize() } },
    vertexShader: /* glsl */ `
      attribute vec3 swirlA, swirlB;
      varying vec3 vP, vE, vA, vB, vW; varying mat3 vM;
      void main(){
        mat4 m = modelMatrix * instanceMatrix;
        vec4 w = m * vec4(position, 1.);
        vW = w.xyz; vP = position / ${R.toFixed(3)};
        mat3 r = mat3(normalize(m[0].xyz), normalize(m[1].xyz), normalize(m[2].xyz));
        vM = r;
        vE = transpose(r) * normalize(w.xyz - cameraPosition);
        vA = swirlA; vB = swirlB;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 sun;
      varying vec3 vP, vE, vA, vB, vW; varying mat3 vM;
      uniform vec3 floorColor;
      vec3 room(vec3 d){
        vec3 sky = mix(vec3(.80,.80,.80), vec3(1.05,1.03,.98), smoothstep(0.,.8,d.y));
        vec3 c = mix(floorColor*.92, sky, smoothstep(-.06,.05,d.y));
        // the window
        vec3 a = normalize(vec3(-.60,.68,.36));
        vec3 s = normalize(cross(vec3(0,1,0),a)), u = cross(a,s);
        vec2 q = vec2(dot(d,s),dot(d,u))/max(dot(d,a),.001);
        float in_ = step(0.,dot(d,a))*smoothstep(.36,.30,abs(q.x))*smoothstep(.50,.42,abs(q.y));
        in_ *= smoothstep(.02,.06,abs(q.x));
        return c + in_*vec3(2.0,1.95,1.8);
      }
      void main(){
        vec3 n = normalize(vP), e = normalize(vE);
        vec3 nw = vM*n, ew = vM*e;
        vec3 rd = refract(e, n, 1./1.5);
        float len = -2.*dot(n, rd);
        vec3 acc = vec3(0.); float a = 0.;
        const int N = ${tier === "low" ? 14 : 26};
        float dt = len/float(N);
        for (int i=0;i<N;i++){
          vec3 q = n + rd*(float(i)+.5)*dt;
          float r = length(q.xz);
          float tw = atan(q.z,q.x) + q.y*2.5;
          float v = sin(1.5*tw);
          float vane = abs(v)*r*.66;
          float th = .15*(1.-smoothstep(.55,.84,length(q)));
          float d = smoothstep(th, th*.35, vane) * step(.001, th);
          float k = floor(mod((tw+3.14159)/2.0944, 3.));
          vec3 col = k<.5 ? vA : (k<1.5 ? vB : mix(vA, vec3(1.), .12));
          float lit = .72 + .4*clamp(q.y*.5+.5,0.,1.);
          float al = d*.8;
          acc += (1.-a)*al*col*lit; a += (1.-a)*al;
        }
        vec3 ex = normalize(n + rd*len);
        vec3 outd = refract(rd, -ex, 1.5);
        if (dot(outd,outd) < .01) outd = reflect(rd, -ex);
        vec3 through = room(vM*outd) * vec3(.90,.98,.99);
        through = min(through, vec3(1.25));
        // glass is darker toward its rim, where the way through is long and bent
        float f = 1. + dot(n, e);
        through *= mix(vec3(1.), vec3(.30,.40,.46), smoothstep(.5,.93,f));
        vec3 c = acc + (1.-a)*through;
        float fr = .04 + .96*pow(clamp(f,0.,1.), 5.);
        vec3 rf = reflect(ew, nw);
        c = mix(c, room(rf), clamp(fr*.8,0.,1.));
        c += max(room(rf)-1.2, 0.)*.35;
        c += pow(max(dot(rf, sun),0.), 900.)*vec3(9.,8.6,8.);
        // sunlight gathered at the far side
        c += pow(max(dot(normalize(vM*ex), -sun),0.), 7.)*vec3(.55,.5,.4)*(1.-a*.5);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(geo, mat, MARBLES);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 1;
  const m = new Matrix4();
  const one = new Vector3(1, 1, 1);
  const s = new Vector3();
  return {
    mesh,
    floor: mat.uniforms.floorColor.value as Color,
    set(i: number, p: Vector3, q: Quaternion, scale = 1) {
      mesh.setMatrixAt(i, m.compose(p, q, scale === 1 ? one : s.setScalar(Math.max(scale, 1e-4))));
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
