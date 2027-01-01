import { clamp } from "../../../../_worlds/kit/motion";
import { blob, tight } from "../art";
import { DYES } from "../palette";
import { W } from "../shapes";
import { row, words, type Ctx, type Play, type Stretch, type Tools } from "../spec";

/* Zetamath and Trader: a sum to do, as Zetamath gives them, with the keys
 * printed under it. Get it right and the next one is already there. */

const PX: [number, number] = [1240, 870];
const RATIO = PX[0] / PX[1];
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

export function stretch(c: Ctx): Stretch {
  const w = W * 0.94 * RATIO;
  const s = c.narrow ? -w / 2 : -w + 0.8;
  const r = row(s + w + 0.2, c.story.shots, false);
  return {
    a: s - 15,
    b: r.end + 2,
    specs: [
      { s, w, v: [-0.94, 0.94], look: { round: 0.06, sheen: 0.4 }, sheet: 0 },
      ...r.specs,
      words(c, ["Zetamath", "and Trader"], s - 0.5, W * 0.56, c.dye.print, { side: "right", lead: 0.72 }),
    ],
  };
}

type Sum = { text: string; answer: string };
function sum(): Sum {
  const r = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
  const kind = r(0, 3);
  if (kind === 0) {
    const [a, b] = [r(2, 100), r(2, 100)];
    return { text: `${a} + ${b}`, answer: String(a + b) };
  }
  if (kind === 1) {
    const [a, b] = [r(2, 100), r(2, 100)];
    return { text: `${a + b} − ${a}`, answer: String(b) };
  }
  const [a, b] = [r(2, 12), r(2, 100)];
  return kind === 2 ? { text: `${a} × ${b}`, answer: String(a * b) } : { text: `${a * b} ÷ ${a}`, answer: String(b) };
}

export function make(t: Tools): Play {
  const dye = DYES.trading;
  let now: Sum = { text: "376 ÷ 4", answer: "94" }; // the one in the site's own picture
  let typed = "";
  let solved = 0;
  let good = 0;
  let hit = -1;
  let hot = 0;

  const say = () => t.tell("sum", `${now.text} =`);
  function type(d: string) {
    if (good > 0) return;
    typed = d === "back" ? typed.slice(0, -1) : (typed + d).slice(0, 4);
    if (d !== "back") {
      hit = KEYS.indexOf(d);
      hot = 1;
      t.press.tick(600 + hit * 40);
    }
    if (typed === now.answer) {
      solved++;
      good = 1;
      t.press.tick(1500);
      t.tell("solved", `${solved} solved`);
    }
    t.tell("typed", typed);
    t.wake();
    t.redraw();
  }
  const key = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest?.("input")) return;
    if (/^\d$/.test(e.key)) type(e.key);
    else if (e.key === "Backspace") type("back");
  };

  return {
    px: PX,
    cursor: "pointer",
    draw(g, w, h) {
      g.fillStyle = "#fff1ec";
      g.fillRect(0, 0, w, h);
      if (good > 0) {
        g.fillStyle = dye.field;
        g.fillRect(0, 0, w * clamp((1 - good) * 3), h);
      }
      g.fillStyle = dye.front;
      const x = 64;
      const wide = tight(g, `${now.text} =`, x, 300, 236, t.family, { track: -0.03 });
      g.fillRect(x + wide + 34, 316, Math.max(170, w - x * 2 - wide - 34), 10);
      tight(g, typed, x + wide + 44, 300, 236, t.family, { track: -0.03 });
      // a stroke for each one done, crossed in fives
      for (let i = 0; i < Math.min(solved, 40); i++) {
        const five = Math.floor(i / 5);
        const k = i % 5;
        g.save();
        g.translate(x + five * 116, 372);
        if (k < 4) g.fillRect(k * 18, 0, 8, 54);
        else {
          g.rotate(-0.55);
          g.fillRect(-28, 44, 104, 8);
        }
        g.restore();
      }
      KEYS.forEach((d, i) => {
        const kx = x + (i % 5) * 226;
        const ky = 460 + Math.floor(i / 5) * 194;
        const on = i === hit ? hot : 0;
        blob(g, kx, ky + 10, 208, 170, 12, "#7d1019");
        blob(g, kx, ky + on * 10, 208, 170, 12, dye.front);
        g.fillStyle = "#fff1ec";
        tight(g, d, kx + 104, ky + 128 + on * 10, 156, t.family, { align: "center" });
      });
    },
    open() {
      window.addEventListener("keydown", key);
      say();
    },
    close: () => window.removeEventListener("keydown", key),
    dispose: () => window.removeEventListener("keydown", key),
    press(u, v, first) {
      if (!first) return;
      const x = u * PX[0] - 64;
      const y = v * PX[1] - 460;
      const [i, j] = [Math.floor(x / 226), Math.floor(y / 194)];
      if (i >= 0 && i < 5 && j >= 0 && j < 2) type(KEYS[j * 5 + i]);
    },
    set(name, v) {
      if (name === "typed") {
        const s = String(v).replace(/\D/g, "").slice(0, 4);
        typed = "";
        for (const d of s) type(d);
        if (!s) t.redraw();
      }
    },
    frame(dt) {
      let moving = false;
      if (hot > 0) {
        hot = Math.max(0, hot - dt * 6);
        moving = true;
      }
      if (good > 0) {
        good -= dt * 2.6;
        if (good <= 0) {
          good = 0;
          now = sum();
          typed = "";
          say();
          t.tell("typed", "");
        }
        moving = true;
      }
      if (moving) t.redraw();
      return moving;
    },
  };
}
