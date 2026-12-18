import type { Front, Reg } from "../_components/Theater";
import { createEngine, type Engine } from "./engine";
import type { ActDetail } from "../_components/StepAct";
import { placePins, type PinDom } from "./pins";
import type { FrameInfo, SceneId } from "./types";

/* The half of Theater that comes with the engine (so the page's first paint
 * carries none of it): it owns the one canvas and moves it into the box
 * that should show it, and wires each box to the scene.
 *
 * - desktop: the active stage's box (Index tells each GlBox show / pause,
 *   which Theater's Front keeps as `want`);
 * - phone: the box most in view, once at least half of it is.
 *
 * A box goes data-gl-live once its first frame with textures is drawn (the
 * canvas fades in over the server markup) and data-gl-flat 250 ms later
 * (the server markup's drawn parts go invisible, device.module.css). On
 * a lost context the box drops both, so the server markup shows again; one
 * fresh engine is tried, then the page stays on its posters.
 *
 * Each box, once wired: the pointer over the stage (desktop), the step
 * radios, and each drawn frame, which moves the pins next to their points,
 * draws their leader lines, and puts the checked screen's link over the
 * projected 3d screen (--hx --hy --hw --hh), so the link is still what you
 * click and focus. On desktop phone stages the canvas runs out to the
 * stage's edges (--bl --bt --br --bb), so a court isn't cut at the box. On
 * sidewalk it reads the statuses StreetClock writes on the map (data-s,
 * with a MutationObserver, so StreetClock doesn't change), keeps the tile
 * clear of the five-borough inset, and shows the street under the pointer.
 * On pickle-ai's tap step a click on the stand-in player, on the court or
 * on the phone's screen, presses the step's action button (StepAct), and
 * the button's "exp-act" plays the selection in the scene before the page
 * moves on. */

export type ShowOpts = {
  reduced: boolean;
  tier: "mid" | "high";
  /** gl.module.css's classes for the canvas and a box's still */
  canvas: string;
  still: string;
};

const WIDE = "(min-width: 960px)";
const FINE = "(min-width: 960px) and (pointer: fine)";
const FADE_MS = 250;

const root = () => document.querySelector<HTMLElement>("[data-js]");
const wideNow = () => window.matchMedia(WIDE).matches;

/** Runs until the returned stop(). */
export function runShow(front: Front, o: ShowOpts): () => void {
  let engine: Engine | null = null;
  let attached: SceneId | null = null;
  let failed = false;
  let losses = 0;
  let lastStatuses: string[] | null = null;
  let ioPaused = false;
  let hiddenPaused = document.visibilityState === "hidden";
  let flatTimer = 0;
  let syncQueued = false;
  const ratios = new Map<SceneId, number>();
  const frames = new Map<SceneId, (f: FrameInfo) => void>();
  const wired = new Map<SceneId, { reg: Reg; stop: () => void }>();
  const fine = window.matchMedia(FINE);

  // ---- which box holds the canvas

  /** Batch show/hide pairs (Index calls pause on the old stage, then show on
   * the new): a switch between two 3d stages moves the canvas without a
   * detach in between, and gets the arrival settle. */
  const queue = () => {
    if (syncQueued) return;
    syncQueued = true;
    queueMicrotask(() => {
      syncQueued = false;
      sync();
    });
  };

  const pausedNow = () => engine?.setPaused(ioPaused || hiddenPaused);

  const target = (): SceneId | null => {
    let t: SceneId | null = null;
    if (wideNow()) {
      t = front.want;
      // Only phones pause for "no box half in view": a window widened past
      // 960 while between boxes would otherwise stay paused on a desktop stage.
      ioPaused = false;
    } else {
      // the box most in view, once half of it is; otherwise keep the current
      let best: SceneId | null = null;
      let r = 0.5;
      for (const [id, ratio] of ratios) {
        if (ratio >= r && (best === null || ratio > (ratios.get(best) ?? 0))) {
          best = id;
          r = ratio;
        }
      }
      const cur = attached ? (ratios.get(attached) ?? 0) : 0;
      t = best && (best === attached || (ratios.get(best) ?? 0) > cur) ? best : attached;
      ioPaused = !best;
    }
    pausedNow();
    if (t && (!front.regs.has(t) || !engine?.supports(t))) t = null;
    return t;
  };

  function sync() {
    const e = engine;
    if (!e || failed) return;
    const t = target();
    if (t === attached) return;
    const prev = attached;
    if (prev) {
      const r = front.regs.get(prev);
      // A phone keeps the box it leaves on that box's last frame, so scrolling
      // back shows its own 3d at rest, never the poster's other composition.
      if (r && t && !wideNow()) still(r.box, e);
      else if (r) unlive(r.box);
    }
    if (!t) {
      e.detach();
      attached = null;
      return;
    }
    const reg = front.regs.get(t)!;
    const arrive = Boolean(prev) && wideNow() && !o.reduced;
    attached = t;
    e.attach(reg.box, reg.cfg, { arrive }).then(
      (ok) => {
        if (ok && attached === t && engine === e) live(reg.box);
      },
      () => fail(),
    );
  }

  function live(box: HTMLElement) {
    box.setAttribute("data-gl-live", "");
    window.clearTimeout(flatTimer);
    // A still left from an earlier visit sits over the canvas while it fades
    // in (it is later in the box), and goes once the fade is done.
    const flat = () => {
      if (!box.hasAttribute("data-gl-live")) return;
      box.setAttribute("data-gl-flat", "");
      dropStill(box);
    };
    if (o.reduced) flat();
    else flatTimer = window.setTimeout(flat, FADE_MS);
  }

  function unlive(box: HTMLElement) {
    dropStill(box);
    box.removeAttribute("data-gl-live");
    box.removeAttribute("data-gl-flat");
  }

  /** The canvas leaves this box: a copy of its last frame stays in its place
   * (data-gl-still), and the poster stays hidden under it (data-gl-flat). */
  function still(box: HTMLElement, e: Engine) {
    const c = e.snapshot();
    if (!c || !box.hasAttribute("data-gl-flat")) {
      unlive(box);
      return;
    }
    dropStill(box);
    c.className = `${o.canvas} ${o.still}`;
    c.setAttribute("aria-hidden", "true");
    c.dataset.still = `${box.clientWidth}x${box.clientHeight}`;
    box.prepend(c);
    box.removeAttribute("data-gl-live");
    box.setAttribute("data-gl-still", "");
  }

  function dropStill(box: HTMLElement) {
    box.querySelector(":scope > canvas[data-still]")?.remove();
    box.removeAttribute("data-gl-still");
  }

  // ---- engine lifetime

  function load() {
    if (engine || failed) return;
    try {
      engine = make();
    } catch {
      fail();
      return;
    }
    if (lastStatuses) engine.statuses(lastStatuses);
    root()?.setAttribute("data-gl", "");
    pausedNow();
    sync();
  }

  function drop() {
    for (const r of front.regs.values()) unlive(r.box);
    engine?.dispose();
    engine = null;
    attached = null;
    root()?.removeAttribute("data-gl");
  }

  function fail() {
    failed = true;
    drop();
    // a load was tried and failed: posters for the rest of this page view
    root()?.setAttribute("data-gl-off", "");
  }

  function make(): Engine {
    const e: Engine = createEngine({
      reduced: o.reduced,
      narrow: !fine.matches,
      tier: o.tier,
      className: o.canvas,
      // a testing override, like capability's ?gl= and ?tier=: headless
      // checks run on software GL, where every frame counts as slow
      backoff: new URLSearchParams(window.location.search).get("backoff") !== "off",
      onFrame: (f) => frames.get(f.id)?.(f),
      onLost: () => {
        if (engine !== e) return;
        losses++;
        for (const r of front.regs.values()) unlive(r.box);
        root()?.removeAttribute("data-gl");
        if (losses > 1) fail();
      },
      onRestored: () => {
        if (engine !== e || failed) return;
        // a fresh engine and canvas; the restored context is let go
        drop();
        load();
      },
      onFail: () => {
        if (engine === e) fail();
      },
    });
    (window as Window & { __expGL?: Engine["stats"] }).__expGL = e.stats;
    return e;
  }

  // ---- what each box passes on

  const point = (id: SceneId, nx: number | null, ny: number | null) => {
    if (attached === id) engine?.point(nx, ny);
  };
  const hover = (id: SceneId, x: number, y: number) => (attached === id ? (engine?.hover(x, y) ?? null) : null);
  const relayout = (id: SceneId) => {
    if (attached === id) engine?.resize();
  };
  const statuses = (s: string[]) => {
    // kept for an engine (or a fresh one after a lost context) that isn't here yet
    lastStatuses = s;
    engine?.statuses(s);
  };

  // ---- observers

  // Phones: how much of each box is on screen, to pick which one holds the
  // canvas (IntersectionObserver for ownership, not for a reveal).
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) ratios.set((en.target as HTMLElement).dataset.glBox as SceneId, en.intersectionRatio);
      if (!wideNow()) queue();
    },
    { threshold: [0, 0.25, 0.5, 0.75, 1] },
  );
  // A box changed size under its still (a phone turned): back to the poster.
  const sizes = new ResizeObserver((entries) => {
    for (const en of entries) {
      const box = en.target as HTMLElement;
      const c = box.querySelector<HTMLCanvasElement>(":scope > canvas[data-still]");
      if (c && c.dataset.still !== `${box.clientWidth}x${box.clientHeight}`) unlive(box);
    }
  });

  const changed = () => {
    for (const [id, w] of wired) {
      if (front.regs.get(id) !== w.reg) removed(w.reg);
    }
    for (const reg of front.regs.values()) {
      if (wired.has(reg.id)) continue;
      wired.set(reg.id, { reg, stop: wire(reg) });
      io.observe(reg.box);
      sizes.observe(reg.box);
    }
    queue();
  };
  const removed = (reg: Reg) => {
    const w = wired.get(reg.id);
    if (w?.reg === reg) {
      w.stop();
      wired.delete(reg.id);
      io.unobserve(reg.box);
      sizes.unobserve(reg.box);
    }
    unlive(reg.box);
    if (attached === reg.id) {
      engine?.detach();
      attached = null;
    }
    queue();
  };

  /** One box's inputs and outputs, for as long as it is registered. */
  function wire({ id, box }: Reg): () => void {
    const stage = box.closest<HTMLElement>("section[data-stage]");
    const radios = [...box.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${id}"]`)];
    const pins = new Map([...box.querySelectorAll<HTMLElement>("[data-pin]")].map((el) => [el.dataset.pin!, el]));
    const leaders = box.querySelector<SVGSVGElement>("[data-leaders]");
    const side = box.querySelector<HTMLElement>("[data-side]");
    const wide = window.matchMedia(WIDE);
    const dom: PinDom = { box, pins, leaders, side, chosen: new Map(), memo: { svg: "" } };
    let lastHit = "";

    let lastF: FrameInfo | null = null;
    const onFrame = (f: FrameInfo) => {
      lastF = f;
      if ((f.state ?? null) !== box.getAttribute("data-gl-state")) {
        if (f.state) box.setAttribute("data-gl-state", f.state);
        else box.removeAttribute("data-gl-state");
      }
      if (f.hit) {
        const v = [f.hit.x, f.hit.y, f.hit.w, f.hit.h].map((n) => n.toFixed(1));
        if (v.join() !== lastHit) {
          lastHit = v.join();
          ["--hx", "--hy", "--hw", "--hh"].forEach((n, i) => box.style.setProperty(n, `${v[i]}px`));
        }
      }
      // Pins move only on desktop with room; elsewhere they stay in flow.
      if (!wide.matches || box.clientWidth < 600) return;
      placePins(f, dom);
    };
    frames.set(id, onFrame);

    // A pin that only shows with the scene (data-gl-only) has no size on the
    // frame drawn before the box goes live, and at rest no frame follows:
    // place the pins again once it is live.
    let replay = 0;
    const liveObs = new MutationObserver(() => {
      if (!box.hasAttribute("data-gl-live") || !lastF) return;
      cancelAnimationFrame(replay);
      replay = requestAnimationFrame(() => lastF && onFrame(lastF));
    });
    liveObs.observe(box, { attributes: true, attributeFilter: ["data-gl-live"] });

    // Desktop phone stages: the canvas runs out to the stage's edges (the
    // scene composes for the box and draws on around it), so a court
    // reaching past the box isn't cut at the box's edge. Set as --bl --bt
    // --br --bb (gl.module.css), which the engine reads back.
    const device = stage?.hasAttribute("data-device") ?? false;
    const BLEED = ["--bl", "--bt", "--br", "--bb"];
    const bleed = () => {
      const b = box.getBoundingClientRect();
      if (!stage || !device || !wide.matches || b.width < 2) {
        BLEED.forEach((n) => box.style.removeProperty(n));
        return;
      }
      const s = stage.getBoundingClientRect();
      const sl = s.left + stage.clientLeft;
      const st = s.top + stage.clientTop;
      const v = [b.left - sl, b.top - st, sl + stage.clientWidth - b.right, st + stage.clientHeight - b.bottom];
      BLEED.forEach((n, i) => box.style.setProperty(n, `${Math.max(0, Math.floor(v[i]))}px`));
    };
    const bleedRo = new ResizeObserver(bleed);
    if (device && stage) {
      bleedRo.observe(stage);
      bleedRo.observe(box);
    }

    // sidewalk: the statuses StreetClock writes as data-s on the map's rows
    const rowsG = box.querySelector<SVGGElement>("[data-rows]");
    let sraf = 0;
    const readRows = () => {
      sraf = 0;
      if (!rowsG) return;
      const st: string[] = [];
      rowsG.querySelectorAll<SVGElement>("[data-i]").forEach((el) => {
        st[Number(el.dataset.i)] = el.dataset.s ?? "unknown";
      });
      statuses(st);
    };
    const rowsObs = new MutationObserver(() => {
      if (!sraf) sraf = requestAnimationFrame(readRows);
    });
    if (rowsG) {
      rowsObs.observe(rowsG, { attributes: true, subtree: true, attributeFilter: ["data-s"] });
      readRows();
    }
    const readout = box.querySelector<HTMLElement>("[data-readout]");

    // What the scene keeps clear of, as --kx --ky --kw --kh (read by the
    // engine): sidewalk's five-borough inset, which stays over the canvas;
    // on a desktop phone stage, the step list at the box's top left, with
    // room under it for a note (the notes come and go with the steps, and
    // the scene shouldn't move when they do).
    const inset = rowsG ? box.querySelector<SVGSVGElement>('svg[role="img"]:not([data-gl-poster])') : null;
    const steps = side?.firstElementChild ?? null;
    const noteRoom = side?.querySelector("[data-k]") ? 60 : 0;
    let keepKey = "";
    const keep = () => {
      const el = inset ?? (wide.matches ? steps : null);
      const b = box.getBoundingClientRect();
      const r = el?.getBoundingClientRect();
      const v =
        !r || r.width < 2
          ? [0, 0, 0, 0]
          : [r.left - b.left, r.top - b.top, r.width, r.height + (el === steps ? noteRoom : 0)].map(Math.round);
      const key = v.join();
      if (key === keepKey) return;
      keepKey = key;
      ["--kx", "--ky", "--kw", "--kh"].forEach((n, i) => box.style.setProperty(n, `${v[i]}px`));
      relayout(id);
    };
    const keepRo = new ResizeObserver(keep);
    if (inset || steps) {
      keepRo.observe(box);
      keepRo.observe(inset ?? steps!);
      keep();
    }

    // the pointer over the stage, coalesced to one call a frame (desktop)
    let raf = 0;
    let nx = 0;
    let ny = 0;
    let hx = 0;
    let hy = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = box.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      nx = Math.min(1, Math.max(-1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      ny = Math.min(1, Math.max(-1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      hx = e.clientX - r.left;
      hy = e.clientY - r.top;
      // the stand-in player takes a click
      const over = onTap(hx, hy);
      if (over !== overTap && stage) {
        overTap = over;
        stage.style.cursor = over ? "pointer" : "";
      }
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          point(id, nx, ny);
          // the sidewalk readout: one raycast a frame at most
          if (readout) {
            const t = box.hasAttribute("data-gl-live") ? hover(id, hx, hy) : null;
            if (readout.textContent !== (t ?? "")) readout.textContent = t ?? "";
          }
        });
    };
    const onLeave = () => {
      if (overTap && stage) stage.style.cursor = "";
      overTap = false;
      cancelAnimationFrame(raf);
      raf = 0;
      point(id, null, null);
      if (readout) {
        readout.textContent = "";
        hover(id, -1, -1); // lets go of the highlighted street
      }
    };
    stage?.addEventListener("pointermove", onMove);
    stage?.addEventListener("pointerleave", onLeave);

    // the radios work without any of this; the scene only follows them
    const onChange = (e: Event) => {
      const k = radios.indexOf(e.target as HTMLInputElement);
      if (k >= 0) engine?.step(id, k);
    };
    box.addEventListener("change", onChange);

    // A step's action (StepAct): the scene plays it (pickle-ai's selection),
    // then the button moves the page on. Not taken without a live scene.
    const actBtn = box.querySelector<HTMLButtonElement>("button[data-act]");
    let overTap = false;
    const onTap = (x: number, y: number) =>
      Boolean(
        actBtn?.offsetWidth &&
          box.hasAttribute("data-gl-live") &&
          lastF?.taps?.some((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h),
      );
    const onAct = (e: Event) => {
      const { detail } = e as CustomEvent<ActDetail>;
      if (attached !== id || !engine || !box.hasAttribute("data-gl-live")) return;
      e.preventDefault();
      // false: the visitor left the step during the hold, so stay put
      engine.act(id).then((ok) => ok && detail.done(), detail.done);
    };
    // a click on the player, on the court or the phone's screen, before the
    // screen's link (the lift) can take it
    const onClick = (e: MouseEvent) => {
      const r = box.getBoundingClientRect();
      if (!onTap(e.clientX - r.left, e.clientY - r.top)) return;
      e.preventDefault();
      e.stopPropagation();
      actBtn!.click();
    };
    box.addEventListener("exp-act", onAct);
    stage?.addEventListener("click", onClick, true);

    return () => {
      if (frames.get(id) === onFrame) frames.delete(id);
      liveObs.disconnect();
      bleedRo.disconnect();
      keepRo.disconnect();
      rowsObs.disconnect();
      cancelAnimationFrame(replay);
      cancelAnimationFrame(sraf);
      cancelAnimationFrame(raf);
      stage?.removeEventListener("pointermove", onMove);
      stage?.removeEventListener("pointerleave", onLeave);
      box.removeEventListener("change", onChange);
      box.removeEventListener("exp-act", onAct);
      stage?.removeEventListener("click", onClick, true);
      if (stage) stage.style.cursor = "";
    };
  }

  // Phones: the owner box's progress through the screen turns its phone,
  // the same range as the CSS view() turn, so the handoff never jumps.
  let sraf = 0;
  const onScroll = () => {
    if (sraf) return;
    sraf = requestAnimationFrame(() => {
      sraf = 0;
      if (wideNow() || !attached || !engine) return;
      const box = front.regs.get(attached)?.box;
      if (!box) return;
      const r = box.getBoundingClientRect();
      engine.scroll(Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))));
    });
  };
  if (!o.reduced) window.addEventListener("scroll", onScroll, { passive: true });

  const onVis = () => {
    hiddenPaused = document.visibilityState === "hidden";
    pausedNow();
  };
  document.addEventListener("visibilitychange", onVis);

  // The engine's pixel ratio cap and screen texture size are set for a
  // phone or a desktop when it is made: when that flips (a tablet turned,
  // a window dragged across 960), make a fresh one for the new size.
  const onFine = () => {
    if (!engine || failed) return;
    drop();
    load();
  };
  fine.addEventListener("change", onFine);

  const mq = window.matchMedia(WIDE);
  const onMq = () => {
    if (mq.matches) {
      ioPaused = false;
      pausedNow();
    }
    queue();
  };
  mq.addEventListener("change", onMq);

  front.hook = { changed, removed };
  changed();
  load();

  return () => {
    if (front.hook?.changed === changed) front.hook = null;
    for (const w of wired.values()) w.stop();
    wired.clear();
    io.disconnect();
    sizes.disconnect();
    cancelAnimationFrame(sraf);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVis);
    mq.removeEventListener("change", onMq);
    fine.removeEventListener("change", onFine);
    window.clearTimeout(flatTimer);
    // dispose() force-loses the context and removes the canvas; the next
    // run (StrictMode runs effects twice) makes a new canvas
    drop();
  };
}
