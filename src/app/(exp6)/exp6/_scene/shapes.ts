import { shape, type Run, type Shape } from "./frames";

/* What the ribbon does at each stop, and on the way to it.
 *
 * The view is 10 high at z = 0 and vw wide; the camera looks down -z. A run's
 * at is measured along the ribbon from the anchor. bend + curls away from the
 * camera (printed side out), - curls toward it. */

export type View = { narrow: boolean; vw: number };

/** The ribbon's width, in the same units. */
export const W = 3.3;
/** Where the backdrop hangs. */
export const WALL = -9;

const DEG = 180 / Math.PI;

/** A spiral down a cylinder of radius r, dropping h each turn. */
export function turns(r: number, h: number, back: number, fwd: number): { runs: Run[]; lean: number; turn: number } {
  const a = Math.atan(h / (2 * Math.PI * r));
  const turn = (2 * Math.PI * r) / Math.cos(a);
  const len = back + fwd;
  const soft = 0.08;
  const k = len * (1 - soft / 2) * DEG;
  return {
    runs: [{ at: -back, len, soft, bend: ((Math.cos(a) ** 2) / r) * k, twist: -((Math.sin(a) * Math.cos(a)) / r) * k }],
    lean: a * DEG,
    turn,
  };
}

/** Flat runs folded back and forth: front runs of length f, back runs of
 * length b, each front run h lower than the last. at: where the first fold
 * after the anchor's run is. */
export function folds(f: number, b: number, h: number, r: number, n: number): { runs: Run[]; period: number } {
  const slope = Math.asin(Math.min(0.9, h / b)); // how steeply the back run falls
  const a = slope / 2;
  const len = Math.PI * r;
  const runs: Run[] = [];
  const period = f + b + 2 * len;
  for (let i = -n; i < n; i++) {
    const o = i * period;
    for (const at of [o + f / 2, o + f / 2 + len + b]) runs.push({ at, len, bend: 180 * Math.cos(a), twist: -180 * Math.sin(a), soft: 0.6 });
  }
  return { runs, period };
}

/** On a phone the words have the lower half: the ribbon does its folding
 * above, and from s on goes off to the side. */
const away = (s: number): Run[] => [{ at: s, len: 6, bend: 110 }];
const upper = (runs: Run[], s: number): Run[] => [...runs.filter((r) => r.at < 0), ...away(s)];

/** The roll that hasn't been pulled off yet, from s on: ever tighter. */
const rolled =
  (from: number, r0: number, way: 1 | -1, layer = 0.07) =>
  (s: number) => {
    if (s < from) return 0;
    const u = Math.min(1, (s - from) / 1.2);
    const r = Math.sqrt(Math.max(0.12, r0 * r0 - (layer * (s - from)) / Math.PI));
    return (way * u) / r;
  };

export function shapes(v: View) {
  const { narrow, vw } = v;
  const right = narrow ? 0 : vw * 0.14; // the middle of what is not the words' corner

  // out of the way of a sheet and its words: behind the sheet, going down
  const aside = shape({
    pos: narrow ? [0, 2.4, -5] : [-vw * 0.3, 0, -5.5],
    roll: narrow ? -24 : -68,
    yaw: narrow ? 0 : -16,
    pitch: 8,
    runs: [
      { at: -26, len: 20, bend: -150, twist: 60 },
      { at: 6, len: 20, bend: 130, twist: 80 },
    ],
  });

  const start = shape({
    pos: narrow ? [0, 2, 0] : [-0.4, 1.35, 1.2],
    yaw: narrow ? -4 : -5,
    pitch: 10,
    roll: narrow ? 6 : 4,
    runs: [
      { at: -16, len: 8, bend: -150, twist: 10 },
      { at: -8, len: 6, bend: 30 },
      { at: -1, len: 7, bend: 24 },
      { at: 6.4, len: 6.2, bend: 176, twist: 26 },
      { at: 17, len: 9, bend: 60, twist: 20 },
      { at: 27, len: 8, bend: 150, twist: 20 },
    ],
  });

  const viz = turns(narrow ? 2.6 : 4.2, 5, 41, narrow ? 2.8 : 41);
  const vizweight = shape({
    pos: narrow ? [0, 1.4, 0.3] : [right + 0.3, -1.2, 1.4],
    roll: viz.lean - 3,
    pitch: 15,
    yaw: -6,
    runs: narrow ? [...viz.runs, ...away(2.4)] : viz.runs,
  });

  const zig = folds(narrow ? 4.4 : 8.6, narrow ? 7 : 9.4, narrow ? 4.4 : 4.7, 0.16, 4);
  const sidewalk = shape({ pos: narrow ? [0, 1.1, 0] : [right + 0.5, -1.4, 1], roll: 3, yaw: -14, pitch: 12, runs: narrow ? upper(zig.runs, 1.9) : zig.runs });

  // a slow snake, seen from above: the near bend is up against the glass
  const [flat, bow] = [3, 10];
  const wave: Run[] = [];
  for (let i = 0; i < 4; i++) {
    const at = flat + bow * (0.55 + i);
    for (const o of [at, -at - bow]) wave.push({ at: o, len: bow, bend: i % 2 ? 210 : -210, soft: 0.8 });
  }
  // and on a phone, the same waves one behind the other
  const rows: Run[] = [{ at: -8, len: 5, bend: 60 }];
  for (let i = 0; i < 4; i++) rows.push({ at: 1.9 + i * 8.4, len: 4.4, bend: i % 2 ? -180 : 180, soft: 0.6 });
  const healthar = shape(
    narrow
      ? { pos: [0, -0.2, 0.4], yaw: -12, pitch: 38, roll: -6, runs: rows }
      : {
          pos: [right - 0.6, -0.2, 2],
          yaw: -12,
          pitch: 28,
          roll: -3,
          runs: [{ at: -flat - bow * 0.55, len: bow * 0.55, bend: 105 }, { at: flat, len: bow * 0.55, bend: 105 }, ...wave],
        },
  );

  // wrung like a towel, flat in the middle
  const steep = folds(5, 12, 7.4, 0.2, 3);
  const pickle = narrow
    ? shape({ pos: [0, 1.2, 0.2], roll: 12, yaw: -6, pitch: 10, runs: upper(steep.runs, 2.2) })
    : shape({
        pos: [right - 1.3, 1.5, -1.2],
        roll: 16,
        yaw: -4,
        runs: [
          { at: -37, len: 32, twist: -1000, bend: 60, soft: 0.2 },
          { at: 4.4, len: 32, twist: 1000, bend: 60, soft: 0.2 },
        ],
      });

  // out of the distance, right past the lens
  const resource = shape({
    pos: narrow ? [0.1, 0.8, 1] : [1, 0.5, 3],
    yaw: narrow ? -24 : -46,
    pitch: narrow ? 16 : 8,
    roll: 6,
    runs: [
      { at: -13, len: 9, bend: 150, twist: -10 },
      { at: -27, len: 12, bend: -330, twist: 40 },
      { at: 4, len: 9, bend: 30 },
      { at: 16, len: 9, bend: 160 },
    ],
  });

  // coiled loosely round itself, like the thing it is about, seen from above
  const r0 = narrow ? 3.1 : 4.3;
  const proteus = shape({
    pos: narrow ? [0, 0.1, 1.2] : [right + 0.1, -1.4, 1.8],
    yaw: narrow ? 0 : -8,
    roll: 3,
    pitch: narrow ? 36 : 33,
    runs: [{ at: -20, len: 12, bend: -120 }],
    extra: (s) => {
      const r = Math.sqrt(Math.max(0.8, r0 * r0 - ((narrow ? 0.74 : 1.45) * s) / Math.PI));
      return s < -9 ? 0 : Math.min(1, (s + 9) / 4) / r;
    },
  });

  // a tape between two spools
  const spool = narrow ? 1.5 : 2.05;
  const [from, to] = [rolled(narrow ? 1.9 : 5.6, spool, 1, 0.12), rolled(narrow ? 1.9 : 4.2, spool, 1, 0.12)];
  const trading = shape({
    pos: narrow ? [0, 0, -0.9] : [right - 1.5, 0.9, 0],
    yaw: narrow ? 0 : -8,
    roll: 5,
    pitch: narrow ? 34 : 27,
    runs: [],
    extra: (s) => from(s) + to(-s),
  });

  const smaller = shape({
    pos: narrow ? [0, 1.7, 1] : [right * 0.6, 0.2, 2.4],
    pitch: 16,
    roll: -5,
    runs: [{ at: -41, len: 82, bend: 620, twist: 90, soft: 0.1 }],
  });

  const poster = folds(14, 14.6, 3.7, 0.16, 3);
  const takes = shape(
    narrow
      ? {
          pos: [0, 1.5, 0.4],
          yaw: -4,
          pitch: 14,
          roll: 7,
          runs: [
            { at: -12, len: 8, bend: 50 },
            { at: 2.6, len: 6, bend: 172, twist: 30 },
            { at: 16, len: 9, bend: 120, twist: 20 },
          ],
        }
      : { pos: [vw * 0.17, 0.95, -5.9], roll: 3, yaw: -2, pitch: -1, runs: poster.runs },
  );

  // the last of it, let go: the end hangs in the air
  const end = shape({
    pos: narrow ? [-0.2, 1.6, 0] : [-0.6, 1.3, 1],
    roll: -5,
    yaw: narrow ? 0 : 6,
    pitch: narrow ? 16 : 12,
    runs: [
      { at: -14.5, len: 8, bend: 176, twist: -24 },
      { at: -27, len: 9, bend: -150, twist: -20 },
      { at: 1, len: 4, bend: 30 },
      { at: 3.4, len: 4.4, bend: -70, twist: -26 },
    ],
  });

  return {
    aside, start, vizweight, sidewalk, healthar, "pickle-ai": pickle, resource, proteus, trading, smaller, takes, end,
    // how far apart prints on neighbouring front runs are
    gaps: { vizweight: viz.turn, sidewalk: zig.period, takes: poster.period },
  };
}
export type Shapes = ReturnType<typeof shapes>;
export type { Shape };
