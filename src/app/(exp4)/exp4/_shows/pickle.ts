import { clamp, damp, lerp } from "../../../_worlds/kit/motion";
import { circle, down, ease, hint, lin, nameplate, osd, phone, pool, radial, TAU } from "./gfx";
import { drawPaddle, drawPlayer, pose, type P } from "./player";
import type { Ctx, Frame, G, Show } from "./types";

/* Channel 4, the replay. Tap the player and the app has them; run the swing
 * back and forward by dragging across; then pull the contact point down and
 * the ball stops popping up. The fix is the one on the app's own screen. */

export function pickle(c: Ctx, auto: boolean): Show {
  /** 0 tap yourself, 1 the swing, 2 the fix, 3 fixed */
  let step = 0;
  let since = 0;
  let clock = 0;
  let s = 0.12;
  let play = -1;
  let high = 1;
  let dots = 0;
  let screen = 0;
  let mode: "none" | "scrub" | "pull" = "none";
  let from = 0;
  let s0 = 0;
  let ran = 0;
  let geo = { x: 0, y: 0, u: 1, w: 1, net: 0 };

  const go = (n: number) => {
    step = n;
    since = 0;
    if (n === 0) {
      s = 0.12;
      high = 1;
      dots = 0;
      play = -1;
    }
  };
  function tapped() {
    c.sfx.knock(760, 0.6, 0.2);
    go(1);
    play = 0;
    s = 0;
    ran = 0;
  }
  function next() {
    if (step === 0) tapped();
    else if (step === 1) {
      if (ran > 0) go(2);
      play = 0;
      s = 0;
    } else if (step === 2) {
      high = Math.max(0, high - 0.5);
      if (high <= 0.05) fixed();
    } else go(0);
  }
  function fixed() {
    high = 0;
    c.sfx.knock(1100, 0.6, 0.3);
    go(3);
    play = 0;
    s = 0;
  }

  /** Where the ball is while the swing is at v. */
  function ball(v: number): P {
    const { u, net } = geo;
    const at = pose(0.5, high).contact;
    if (v < 0.5) {
      const k = 1 - v * 2;
      return [at[0] + 0.09 + k * 1.5, at[1] - 0.02 + k * 0.42 - (1 - k) * k * 1.3];
    }
    const k = (v - 0.5) * 2;
    const far = (net - geo.x) / u;
    // too high: pops up and long. low: over the net and down.
    const land = lerp(far + 0.62, far + 1.5, high);
    const top = lerp(0.34, 0.86, high);
    return [at[0] + 0.09 + k * (land - at[0]), at[1] * (1 - k) + Math.sin(k * Math.PI * lerp(1, 0.86, high)) * top];
  }

  function court(g: G, f: Frame, y: number, net: number, u: number) {
    g.fillStyle = down(g, 0, y, [[0, "#0f3f31"], [0.55, "#1b6a4d"], [1, "#2d8a62"]]);
    g.fillRect(0, 0, f.w, f.h);
    // the fence and lights behind, soft
    for (let i = 0; i < 7; i++) {
      const x = ((i + 0.35) / 7) * f.w;
      const r = u * 0.28;
      g.fillStyle = radial(g, x, y - u * 1.28, 0, r, [[0, "rgba(255,232,170,.5)"], [0.25, "rgba(255,226,150,.16)"], [1, "rgba(255,226,150,0)"]]);
      circle(g, x, y - u * 1.28, r);
      g.fill();
    }
    g.strokeStyle = "rgba(8,40,30,.35)";
    g.lineWidth = 2;
    const step_ = u * 0.075;
    g.beginPath();
    for (let x = -y; x < f.w + y; x += step_) {
      g.moveTo(x, y - u * 0.98);
      g.lineTo(x + u * 0.8, y - u * 0.18);
      g.moveTo(x + u * 0.8, y - u * 0.98);
      g.lineTo(x, y - u * 0.18);
    }
    g.stroke();
    g.fillStyle = "#0f4634";
    g.fillRect(0, y - u * 0.2, f.w, u * 0.1);
    // ground
    g.fillStyle = down(g, y - u * 0.1, f.h, [[0, "#2f8f5f"], [0.5, "#247a50"], [1, "#17573a"]]);
    g.fillRect(0, y - u * 0.1, f.w, f.h);
    g.fillStyle = "#c7703a";
    g.beginPath();
    g.moveTo(net - u * 0.52, y - u * 0.06);
    g.lineTo(net + u * 0.62, y - u * 0.06);
    g.lineTo(net + u * 0.86, y + u * 0.34);
    g.lineTo(net - u * 0.82, y + u * 0.34);
    g.fill();
    g.strokeStyle = "#f6f0df";
    g.lineWidth = u * 0.022;
    g.beginPath();
    g.moveTo(-10, y - u * 0.06);
    g.lineTo(f.w + 10, y - u * 0.06);
    g.moveTo(-10, y + u * 0.34);
    g.lineTo(f.w + 10, y + u * 0.34);
    g.moveTo(net - u * 0.52, y - u * 0.06);
    g.lineTo(net - u * 0.82, y + u * 0.34);
    g.moveTo(net + u * 0.62, y - u * 0.06);
    g.lineTo(net + u * 0.86, y + u * 0.34);
    g.stroke();
  }
  function drawNet(g: G, y: number, net: number, u: number) {
    // seen nearly end on, in a little perspective
    const a: P = [net, y - u * 0.06];
    const b: P = [net + u * 0.04, y + u * 0.34];
    const h0 = u * 0.3;
    const h1 = u * 0.37;
    g.fillStyle = "rgba(10,38,28,.55)";
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.lineTo(b[0], b[1] - h1);
    g.lineTo(a[0], a[1] - h0);
    g.fill();
    g.strokeStyle = "#fbf4e4";
    g.lineWidth = u * 0.03;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(a[0], a[1] - h0);
    g.lineTo(b[0], b[1] - h1);
    g.stroke();
    g.strokeStyle = "#14281f";
    g.lineWidth = u * 0.024;
    for (const [p, h] of [[a, h0], [b, h1]] as const) {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(p[0], p[1] - h - u * 0.01);
      g.stroke();
    }
  }

  const caught = (x: number, y: number) => {
    const { x: px, y: py, u } = geo;
    return x > px - u * 0.4 && x < px + u * 0.75 && y > py - u * 1.05 && y < py + u * 0.1;
  };

  return {
    glow: lin("#38a873", 0.9),
    say: () => ["That’s you. Tap yourself.", "Drag across to run the swing back and forward.", "Contact’s too high. Pull the ring down.", "There. It clears the net and drops."][step],
    ok: () => ["Tap yourself", ran > 0 ? "Show the fix" : "Play it", "Lower it", "Again"][step],
    act: next,
    hover: (x, y) => (step === 0 ? caught(x, y) : true),
    press(x, y, f) {
      if (step === 0) {
        if (!caught(x, y)) return false;
        tapped();
        return true;
      }
      if (step === 2) {
        const p = pose(0.5, high).contact;
        if (Math.hypot(x - geo.x - p[0] * geo.u, y - geo.y + p[1] * geo.u) < geo.u * 0.34) {
          mode = "pull";
          return true;
        }
      }
      if (y > geo.y + geo.u * 0.5 && !f.wide) return false;
      mode = "scrub";
      from = x;
      s0 = play >= 0 ? s : s;
      play = -1;
      return true;
    },
    drag(x, y) {
      if (mode === "scrub") {
        s = clamp(s0 + (x - from) / (geo.u * 1.4));
        if (s > 0.8) ran = 1;
      } else if (mode === "pull") {
        const v = clamp(((geo.y - y) / geo.u - 0.4) / 0.24);
        high = v;
        s = 0.5;
        play = -1;
      }
    },
    release() {
      if (mode === "scrub" && step === 1 && ran) go(2);
      if (mode === "scrub" && step === 1 && Math.abs(s - s0) < 0.02) play = 0;
      if (mode === "pull") {
        if (high < 0.35) fixed();
      }
      mode = "none";
    },
    draw(g, f, t, dt) {
      clock += dt;
      since += dt;
      if (auto) {
        if (step === 0 && since > 1.6) tapped();
        else if (step === 1 && since > 3.4) next();
        else if (step === 2 && since > 1.4) {
          high = Math.max(0, high - dt * 1.1);
          s = 0.5;
          play = -1;
          if (high <= 0) fixed();
        } else if (step === 3 && since > 4.6) go(0);
      }
      if (c.still) {
        if (play >= 0) s = step === 3 ? 0.78 : 0.5;
        play = -1;
        ran = step === 1 ? 1 : ran;
      }
      if (play >= 0) {
        // slow through contact, as a replay is
        const slow = 0.16 + 0.84 * Math.min(1, Math.abs(s - 0.5) * 3.4) ** 1.4;
        s += dt * 0.75 * slow;
        if (s >= 1) {
          s = 1;
          play += dt;
          ran = 1;
          if (play > 0.9) {
            if (step === 1) go(2);
            s = step === 2 ? 0.5 : 0;
            play = step === 2 ? -1 : 0;
          }
        }
      } else if (step === 2 && mode === "none" && !auto) s = damp(s, 0.5, 8, dt);
      dots = step > 0 ? Math.min(1, dots + dt * 3) : 0;
      if (c.still && step) dots = 1;
      const want = step === 0 ? 0 : step === 1 ? 1 : step === 2 ? 2 : 3;
      screen = c.still ? want : want < screen - 1 ? want : damp(screen, want, 6, dt);

      const q = f.free;
      let x: number, y: number, u: number, net: number;
      if (!f.full) {
        u = 292;
        x = 128;
        y = 318;
        net = 356;
      } else if (f.wide) {
        u = Math.min(q.h * 0.8, q.w * 0.42);
        x = q.x + q.w * 0.17;
        y = q.y + q.h * 0.86;
        net = q.x + q.w * 0.53;
      } else {
        u = Math.min(q.h * 0.56, q.w * 0.94);
        x = q.x + q.w * 0.26;
        y = q.y + q.h * 0.6;
        net = q.x + q.w * 0.86;
      }
      geo = { x, y, u, w: f.w, net };
      court(g, f, y, net, u);
      const T = (p: P): P => [x + p[0] * u, y - p[1] * u];
      const now = pose(s, high);
      pool(g, x, y + u * 0.01, u * 0.4, u * 0.05, 0.5, "6,40,24");
      // where the paddle has been, ghosted
      if (step > 0)
        for (let i = 1; i <= 7; i++) {
          const v = s - i * 0.055;
          if (v < 0) break;
          g.globalAlpha = 0.42 * (1 - i / 8);
          drawPaddle(g, T, u, pose(v, high).paddle, "#ffd36a", "#ffd36a");
          g.globalAlpha = 1;
        }
      drawPlayer(g, x, y, u, now, { dots: dots * (step === 3 ? 0.9 : 1) });
      // the ball's path, chalked on, and the ball
      if (step > 0 || auto) {
        g.fillStyle = high < 0.35 ? "#fff3d6" : "#ffb27a";
        for (let v = 0.52; v < s; v += 0.022) {
          const [bx, by] = T(ball(v));
          circle(g, bx, by, u * 0.0085);
          g.fill();
        }
      }
      const b = T(ball(step === 0 ? 0.02 : s));
      drawNet(g, y, net, u);
      if (b[0] < net + u * 2) {
        pool(g, b[0], y + u * 0.06, u * 0.05, u * 0.012, 0.5, "6,40,24");
        g.fillStyle = radial(g, b[0], b[1], 0, u * 0.032, [[0, "#fdf6a0"], [0.6, "#e9dc3a"], [1, "#a79a14"]], b[0] - u * 0.01, b[1] - u * 0.012);
        circle(g, b[0], b[1], u * 0.03);
        g.fill();
        g.fillStyle = "rgba(90,84,8,.6)";
        for (const [dx, dy] of [[-0.012, 0.004], [0.008, -0.01], [0.012, 0.01]]) {
          circle(g, b[0] + dx * u, b[1] + dy * u, u * 0.0045);
          g.fill();
        }
      }
      if (step >= 1 && (step >= 2 || s > 0.46)) {
        // the telestrator: a ring drawn by hand round the contact point
        const cp = T(pose(0.5, high).contact);
        const good = high < 0.35;
        const k = step === 2 ? ease(since * 2) : 1;
        g.strokeStyle = good ? "#7fe0a4" : "#ffcf3d";
        g.lineWidth = u * 0.017;
        g.lineCap = "round";
        g.beginPath();
        for (let i = 0; i <= 40 * k; i++) {
          const a = -1.9 + (i / 40) * TAU * 1.08;
          const r = u * (0.098 + 0.007 * Math.sin(a * 2 + 1) + i * 0.0002);
          g.lineTo(cp[0] + u * 0.05 + Math.cos(a) * r * 1.12, cp[1] + Math.sin(a) * r);
        }
        g.stroke();
        if (step === 2) {
          const to = T(pose(0.5, 0).contact);
          if (mode === "none" && !auto) hint(g, cp[0] + u * 0.05, cp[1], u * 0.11, clock, "#ffcf3d");
          g.setLineDash([u * 0.02, u * 0.03]);
          g.beginPath();
          g.moveTo(cp[0] + u * 0.05, cp[1] + u * 0.12);
          g.lineTo(cp[0] + u * 0.05, to[1] + u * 0.1);
          g.stroke();
          g.setLineDash([]);
          g.beginPath();
          g.moveTo(cp[0] + u * 0.015, to[1] + u * 0.07);
          g.lineTo(cp[0] + u * 0.05, to[1] + u * 0.11);
          g.lineTo(cp[0] + u * 0.085, to[1] + u * 0.07);
          g.stroke();
        }
      }
      if (f.full && step === 0) hint(g, x + u * 0.05, y - u * 0.55, u * 0.13, clock, "#fff3d6");
      const shots = [c.pics.pickle0, c.pics.pickle1, c.pics.pickle2, c.pics.pickle3];
      const i = Math.min(3, Math.floor(screen + 0.02));
      const m = ease(screen - i);
      if (!f.full) {
        phone(g, 456, 28, 326, shots[i], shots[i + 1], m, 0.05);
        nameplate(g, f, c.fonts.big, "Pickle AI", ["#ffcf3d", "#e6522a", "#fbf4e4"], "#1d5a40");
        osd(g, f, c.fonts.big, 4);
      } else if (f.wide) {
        const h = Math.min(q.h, q.w * 0.6);
        phone(g, q.x + q.w * 0.74, q.y + (q.h - h) / 2, h, shots[i], shots[i + 1], m, 0.03);
      } else {
        const h = q.h * 0.42;
        phone(g, q.x + q.w - h * 0.4735, q.y + q.h - h, h, shots[i], shots[i + 1], m, 0.04);
      }
    },
  };
}
