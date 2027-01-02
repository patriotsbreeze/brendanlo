import { damp, seeded } from "../../../_worlds/kit/motion";
import { circle, down, hint, label, lin, nameplate, osd, radial, rr, TAU, title } from "./gfx";
import type { Ctx, G, Show } from "./types";

/* Channel 6, science after midnight. A drug sits in a protein's pocket. Drag
 * the phosphate tag onto one of the places it can go, and the pocket opens or
 * closes on the drug. A drawing of the idea, not a prediction from the model. */

type Site = { a: number; grip: number };
// where a tag can land (angle round the pocket) and what it does to the hold
const SITES: Site[] = [
  { a: -0.62, grip: 1 },
  { a: 0.5, grip: 0.12 },
  { a: 2.3, grip: 0.58 },
];

export function proteus(c: Ctx, auto: boolean): Show {
  let clock = 0;
  let since = 0;
  let site = -1;
  let grip = 0.58;
  let held = false;
  let tag = { x: 0, y: 0 };
  let to = { x: 0, y: 0 };
  let geo = { x: 0, y: 0, r: 1, home: { x: 0, y: 0 } };
  let first = true;
  const rnd = seeded(77);
  // the protein: balls packed round a pocket that opens up and to the right
  const balls = Array.from({ length: 74 }, () => {
    const a = rnd() * TAU;
    const d = 0.42 + Math.sqrt(rnd()) * 0.6;
    return { a, d, r: 0.13 + rnd() * 0.12, hue: rnd(), w: rnd() * TAU };
  })
    .filter((b) => !(Math.abs(((b.a + 1.05 + Math.PI * 3) % TAU) - Math.PI) < 0.42 && b.d > 0.3))
    .sort((p, q) => p.hue - q.hue);

  const spot = (i: number) => {
    const s = SITES[i];
    const d = i === 2 ? 1.08 : 0.86;
    return { x: geo.x + Math.cos(s.a - 1.05) * geo.r * d, y: geo.y + Math.sin(s.a - 1.05) * geo.r * d };
  };
  const settle = (i: number) => {
    site = i;
    since = 0;
    c.sfx.knock(i < 0 ? 260 : 380 + i * 150, 0.6, 0.25);
  };

  function atom(g: G, x: number, y: number, r: number, a: string, b: string, d: string) {
    g.fillStyle = radial(g, x, y, r * 0.1, r, [[0, a], [0.55, b], [1, d]], x - r * 0.35, y - r * 0.4);
    circle(g, x, y, r);
    g.fill();
  }

  function phosphate(g: G, x: number, y: number, r: number) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.5 + (c.still ? 0 : clock * 0.5);
      atom(g, x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, r * 0.52, "#ffb08c", "#dc4a1e", "#7c1d08");
    }
    atom(g, x, y, r * 0.78, "#ffeaa0", "#f0ab25", "#9a5a08");
    title(g, c.fonts.big, "P", x, y + r * 0.3, r * 0.86, { fill: "#4a2204", align: "center" });
  }

  function drug(g: G, x: number, y: number, s: number, turn: number) {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    const hex = (hx: number, hy: number) => Array.from({ length: 6 }, (_, i) => [hx + Math.cos((i / 6) * TAU + TAU / 12) * 0.5, hy + Math.sin((i / 6) * TAU + TAU / 12) * 0.5]);
    const A = hex(0, 0);
    const B = hex(0.866, 0);
    const bonds: [number[], number[]][] = [];
    for (const h of [A, B]) h.forEach((p, i) => bonds.push([p, h[(i + 1) % 6]]));
    const tail = [[-0.433, 0.25], [-0.85, 0.55], [-1.2, 0.3]];
    bonds.push([tail[0], tail[1]], [tail[1], tail[2]]);
    const arm = [[1.3, -0.25], [1.7, -0.52]];
    bonds.push([arm[0], arm[1]]);
    g.lineCap = "round";
    for (const [w, col] of [[0.2, "#0a3432"], [0.14, "#57b8a8"], [0.05, "#c6efe0"]] as const) {
      g.strokeStyle = col;
      g.lineWidth = s * w;
      g.beginPath();
      for (const [p, q] of bonds) {
        g.moveTo(p[0] * s, p[1] * s);
        g.lineTo(q[0] * s, q[1] * s);
      }
      g.stroke();
    }
    for (const p of [...A, ...B, tail[1]]) atom(g, p[0] * s, p[1] * s, s * 0.155, "#d8fff0", "#3fa595", "#0c4642");
    atom(g, tail[2][0] * s, tail[2][1] * s, s * 0.21, "#ffd0b8", "#e6552a", "#7c1d08");
    atom(g, arm[1][0] * s, arm[1][1] * s, s * 0.21, "#fff0b0", "#edb02c", "#8b5608");
    g.restore();
  }

  function gauge(g: G, x: number, y: number, w: number) {
    const h = w * 0.13;
    label(g, c.fonts.text, "Looser", x, y - h * 0.5, w * 0.075, "#efe6ff");
    label(g, c.fonts.text, "Tighter", x + w, y - h * 0.5, w * 0.075, "#efe6ff", "right");
    g.fillStyle = "#241c66";
    rr(g, x, y, w, h, h / 2);
    g.fill();
    g.fillStyle = "#f0ab25";
    const k = 0.08 + grip * 0.84;
    circle(g, x + w * k, y + h / 2, h * 0.72);
    g.fill();
    g.fillStyle = "#8f83e6";
    g.fillRect(x + w / 2 - 1.5, y + h * 0.18, 3, h * 0.64);
  }

  return {
    glow: lin("#6a5fd0", 0.75),
    say: () => (site < 0 ? "Drag the tag onto the protein." : ["The pocket closes. A tighter grip.", "The pocket opens. The drug slips.", "Too far away. Hardly any change."][site]),
    ok: () => (site < 0 ? "Add the tag" : site < 2 ? "Move the tag" : "Take it off"),
    act() {
      settle(site >= 2 ? -1 : site + 1);
    },
    hover: (x, y) => Math.hypot(x - tag.x, y - tag.y) < geo.r * 0.28,
    press(x, y) {
      if (Math.hypot(x - tag.x, y - tag.y) > geo.r * 0.34) return false;
      held = true;
      tag = { x, y };
      return true;
    },
    drag(x, y) {
      if (held) tag = { x, y };
    },
    release() {
      if (!held) return;
      held = false;
      let best = -1;
      let near = geo.r * 0.75;
      SITES.forEach((_, i) => {
        const p = spot(i);
        const d = Math.hypot(p.x - tag.x, p.y - tag.y);
        if (d < near) {
          near = d;
          best = i;
        }
      });
      settle(best);
    },
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      if (auto && since > 3.6) settle(site >= 2 ? -1 : site + 1);
      const q = f.free;
      let x: number, y: number, r: number, home: { x: number; y: number };
      if (!f.full) {
        r = 172;
        x = 268;
        y = 214;
        home = { x: 548, y: 210 };
      } else if (f.wide) {
        r = Math.min(q.h * 0.46, q.w * 0.26);
        x = q.x + q.w * 0.44;
        y = q.y + q.h * 0.53;
        home = { x: q.x + q.w * 0.82, y: q.y + q.h * 0.34 };
      } else {
        r = Math.min(q.w * 0.42, q.h * 0.33);
        x = q.x + q.w * 0.47;
        y = q.y + q.h * 0.42;
        home = { x: q.x + q.w * 0.84, y: q.y + q.h * 0.84 };
      }
      geo = { x, y, r, home };
      to = site < 0 ? home : spot(site);
      if (first) {
        tag = { ...to };
        first = false;
      }
      if (!held) {
        tag.x = c.still ? to.x : damp(tag.x, to.x, 9, dt);
        tag.y = c.still ? to.y : damp(tag.y, to.y, 9, dt);
      }
      const want = site < 0 ? 0.58 : SITES[site].grip;
      grip = c.still ? want : damp(grip, want, 4, dt);

      g.fillStyle = down(g, 0, f.h, [[0, "#3b3199"], [1, "#4a3fb5"]]);
      g.fillRect(0, 0, f.w, f.h);
      // the title sequence: big rings, as science programs had
      const R = Math.hypot(f.w, f.h);
      for (let i = 6; i > 0; i--) {
        g.fillStyle = i % 2 ? "#4438a8" : "#5247bd";
        circle(g, x, y, (R * 0.12 * i) / 1.05 + r * 0.5 + (c.still ? 0 : Math.sin(t * 0.7 + i) * r * 0.02));
        g.fill();
      }
      // body of the protein: outline first, then the balls
      const open = (1 - grip) * 0.16;
      const pos = balls.map((b) => {
        const rel = ((b.a + 1.05 + Math.PI * 3) % TAU) - Math.PI;
        const push = Math.exp(-rel * rel * 1.1) * open * 2.1 * Math.sign(rel || 1);
        const a = b.a + push * 0.55 - (grip > 0.7 ? Math.exp(-rel * rel) * 0.12 * Math.sign(rel || 1) * (grip - 0.7) * 3 : 0);
        const br = c.still ? 0 : Math.sin(clock * 1.3 + b.w) * 0.008;
        return [x + Math.cos(a) * b.d * r * 1.02, y + Math.sin(a) * b.d * r * (1.0 + br), b.r * r, b.hue] as const;
      });
      g.fillStyle = "#1d1558";
      for (const [bx, by, br] of pos) {
        circle(g, bx + r * 0.02, by + r * 0.035, br + r * 0.03);
        g.fill();
      }
      for (const [bx, by, br, hue] of pos) {
        const warm = hue > 0.86;
        const [a, b, d] = warm ? ["#ffd9a0", "#e2952f", "#8d4a10"] : hue > 0.45 ? ["#f7dcea", "#d391b5", "#7d3f77"] : ["#e9d6f6", "#b78bd0", "#64408f"];
        atom(g, bx, by, br, a, b, d);
      }
      // the pocket's dark inside, with the drug in it
      const pa = -1.05;
      const slip = (1 - grip) * 0.34 + (c.still ? 0 : Math.sin(clock * (2 + (1 - grip) * 5)) * (0.008 + (1 - grip) * 0.035));
      const dx = x + Math.cos(pa) * r * (0.3 + slip);
      const dy = y + Math.sin(pa) * r * (0.3 + slip);
      g.fillStyle = radial(g, x + Math.cos(pa) * r * 0.36, y + Math.sin(pa) * r * 0.36, r * 0.05, r * 0.5, [[0, "rgba(24,14,72,.92)"], [0.7, "rgba(24,14,72,.55)"], [1, "rgba(24,14,72,0)"]]);
      circle(g, x + Math.cos(pa) * r * 0.36, y + Math.sin(pa) * r * 0.36, r * 0.5);
      g.fill();
      // the holds: more of them, the tighter it is
      const n = Math.round(2 + grip * 5);
      g.strokeStyle = "#ffe9a8";
      g.lineWidth = r * 0.018;
      g.setLineDash([r * 0.012, r * 0.04]);
      g.lineCap = "round";
      for (let i = 0; i < n; i++) {
        const a = pa + Math.PI + (i / (n - 1) - 0.5) * 3.7;
        g.beginPath();
        g.moveTo(dx + Math.cos(a) * r * 0.2, dy + Math.sin(a) * r * 0.2);
        g.lineTo(x + Math.cos(pa) * r * 0.3 + Math.cos(a) * r * 0.46, y + Math.sin(pa) * r * 0.3 + Math.sin(a) * r * 0.46);
        g.stroke();
      }
      g.setLineDash([]);
      drug(g, dx, dy, r * 0.2, pa + Math.PI / 2 + slip * 0.6);
      // where the tag can go
      if (held || (f.full && site < 0))
        for (let i = 0; i < SITES.length; i++) {
          const p = spot(i);
          g.strokeStyle = "#ffcf3d";
          g.lineWidth = r * 0.022;
          g.setLineDash([r * 0.05, r * 0.045]);
          circle(g, p.x, p.y, r * (0.15 + (c.still ? 0 : Math.sin(clock * 4 + i) * 0.008)));
          g.stroke();
          g.setLineDash([]);
        }
      phosphate(g, tag.x, tag.y, r * (held ? 0.18 : 0.155));
      if (f.full && site < 0 && !held) hint(g, tag.x, tag.y, r * 0.3, clock, "#ffe9a8");
      if (!f.full) {
        nameplate(g, f, c.fonts.big, "PROTEUS", ["#f0ab25", "#e6552a", "#57b8a8"], "#1d1558");
        osd(g, f, c.fonts.big, 6);
      } else if (f.wide) gauge(g, q.x + q.w * 0.74, q.y + q.h * 0.72, q.w * 0.2);
      else gauge(g, q.x, q.y + q.h * 0.86, q.w * 0.6);
    },
  };
}
