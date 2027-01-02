import { clamp } from "../../../../_worlds/kit/motion";
import { disc, tight, type G } from "../art";
import { DYES } from "../palette";
import { W } from "../shapes";
import { row, words, type Ctx, type Play, type Stretch, type Tools } from "../spec";

/* HealthAR: the app's own picture of where the hands go, printed on the
 * ribbon. Press the chest: the cloth gives, and the push runs off the sheet
 * and away down the ribbon. Keep pushing and it reads your pace, beside the
 * 110 a minute the ring keeps. */

const PX: [number, number] = [1240, 870];
const RATIO = PX[0] / PX[1];
const BEAT = 60 / 110;
/** The part of the capture (942 by 2048) with the figure, and where it goes. */
const CROP = { y: 640, w: 942, h: 700 };
const K = 1.07;
const X = PX[0] - CROP.w * K;
const Y = PX[1] - CROP.h * K;
/** The middle of the ring, in the capture and so on the sheet. */
const RING = { x: X + 376 * K, y: Y + (866 - CROP.y) * K };

export function stretch(c: Ctx): Stretch {
  const w = W * RATIO;
  const s = c.narrow ? -w * 0.52 : -w * 0.55;
  const r = row(s + w + 0.1, c.story.shots, true);
  return {
    a: s - 15.5,
    b: r.end + 1.8,
    specs: [
      { s, w, v: [-1, 1], look: { sheen: 1 }, sheet: 0 },
      ...r.specs,
      words(c, [c.story.name], s - 0.2, W * 1.02, c.dye.print, { side: "right" }),
    ],
  };
}

export function make(t: Tools): Play {
  const dye = DYES.healthar;
  let shot: ImageBitmap | null = null;
  const pushes: number[] = []; // when, in the scene's own time
  let clock = 0;
  let last = -99; // the last push
  let beat = 0; // where in the beat the ring is
  let going = false;
  let pace = 0;
  let down = 0;
  const rings: { t: number; k: number }[] = [];

  function push() {
    if (!going) beat = 0;
    going = true;
    pushes.push(clock);
    while (pushes.length > 6) pushes.shift();
    last = clock;
    down = 1;
    rings.push({ t: 0, k: 1 });
    if (rings.length > 3) rings.shift();
    t.pulse(1.25);
    t.press.beat();
    navigator.vibrate?.(18);
    if (pushes.length > 2) {
      pace = Math.round((60 * (pushes.length - 1)) / (pushes[pushes.length - 1] - pushes[0]));
      t.tell("pace", `You are at ${pace} a minute. ${pace < 100 ? "Faster." : pace > 122 ? "A little slower." : "Keep it there."}`);
    } else t.tell("pace", "Again. Keep up with the ring.");
    t.wake();
  }

  function draw(g: G, w: number, h: number) {
    g.fillStyle = dye.front;
    g.fillRect(0, 0, w, h);
    if (shot) g.drawImage(shot, 0, CROP.y, CROP.w, CROP.h, X, Y, CROP.w * K, CROP.h * K);
    // the ring keeps time
    const p = going ? 1 - (beat / BEAT) % 1 : 0;
    g.strokeStyle = "#3fd0f2";
    g.lineWidth = 10 + p * 16;
    g.beginPath();
    g.ellipse(RING.x, RING.y, 74 + (1 - p) * (going ? 66 : 14), 58 + (1 - p) * (going ? 52 : 11), 0.35, 0, Math.PI * 2);
    g.globalAlpha = going ? 0.35 + p * 0.65 : 1;
    g.stroke();
    g.globalAlpha = 1;
    disc(g, RING.x, RING.y, 34 + down * 14, `rgb(63 208 242 / ${0.55 + down * 0.45})`);
    g.fillStyle = dye.print;
    if (pace) {
      tight(g, String(pace), 54, 740, 230, t.family);
      tight(g, "a minute", 62, 812, 76, t.family, { weight: 800, track: -0.02 });
    } else {
      tight(g, "Push", 54, 700, 190, t.family);
      tight(g, "here", 54, 830, 190, t.family);
    }
  }

  return {
    px: PX,
    cursor: "pointer",
    async ready() {
      const r = await fetch(t.story.shots[1].big);
      shot = await createImageBitmap(await r.blob());
    },
    draw,
    press(_u, _v, first) {
      if (first) push();
    },
    set(name) {
      if (name === "push") push();
    },
    close() {
      going = false;
      pushes.length = 0;
      pace = 0;
      t.redraw();
    },
    frame(dt) {
      clock += dt;
      const u = t.print().u;
      let moving = false;
      if (down > 0) {
        down = Math.max(0, down - dt * 4);
        moving = true;
      }
      for (const r of rings) r.t += dt;
      while (rings.length && rings[0].t > 1.6) rings.shift();
      for (let i = 0; i < 3; i++) {
        const r = rings[i];
        if (r) u.uRings.value[i].set(RING.x / PX[0], RING.y / PX[1], r.t * 7, clamp(1.7 - r.t * 1.1) * 1.1);
        else u.uRings.value[i].set(0, 0, 9, 0);
      }
      if (rings.length) moving = true;
      if (going) {
        beat += dt;
        // nobody pushing: the ring stops, and the page can rest
        if (clock - last > (t.reduced ? 1 : 9)) {
          going = false;
          pushes.length = 0;
        }
        moving = true;
      }
      if (moving) t.redraw();
      return moving;
    },
    dispose: () => shot?.close(),
  };
}
