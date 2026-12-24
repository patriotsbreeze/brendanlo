import type { FrameInfo, Rect } from "./types";

/* Where each pin's label goes, beside the point it names, and its leader
 * line. show.ts calls it on each frame; it comes with the engine, so the
 * page's first paint carries none of it.
 *
 * Every label tries a set of places around its point and takes the cheapest
 * one that covers nothing: not the 3d screen, the plate, the step labels
 * (with 40 px to spare, so a pin never reads as a step's note), nor another
 * label, and whose leader runs through no other label. In a box too small
 * for that, it takes the place that covers least, the plate before the
 * screen or any text.
 *
 * A point on the phone's screen (the kcal ring, the checked radio) is drawn
 * as a hollow ring, so it never hides what it points at, and its label goes
 * beside the screen's nearest side: the leader's run over the screen is
 * kept to 15% of the screen's width plus height, and every px of it costs
 * eight px of leader elsewhere. A point off the screen pays the same for
 * any px its leader runs over the screen. */

export type PinDom = {
  pins: Map<string, HTMLElement>;
  leaders: SVGSVGElement | null;
  /** the step labels and notes */
  side: HTMLElement | null;
  box: HTMLElement;
  /** kept between frames: the place each pin took, and the last svg */
  chosen: Map<string, number>;
  memo: { svg: string };
};

// Where each label sits from its point, in px. A negative dx puts the label
// left of the point (its right edge there).
// hold: how much straying from that offset costs against a shorter leader
// (0.25 a px unless set). The court's pin holds its place: a short leader
// there puts the label on the lines.
const PIN_OFFSET: Record<string, { dx: number; dy: number; hold?: number }> = {
  plate: { dx: 12, dy: 64 },
  fix: { dx: -260, dy: -40 },
  dots: { dx: 70, dy: -120 },
  kcal: { dx: -140, dy: -150 },
  // the scan screen's capture button: under the held phone, to the left
  capture: { dx: -120, dy: 110 },
  spot: { dx: -60, dy: 70, hold: 2 },
  // the stand-in player's head: the label above and to the left, clear of the phone
  player: { dx: -40, dy: -70, hold: 1 },
  // healthar: the band on the phone's screen; the manikin's chest, the
  // label above it; the beat dot on the screen
  live: { dx: -220, dy: -40 },
  chest: { dx: -60, dy: -80, hold: 1 },
  beat: { dx: 60, dy: -60 },
};
const LIFTS = [-80, 80, -160, 160, -240, 240, -320, 320];
const SIDE_LIFTS = [0, -40, 40, -80, 80, -120, 120, -160, 160, -240, 240];
const PAD = 8;
const GAP = 10; // the most a label may come near something it must not cover
const SIDE_GAP = 40; // ...or near the step labels
const RING = 5; // the hollow ring around a point on the screen
const ON_SCREEN_COST = 8;
const ON_SCREEN_MAX = 0.15;

type Seg = [x0: number, y0: number, x1: number, y1: number];
// m: the margin kept around it; k: what covering a px of it costs when no
// place is free (the plate 1, the screen, the steps and labels 20)
type Keep = Rect & { m: number; k?: number };

const meets = (a: Rect, b: Rect, m = 0) =>
  a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;

/** How much of the segment (0..1) runs inside the rect, grown by m. Liang-Barsky clipping. */
function inside([x0, y0, x1, y1]: Seg, r: Rect, m = 4): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, x0 - (r.x - m)],
    [dx, r.x + r.w + m - x0],
    [-dy, y0 - (r.y - m)],
    [dy, r.y + r.h + m - y0],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return 0;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return 0;
  }
  return t1 - t0;
}

const crosses = (sg: Seg, r: Rect) => inside(sg, r) > 0;
const span = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
/** px of a covered by b, with b's margin. */
const covers = (a: Rect, b: Keep) =>
  span(a.x, a.x + a.w, b.x - b.m, b.x + b.w + b.m) * span(a.y, a.y + a.h, b.y - b.m, b.y + b.h + b.m);
const len = ([x0, y0, x1, y1]: Seg) => Math.hypot(x1 - x0, y1 - y0);

/** The leader: from the point to the nearest point of its label. */
const leader = (a: { x: number; y: number }, r: Rect): Seg => [
  a.x,
  a.y,
  Math.min(Math.max(a.x, r.x), r.x + r.w),
  Math.min(Math.max(a.y, r.y), r.y + r.h),
];

const f1 = (n: number) => n.toFixed(1);

export function placePins(f: FrameInfo, d: PinDom) {
  const bw = d.box.clientWidth;
  const bh = d.box.clientHeight;
  const hit = f.hit;
  // what a label must not cover: the 3d screen, the plate, the step labels
  // and notes, and the labels already placed
  const avoid: Keep[] = (f.avoid ?? []).map((r) => ({ ...r, m: GAP, k: 1 }));
  if (hit) avoid.push({ ...hit, m: GAP });
  if (d.side) {
    const b = d.box.getBoundingClientRect();
    const s = d.side.getBoundingClientRect();
    avoid.push({ x: s.left - b.left, y: s.top - b.top, w: s.width, h: s.height, m: SIDE_GAP });
  }
  let svg = "";
  const labels: Rect[] = [];
  const lines: Seg[] = [];
  for (const [pid, a] of Object.entries(f.pins)) {
    const el = d.pins.get(pid);
    const off = PIN_OFFSET[pid];
    if (!el || !off) continue;
    const lw = el.offsetWidth;
    const lh = el.offsetHeight;
    if (!lw) continue; // not on this step
    const onScreen = Boolean(hit && a.x >= hit.x && a.x <= hit.x + hit.w && a.y >= hit.y && a.y <= hit.y + hit.h);
    const clamp = (x: number, y: number): Rect => ({
      x: Math.min(Math.max(PAD, x), bw - lw - PAD),
      y: Math.min(Math.max(PAD, y), bh - lh - PAD),
      w: lw,
      h: lh,
    });
    const place = (dx: number, dy: number): Rect =>
      clamp(dx < 0 ? a.x + dx - lw : a.x + dx, a.y + dy - lh / 2);
    // the given offset first, then mirrored, then further up or down
    const tries: Rect[] = [];
    const moved: number[] = []; // how far each is from the given offset
    for (const dy of [off.dy, -off.dy, ...LIFTS.map((l) => off.dy + l)]) {
      for (const dx of [off.dx, -off.dx]) {
        tries.push(place(dx, dy));
        moved.push(Math.abs(dy - off.dy) + Math.abs(dx - off.dx));
      }
      // and centred over or under the point, or flush beside anything it
      // must not cover (a small box has no room for more)
      for (const x of [a.x - lw / 2, ...avoid.flatMap((o) => [o.x - o.m - 1 - lw, o.x + o.w + o.m + 1])]) {
        tries.push(clamp(x, a.y + dy - lh / 2));
        moved.push(Math.abs(dy - off.dy) + 400); // only when the rest won't do
      }
    }
    // a point on the screen: also just outside each side of it, level with
    // the point and stepping away, so the leader leaves the screen the short way
    if (onScreen && hit) {
      const sx = [hit.x - GAP - 2 - lw, hit.x + hit.w + GAP + 2];
      for (const ly of SIDE_LIFTS)
        for (const x of sx) {
          tries.push(clamp(x, a.y + ly - lh / 2));
          moved.push(Math.abs(ly));
        }
      const sy = [hit.y - GAP - 2 - lh, hit.y + hit.h + GAP + 2];
      for (const lx of [0, -lw / 2, -lw, -lw - 80])
        for (const y of sy) {
          tries.push(clamp(a.x + lx, y));
          moved.push(Math.abs(lx));
        }
    }
    const overScreen = (sg: Seg) => (hit ? inside(sg, hit, 0) * len(sg) : 0);
    const cap = hit ? ON_SCREEN_MAX * (hit.w + hit.h) : Infinity;
    // a label covers nothing, and no leader line runs through a label
    const free = (t: Rect) => {
      if (avoid.some((o) => meets(t, o, o.m))) return false;
      const own = leader(a, t);
      return !labels.some((l) => crosses(own, l)) && !lines.some((sg) => crosses(sg, t));
    };
    // Of the places that work, the one whose leader is shortest, its run over
    // the screen counted eight times over, plus a little for straying from
    // the given offset (less for a point on the screen, whose side places are
    // the point). Last frame's choice holds while it is within 15% of the
    // best, so labels don't hop.
    const hold = onScreen ? 0.1 : (off.hold ?? 0.25);
    const cost = (t: Rect, i: number) => {
      const sg = leader(a, t);
      return len(sg) + ON_SCREEN_COST * overScreen(sg) + moved[i] * hold;
    };
    const pick = (ok: (t: Rect) => boolean) => {
      let at = -1;
      let best = Infinity;
      tries.forEach((t, i) => {
        if (!ok(t)) return;
        const c = cost(t, i);
        if (c < best) {
          best = c;
          at = i;
        }
      });
      return { at, best };
    };
    // within the cap if any place allows it
    let { at, best } = pick((t) => free(t) && overScreen(leader(a, t)) <= cap);
    if (at < 0) ({ at, best } = pick(free));
    // nowhere free (a small box): the place that covers least, the plate
    // before the screen or any text
    if (at < 0) {
      let least = Infinity;
      tries.forEach((t, i) => {
        const c = avoid.reduce((s, o) => s + covers(t, o) * (o.k ?? 20), 0) + cost(t, i);
        if (c < least) {
          least = c;
          at = i;
        }
      });
      best = cost(tries[at], at);
    }
    const was = d.chosen.get(pid) ?? -1;
    if (
      was >= 0 &&
      was < tries.length &&
      was !== at &&
      free(tries[was]) &&
      (overScreen(leader(a, tries[was])) <= cap || at >= 0) &&
      cost(tries[was], was) <= best * 1.15
    )
      at = was;
    d.chosen.set(pid, at);
    const r = tries[Math.max(0, at)];
    avoid.push({ ...r, m: GAP });
    labels.push(r);
    el.style.setProperty("--lx", `${f1(r.x)}px`);
    el.style.setProperty("--ly", `${f1(r.y)}px`);
    // the leader runs from the point to the nearest point of the label
    const [, , ex, ey] = leader(a, r);
    lines.push([a.x, a.y, ex, ey]);
    if (onScreen) {
      // a hollow ring, the line starting at its edge
      const L = Math.hypot(ex - a.x, ey - a.y) || 1;
      const sx = a.x + ((ex - a.x) / L) * RING;
      const sy = a.y + ((ey - a.y) / L) * RING;
      svg += `<circle cx="${f1(a.x)}" cy="${f1(a.y)}" r="${RING}" fill="none" stroke-width="2"/>`;
      if (L > RING) svg += `<path d="M${f1(sx)} ${f1(sy)}L${f1(ex)} ${f1(ey)}"/>`;
    } else
      svg += `<circle cx="${f1(a.x)}" cy="${f1(a.y)}" r="3.5"/><path d="M${f1(a.x)} ${f1(a.y)}L${f1(ex)} ${f1(ey)}"/>`;
  }
  if (d.leaders && svg !== d.memo.svg) {
    d.memo.svg = svg;
    d.leaders.innerHTML = svg;
  }
}
