import {
  BoxGeometry,
  CanvasTexture,
  Color,
  Group,
  InstancedMesh,
  LinearFilter,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from "three";
import { HEALTHAR } from "../../exp/_data/facts";
import { makeCity } from "../../_world/city";
import { APP_LAYER, bin, lit, makeBody, makeCourt, makePlate, makeScrap, shadows, span, type Prop } from "../../_world/props";
import { daylight, makePhone, makeRenderer, screens, type StageOpts } from "../../_world/stage";

/* /exp2: a board with the things his apps look at, and a phone you point at
 * them. The board is what anyone would see. What an app adds (depth dots,
 * pose joints, the chest ring, the red walls) is on its own layer, and only
 * the phone's screen draws that layer: the scene is drawn a second time
 * with it on, clipped to the phone, and the screen shows that picture where
 * it stands. So the phone is a window, and it lines up at any angle.
 *
 * Opening a project moves the camera in and docks the phone beside it with
 * the app's own captures. Two apps have none that fit a phone (sidewalk and
 * resource are websites); there the phone stays a window you can move. */

export type Id = "vizweight" | "pickle-ai" | "sidewalk" | "healthar" | "resource" | "small";
export type Info = { id: Id; name: string; label: string; f: string; i: string; screens: string[] };

// where on its slab the phone rests: the food, the near player, the chest
const LOOK: Record<Id, [number, number, number?]> = {
  vizweight: [0.4, 0],
  "pickle-ai": [-1.1, 0.2],
  sidewalk: [-0.3, -0.2],
  healthar: [-0.75, 0],
  resource: [0, -0.3, 1.1],
  small: [0, 0.2],
};

type Tile = { id: Id; x: number; z: number; w: number; d: number; open: { at: [number, number, number]; d: number; yaw: number; pitch: number } };

// Area is emphasis: vizweight has the most board, the small things the least.
const WIDE: Tile[] = [
  { id: "vizweight", x: -4.75, z: -2.6, w: 6.9, d: 6.3, open: { at: [0, 0.4, -0.1], d: 15.5, yaw: 4, pitch: 48 } },
  { id: "sidewalk", x: 1.2, z: -2.6, w: 4.8, d: 6.3, open: { at: [0, 0, 0], d: 14.5, yaw: 14, pitch: 48 } },
  { id: "healthar", x: 5.95, z: -2.6, w: 4.5, d: 6.3, open: { at: [0, 0.2, 0], d: 12.5, yaw: 0, pitch: 58 } },
  { id: "pickle-ai", x: -3.6, z: 3.15, w: 9.2, d: 5.1, open: { at: [-0.5, 0.4, 0], d: 14, yaw: -12, pitch: 34 } },
  { id: "resource", x: 2.85, z: 3.15, w: 3.5, d: 5.1, open: { at: [0, 0.7, 0], d: 13, yaw: -12, pitch: 38 } },
  { id: "small", x: 6.5, z: 3.15, w: 3.4, d: 5.1, open: { at: [0, 0, 0], d: 10, yaw: 0, pitch: 50 } },
];
const TALL: Tile[] = [
  { id: "vizweight", x: 0, z: -5.9, w: 9.2, d: 5.4, open: { ...WIDE[0].open, d: 23 } },
  { id: "pickle-ai", x: 0, z: -0.95, w: 9.2, d: 4.3, open: { ...WIDE[3].open, d: 21 } },
  { id: "sidewalk", x: -2.2, z: 4.05, w: 4.8, d: 5.5, open: { ...WIDE[1].open, d: 21 } },
  { id: "healthar", x: 2.45, z: 4.05, w: 4.3, d: 5.5, open: { ...WIDE[2].open, at: [-0.45, 0.2, 0], d: 22 } },
  { id: "resource", x: -1.65, z: 9, w: 5.9, d: 4.2, open: { ...WIDE[4].open, d: 17 } },
  { id: "small", x: 3.0, z: 9, w: 3.2, d: 4.2, open: { ...WIDE[5].open, d: 14 } },
];

export type Board = {
  /** The phone's middle, client px; null: the page's own choice (go) */
  point(x: number, y: number): void;
  /** Move the phone over a project. */
  go(id: Id): void;
  open(id: Id | null, step?: number): void;
  press(down: boolean): void;
  onChest(x: number, y: number): boolean;
  statuses(s: string[]): void;
  /** The project under a client point. */
  under(x: number, y: number): Id;
  dispose(): void;
};

const D = Math.PI / 180;
const FOV = 26;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createBoard(
  canvas: HTMLCanvasElement,
  o: StageOpts & {
    info: Info[];
    /** the display face, as the page resolved it */
    face: string;
    figs: string[];
    card: string;
    /** the page's head, which the board leaves room for */
    head: HTMLElement;
    onOver(id: Id): void;
    /** The phone's place on the canvas, px. */
    onPhone(r: { x: number; y: number; w: number; h: number }): void;
    onReady(): void;
  },
): Board {
  const { renderer, env, pace, dispose: drop } = makeRenderer(canvas, o);
  renderer.localClippingEnabled = true;
  const { own, dispose } = bin();
  const paper = new Color("#ffffff");
  const scene = new Scene();
  scene.background = paper;
  const camera = new PerspectiveCamera(FOV, 1, 1, 120);
  const { sun } = daylight(scene, 13, o.tier === "high" ? 4096 : 2048);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  const info = new Map(o.info.map((i) => [i.id, i]));
  let tiles = WIDE;
  const tileOf = (id: Id) => tiles.find((t) => t.id === id)!;

  const floor = new Mesh(own(new PlaneGeometry(200, 200)), own(new ShadowMaterial({ opacity: 0.16 })));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.36;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---- the slabs, each with its name painted on
  const cube = own(new BoxGeometry(1, 1, 1));
  cube.translate(0, -0.5, 0);
  const slabs = new Map<Id, { g: Group; slab: Mesh; name: Mesh; tex: CanvasTexture; ratio: number }>();
  for (const t of WIDE) {
    const i = info.get(t.id)!;
    const g = new Group();
    const slab = new Mesh(cube, own(lit(i.f)));
    slab.castShadow = slab.receiveShadow = true;
    const c = document.createElement("canvas");
    const g2 = c.getContext("2d")!;
    const font = `800 150px ${o.face}`;
    const set = () => {
      g2.font = font;
      g2.fontStretch = "expanded";
      g2.letterSpacing = "-5px";
    };
    set();
    c.width = Math.ceil(g2.measureText(i.name).width) + 16;
    c.height = 200;
    set();
    g2.fillStyle = i.i;
    g2.fillText(i.name, 4, 146);
    const tex = own(new CanvasTexture(c));
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 8;
    const name = new Mesh(own(new PlaneGeometry(1, 1)), own(new MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false })));
    name.rotation.x = -Math.PI / 2;
    name.receiveShadow = true;
    name.renderOrder = 1;
    g.add(slab, name);
    scene.add(g);
    slabs.set(t.id, { g, slab, name, tex, ratio: c.width / c.height });
  }

  // ---- the things
  const props = new Map<Id, Prop>();
  const put = (id: Id, p: Prop, s: number, x = 0, z = 0, y = 0, turn = 0) => {
    props.set(id, p);
    const g = slabs.get(id)!.g;
    for (const part of [p.group, p.app]) {
      part.scale.setScalar(s);
      part.position.set(x, y, z);
      part.rotation.y = turn;
      g.add(part);
    }
  };
  const plate = makePlate(env);
  put("vizweight", plate, 16.6, 0.3, -0.45);
  const court = makeCourt();
  put("pickle-ai", court, 0.47, 0, -0.5);
  const body = makeBody();
  put("healthar", body, 2.2, -0.02, -0.5);
  const scrap = makeScrap();
  put("resource", scrap, 1.62, 0, -0.45, 0, -0.2);

  // the city, cut to its slab. The board shows the streets; only the phone
  // shows their hours.
  const planes = [new Plane(new Vector3(1, 0, 0)), new Plane(new Vector3(-1, 0, 0)), new Plane(new Vector3(0, 0, 1)), new Plane(new Vector3(0, 0, -1))];
  const KM = 1 / 2450;
  const town = makeCity({ at: new Vector3(), clip: planes, thick: 110 });
  const plain = makeCity({ at: new Vector3(), clip: planes });
  const cityG = new Group();
  cityG.scale.setScalar(KM);
  cityG.position.set(-0.45, 0.05, -1.35);
  town.group.remove(town.mesh);
  cityG.add(town.group, plain.mesh);
  const wallsG = new Group();
  wallsG.scale.copy(cityG.scale);
  wallsG.position.copy(cityG.position);
  wallsG.add(town.mesh);
  // clipped things would still cast their whole shadow
  for (const g of [cityG, wallsG]) g.traverse((m) => (m.castShadow = false));
  slabs.get("sidewalk")!.g.add(cityG, wallsG);
  town.walls.size(33000);
  plain.walls.size(24000);
  plain.walls.only(new Set(), 1);
  plain.walls.update(0);
  props.set("sidewalk", {
    group: cityG,
    app: wallsG,
    reveal(q) {
      wallsG.scale.y = KM * Math.max(0.02, span(q, 0.05, 0.75));
    },
    dispose() {
      town.dispose();
      plain.dispose();
    },
  });

  // the small things: three papers, a trick card, a corner of the pin bed
  {
    const g = new Group();
    const load = new TextureLoader();
    const sheet = own(new BoxGeometry(1.02, 0.02, 1.36));
    const white = own(lit("#ffffff"));
    o.figs.forEach((url, i) => {
      const p = new Group();
      p.add(new Mesh(sheet, white));
      const tex = own(load.load(url, () => wake()));
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = 8;
      const fig = new Mesh(own(new PlaneGeometry(0.88, 0.46)), own(new MeshLambertMaterial({ map: tex })));
      fig.rotation.x = -Math.PI / 2;
      fig.position.set(0, 0.012, -0.28);
      p.add(fig);
      for (let l = 0; l < 7; l++) {
        const line = new Mesh(own(new PlaneGeometry(l === 6 ? 0.5 : 0.88, 0.024)), own(lit("#b9bec8")));
        line.rotation.x = -Math.PI / 2;
        line.position.set(l === 6 ? -0.19 : 0, 0.0125, 0.06 + l * 0.08);
        p.add(line);
      }
      p.position.set([-0.86, -0.2, 0.62][i], 0.012 + i * 0.024, [-0.85, -1.15, -0.8][i]);
      p.rotation.y = [0.2, -0.1, -0.28][i];
      g.add(p);
    });
    const deck = new Group();
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 320;
    const g2 = c.getContext("2d")!;
    g2.fillStyle = "#b3202c";
    g2.fillRect(0, 0, 512, 320);
    g2.fillStyle = "#fff";
    g2.font = `800 104px ${o.face}`;
    g2.textAlign = "center";
    g2.fillText(o.card, 256, 196);
    const tex = own(new CanvasTexture(c));
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 8;
    const stack = new Mesh(own(new BoxGeometry(1.12, 0.2, 0.7)), white);
    stack.position.y = 0.1;
    const face = new Mesh(own(new PlaneGeometry(1.12, 0.7)), own(new MeshLambertMaterial({ map: tex })));
    face.rotation.x = -Math.PI / 2;
    face.position.y = 0.203;
    deck.add(stack, face);
    deck.position.set(-0.8, 0, 0.62);
    deck.rotation.y = 0.12;
    g.add(deck);
    const N = 9;
    const pins = new InstancedMesh(own(new BoxGeometry(0.105, 1, 0.105)), own(lit("#d9dcd6")), N * N);
    own({ dispose: () => pins.dispose() });
    const m = new Object3D();
    for (let i = 0; i < N * N; i++) {
      const [a, b] = [i % N, Math.floor(i / N)];
      const r = Math.hypot(a - 4, b - 4);
      const h = 0.1 + 0.36 * Math.max(0, Math.cos(r * 0.95)) * Math.exp(-r * 0.12);
      m.position.set(0.72 + (a - 4) * 0.118, h / 2, 0.55 + (b - 4) * 0.118);
      m.scale.set(1, h, 1);
      m.updateMatrix();
      pins.setMatrixAt(i, m.matrix);
      pins.setColorAt(i, new Color("#e3e5e0").lerp(new Color("#1d6b3a"), Math.min(1, Math.max(0, (h - 0.16) * 3))));
    }
    g.add(pins);
    shadows(g);
    slabs.get("small")!.g.add(g);
  }
  for (const p of props.values()) p.app.traverse((x) => x.layers.set(APP_LAYER));

  // ---- the phone: a window first, a screen when it's docked
  const front = new Scene();
  front.environment = env;
  const lens = new PerspectiveCamera(20, 1, 0.1, 50);
  const phone = makePhone({ aspect: 942 / 2048 });
  own(phone);
  const rig = new Group();
  rig.add(phone.group);
  front.add(rig);
  const seen = new WebGLRenderTarget(4, 4, { samples: 4 });
  own(seen);
  seen.texture.colorSpace = SRGBColorSpace;
  seen.texture.minFilter = LinearFilter;
  seen.texture.generateMipmaps = false;
  const capC = document.createElement("canvas");
  capC.width = 471;
  capC.height = 1024;
  const capTex = own(new CanvasTexture(capC));
  capTex.colorSpace = SRGBColorSpace;
  capTex.flipY = false;
  const glass = own(
    new ShaderMaterial({
      toneMapped: false,
      uniforms: {
        world: { value: seen.texture },
        cap: { value: capTex },
        shot: { value: null },
        res: { value: new Vector2(1, 1) },
        mid: { value: new Vector2() },
        zoom: { value: 1.12 },
        k: { value: 0 },
      },
      vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D world,cap,shot;uniform vec2 res,mid;uniform float zoom,k;varying vec2 vUv;
void main(){
  vec2 p=mid+(gl_FragCoord.xy/res-mid)/zoom;
  vec3 c=texture2D(world,p).rgb;
  vec4 t=texture2D(cap,vUv);
  c=mix(c,t.rgb,t.a);
  // docking wipes the app's capture down over the view
  if(vUv.y<k)c=texture2D(shot,vUv).rgb;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`,
    }),
  );
  const screenMesh = phone.group.children.reduce((a, b) => (b.position.z > a.position.z ? b : a)) as Mesh;
  screenMesh.material = glass;
  screenMesh.visible = true;
  const shots = screens(renderer, wake);

  /** The words along the foot of the window: the project's name and line. */
  function caption(id: Id) {
    const i = info.get(id)!;
    const g = capC.getContext("2d")!;
    g.clearRect(0, 0, 471, 1024);
    const words = i.label.split(" ");
    g.font = `500 32px ${o.face}`;
    const lines: string[] = [];
    let l = "";
    for (const w of words) {
      const t = l ? `${l} ${w}` : w;
      if (g.measureText(t).width > 400 && l) {
        lines.push(l);
        l = w;
      } else l = t;
    }
    lines.push(l);
    const top = 1024 - 142 - lines.length * 40;
    g.fillStyle = i.f;
    g.fillRect(0, top, 471, 1024 - top);
    // a slab the same color as its caption still needs an edge
    g.fillStyle = i.i;
    g.fillRect(0, top, 471, 5);
    g.fontStretch = "expanded";
    let size = 66;
    do g.font = `800 ${size--}px ${o.face}`;
    while (g.measureText(i.name).width > 400);
    g.fillText(i.name, 34, top + 76);
    g.fontStretch = "normal";
    g.font = `500 32px ${o.face}`;
    lines.forEach((t, n) => g.fillText(t, 34, top + 122 + n * 40));
    capTex.needsUpdate = true;
  }

  // ---- state
  let w = 0;
  let h = 0;
  let wide = true;
  let headPx = 146; // the page's head, above the board
  let dpr = 0; // lowered by pace when frames are slow
  let over: Id = "vizweight";
  let opened: Id | null = null;
  let shut: Id = "vizweight"; // the last one opened, for the way back out
  let step = 0;
  let K = 0; // 0 the whole board, 1 one slab
  let dock = 0;
  let shotK = 0;
  let shownUrl = "";
  // the phone, canvas px (its middle), and where it's going; over a slab
  // rather than a point until the pointer moves
  const P = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, r: 0 };
  let follow: Id | null = "vizweight";
  const Q = new Map<Id, number>([...props.keys()].map((k) => [k, 0]));
  let press = 0;
  let pressT = 0;
  let clock = 0;
  let ready = false;
  const all = { at: new Vector3(), d: 40, yaw: 0, pitch: 52 };
  const from = { at: new Vector3(), d: 40, yaw: 0, pitch: 52 };
  const cur = { at: new Vector3(), d: 40, yaw: 0, pitch: 52 };
  let shiftX = 0;
  let shiftY = 0;
  const V = new Vector3();

  function place() {
    tiles = wide ? WIDE : TALL;
    for (const t of tiles) {
      const s = slabs.get(t.id)!;
      s.g.position.set(t.x, 0, t.z);
      s.slab.scale.set(t.w - 0.1, 0.36, t.d - 0.1);
      const tall = t.id === "vizweight" ? 1.25 : t.id === "small" || t.id === "resource" ? 0.66 : 0.84;
      const nw = Math.min(t.w - 0.5, tall * s.ratio);
      s.name.scale.set(nw, nw / s.ratio, 1);
      s.name.position.set(-t.w / 2 + 0.24 + nw / 2, 0.006, t.d / 2 - 0.12 - nw / s.ratio / 2);
      if (t.id === "sidewalk") {
        const m = 0.05;
        planes[0].constant = -(t.x - t.w / 2 + m);
        planes[1].constant = t.x + t.w / 2 - m;
        planes[2].constant = -(t.z - t.d / 2 + m);
        // the foot of the slab is left dark, for its name
        planes[3].constant = t.z + t.d / 2 - 1.05;
      }
    }
    scene.updateMatrixWorld(true);
  }

  function aim(p: { at: Vector3; d: number; yaw: number; pitch: number }) {
    const az = p.yaw * D;
    const el = p.pitch * D;
    camera.position.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(p.d).add(p.at);
    camera.lookAt(p.at);
  }

  /** The distance at which the board fills the canvas under the page's head. */
  function fit() {
    const xs = tiles.flatMap((t) => [t.x - t.w / 2, t.x + t.w / 2]);
    const zs = tiles.flatMap((t) => [t.z - t.d / 2, t.z + t.d / 2]);
    const b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const footPx = wide ? 20 : 18;
    const sidePx = wide ? 28 : 14;
    all.pitch = wide ? 55 : 64;
    all.at.set((b[0] + b[1]) / 2, 0, (b[2] + b[3]) / 2);
    camera.clearViewOffset();
    let lo = 8;
    let hi = 110;
    let mid = 0;
    for (let n = 0; n < 26; n++) {
      all.d = (lo + hi) / 2;
      aim(all);
      camera.updateMatrixWorld();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const x of [b[0], b[1]])
        for (const z of [b[2], b[3]])
          for (const y of [-0.36, z === b[2] ? 0.9 : 0]) {
            V.set(x, y, z).project(camera);
            x0 = Math.min(x0, V.x);
            x1 = Math.max(x1, V.x);
            y0 = Math.min(y0, V.y);
            y1 = Math.max(y1, V.y);
          }
      const ok = ((x1 - x0) / 2) * w <= w - sidePx * 2 && ((y1 - y0) / 2) * h <= h - headPx - footPx;
      mid = (y0 + y1) / 2;
      if (ok) hi = all.d;
      else lo = all.d;
    }
    // the middle of the room under the head, as a view offset
    shiftX = 0;
    shiftY = (headPx - footPx) / 2 + (mid * h) / 2;
  }

  function layout() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    // sizing clears the canvas, so not for a head that moves nothing (a phone's, as a project opens)
    const top = r.width >= 960 ? Math.max(146, o.head.offsetHeight + 4) : 252;
    const ratio = renderer.getPixelRatio();
    if (r.width === w && r.height === h && top === headPx && ratio === dpr) return;
    dpr = ratio;
    headPx = top;
    w = r.width;
    h = r.height;
    wide = w >= 960;
    renderer.setSize(w, h, false);
    stale = true;
    seen.setSize(Math.round(w * ratio), Math.round(h * ratio));
    glass.uniforms.res.value.set(w * ratio, h * ratio);
    camera.aspect = lens.aspect = w / h;
    camera.updateProjectionMatrix();
    lens.updateProjectionMatrix();
    place();
    fit();
    if (!ready) {
      Object.assign(cur, { d: all.d, yaw: all.yaw, pitch: all.pitch });
      cur.at.copy(all.at);
      P.x = w * 0.5;
      P.y = h * 1.4;
    }
    wake();
  }

  const toPx = (v: Vector3) => {
    v.project(camera);
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
  };
  const ray = new Raycaster();
  const hit = new Vector3();
  const ground = new Plane(new Vector3(0, 1, 0), 0);
  function tileAt(px: number, py: number): Id {
    ray.setFromCamera(new Vector2((px / w) * 2 - 1, 1 - (py / h) * 2), camera);
    if (!ray.ray.intersectPlane(ground, hit)) return over;
    let best = over;
    let m = Infinity;
    for (const t of tiles) {
      const d = Math.max(Math.abs(hit.x - t.x) - t.w / 2, Math.abs(hit.z - t.z) - t.d / 2);
      if (d < m) {
        m = d;
        best = t.id;
      }
    }
    return best;
  }

  let raf = 0;
  let last = 0;
  let dead = false;
  let built = false;
  let onScreen = true;
  /** Sized, which clears the canvas, and not drawn since. */
  let stale = true;
  function wake() {
    if (!raf && !dead && built && (onScreen || stale) && document.visibilityState === "visible") raf = requestAnimationFrame(tick);
  }

  function tick(now: number) {
    raf = 0;
    if (!w) return;
    const run = last !== 0;
    const ms = now - last;
    const dt = run ? Math.min(0.05, ms / 1000) : 1 / 60;
    last = now;
    if (run) pace(ms, layout);
    let moving = false;
    const damp = (a: number, b: number, l: number, eps: number) => {
      const x = o.reduced ? b : a + (b - a) * (1 - Math.exp(-l * dt));
      if (Math.abs(b - x) < eps) return b;
      moving = true;
      return x;
    };

    // ---- the camera
    K = damp(K, opened ? 1 : 0, 4.6, 0.0008);
    const e = K * K * (3 - 2 * K);
    const t = tileOf(shut);
    from.at.set(t.x + t.open.at[0], t.open.at[1], t.z + t.open.at[2]);
    from.d = t.open.d;
    from.yaw = t.open.yaw;
    from.pitch = t.open.pitch;
    const l = o.reduced ? 60 : 7;
    const f = 1 - Math.exp(-l * dt);
    // one open slab to the next goes straight there
    const goal = {
      at: V.copy(all.at).lerp(from.at, e),
      d: Math.exp(mix(Math.log(all.d), Math.log(from.d), e)),
      yaw: mix(all.yaw, from.yaw, e),
      pitch: mix(all.pitch, from.pitch, e),
    };
    const g = o.reduced ? 1 : f;
    if (cur.at.distanceTo(goal.at) > 0.004 || Math.abs(cur.d - goal.d) > 0.01) moving = true;
    cur.at.lerp(goal.at, g);
    cur.d = mix(cur.d, goal.d, g);
    cur.yaw = mix(cur.yaw, goal.yaw, g);
    cur.pitch = mix(cur.pitch, goal.pitch, g);
    aim(cur);
    const docks = wide || (opened ? info.get(opened)!.screens.length > 0 : false);
    const ox = mix(-shiftX, wide ? (docks && info.get(shut)!.screens.length ? -w * 0.03 : -w * 0.15) : w * 0.13, e);
    const oy = mix(-shiftY, wide ? 0 : h * 0.24, e);
    camera.setViewOffset(w, h, ox, oy, w, h);
    camera.updateMatrixWorld();

    // ---- the phone's place
    const has = opened ? info.get(opened)!.screens : [];
    dock = damp(dock, opened && has.length ? 1 : 0, 6, 0.001);
    if (follow) {
      const id = opened ?? follow;
      const s = tileOf(id);
      const c = toPx(V.set(s.x + LOOK[id][0], LOOK[id][2] ?? 0.3, s.z + LOOK[id][1]));
      P.tx = c.x;
      P.ty = c.y;
    }
    const was = P.x;
    P.x = damp(P.x, P.tx, 13, 0.2);
    P.y = damp(P.y, P.ty, 13, 0.2);
    P.vx = mix(P.vx, (P.x - was) / Math.max(dt, 0.004), 0.2);
    if (Math.abs(P.vx) > 3) moving = true;
    const tallFree = wide ? Math.min(400, h * 0.46) : Math.min(236, h * 0.29);
    const tallDock = wide ? Math.min(h * 0.72, w * 0.235 * phone.H, h - headPx - 24) : h * 0.34;
    const tall = mix(tallFree, tallDock, dock);
    const wpx = tall / phone.H;
    const px = mix(P.x, wide ? w - wpx / 2 - Math.max(56, w * 0.075) : w - wpx / 2 - 18, dock);
    const py = mix(P.y, wide ? Math.max(h * 0.52, headPx + 10 + tall / 2) : 64 + tall / 2, dock);
    const z = 10;
    const vh = 2 * z * Math.tan((lens.fov / 2) * D);
    rig.scale.setScalar((vh * wpx) / h);
    rig.position.set(((px - w / 2) / h) * vh, ((h / 2 - py) / h) * vh, -z);
    const lean = o.reduced ? 0 : Math.max(-0.32, Math.min(0.32, P.vx / 5200)) * (1 - dock);
    rig.rotation.set(mix(-0.12, -0.04, dock), mix(0.1 + lean, -0.22, dock), mix(-0.03 - lean * 0.35, 0.012, dock));

    // ---- what it's over, and that app's marks
    const now0 = opened ?? tileAt(px, py);
    if (now0 !== over || !ready) {
      over = now0;
      caption(over);
      o.onOver(over);
    }
    for (const [id, p] of props) {
      const on = id === over || id === opened;
      const q0 = Q.get(id)!;
      // it scans at one speed and lets go quicker
      const q = o.reduced ? (on ? 1 : 0) : Math.max(0, Math.min(1, q0 + (on ? dt / 1.5 : -dt / 0.4)));
      if (q !== q0) {
        Q.set(id, q);
        p.reveal(q);
        moving = true;
      }
      p.app.visible = q > 0;
    }
    if (!o.reduced) {
      clock += dt;
      if (over === "pickle-ai") {
        court.rally(clock * 0.95);
        moving = true;
      }
      if (over === "healthar") {
        body.beat(((clock * HEALTHAR.beat) / 60) % 1);
        moving = true;
      } else body.beat(0);
    }
    press = damp(press, pressT, 26, 0.01);
    body.press(press);
    if (town.walls.update(o.reduced ? 0 : dt)) moving = true;

    // ---- draw: the board, the board through the phone, the phone
    sun.target.position.set(all.at.x, 0, all.at.z);
    sun.position.copy(sun.target.position).add(V.set(-0.5, 1.15, 0.62).multiplyScalar(26));
    renderer.shadowMap.needsUpdate = true;
    camera.layers.set(0);
    // docked, the marks are on the thing itself
    if (K > 0.6 && dock > 0.6) camera.layers.enable(APP_LAYER);
    renderer.autoClear = true;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    const shot = has.length ? has[Math.min(step, has.length - 1)] : "";
    if (shot) {
      const tex = shots.get(shot);
      if (tex && shot !== shownUrl) {
        glass.uniforms.shot.value = tex;
        shownUrl = shot;
      }
      for (const s of has) shots.get(s);
    }
    shotK = damp(shotK, shot && shownUrl && dock > 0.35 ? 1 : 0, 9, 0.004);
    glass.uniforms.k.value = shotK * 1.001;
    if (shotK < 1) {
      camera.layers.enable(APP_LAYER);
      const ratio = renderer.getPixelRatio();
      const [cx, cy, cw, ch] = [px - wpx * 0.6, h - py - tall * 0.55, wpx * 1.2, tall * 1.1].map((v) => v * ratio);
      seen.scissorTest = true;
      seen.scissor.set(Math.max(0, cx), Math.max(0, cy), cw, ch);
      renderer.setRenderTarget(seen);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      glass.uniforms.mid.value.set(px / w, 1 - py / h);
    }
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(front, lens);

    o.onPhone({ x: px - wpx / 2, y: py - tall / 2, w: wpx, h: tall });
    stale = false;
    if (!ready) {
      ready = true;
      o.onReady();
    }
    if (moving) wake();
    else last = 0;
  }

  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  ro.observe(o.head);
  const vis = () => {
    last = 0;
    wake();
  };
  document.addEventListener("visibilitychange", vis);
  const lost = (e: Event) => {
    e.preventDefault();
    o.onFail();
  };
  canvas.addEventListener("webglcontextlost", lost);
  layout();
  const io = new IntersectionObserver((en) => {
    onScreen = en[en.length - 1].isIntersecting;
    last = 0;
    wake();
  });
  io.observe(canvas);
  const jobs = [renderer.compileAsync(scene, camera), renderer.compileAsync(front, lens)];
  renderer.setRenderTarget(seen);
  jobs.push(renderer.compileAsync(scene, camera));
  renderer.setRenderTarget(null);
  const start = () => {
    built = true;
    wake();
  };
  Promise.all(jobs).then(start, start);

  const local = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    return [x - r.left, y - r.top];
  };
  return {
    point(x, y) {
      const [a, b] = local(x, y);
      follow = null;
      P.tx = a;
      P.ty = b;
      wake();
    },
    go(id) {
      follow = id;
      wake();
    },
    open(id, s = 0) {
      step = s;
      if (id) shut = id;
      if (id !== opened) follow = id ?? shut;
      opened = id;
      wake();
    },
    press(down) {
      pressT = down ? 1 : 0;
      wake();
    },
    onChest(x, y) {
      if (opened !== "healthar") return false;
      const [a, b] = local(x, y);
      ray.setFromCamera(new Vector2((a / w) * 2 - 1, 1 - (b / h) * 2), camera);
      body.group.localToWorld(V.copy(body.chest));
      return ray.ray.distanceToPoint(V) < 0.42;
    },
    statuses(s) {
      town.walls.statuses(s);
      wake();
    },
    under(x, y) {
      const [a, b] = local(x, y);
      return tileAt(a, b);
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      canvas.removeEventListener("webglcontextlost", lost);
      for (const p of props.values()) p.dispose();
      shots.dispose();
      dispose();
      drop();
    },
  };
}
