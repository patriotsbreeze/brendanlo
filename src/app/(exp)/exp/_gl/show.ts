import type { Front, Reg } from "../_components/Theater";
import { createEngine, type Engine } from "./engine";
import type { ActDetail } from "../_components/StepAct";
import { placePins, type PinDom } from "./pins";
import type { Hand } from "./hands";
import type { FrameInfo, Rect, SceneId, SpotShow } from "./types";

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
 * moves on; healthar's hands step does the same for the chest. On its push
 * step a pointer down on the 3d chest is a press of the push button
 * (PushPad's "exp-press"), and every press sinks the scene's chest. On
 * sidewalk a click on the tile (or a sample cart's pin) is a spot check:
 * "exp-spot" to SpotCheck, which decides it and hands it back as
 * "exp-spot-show" for the scene to dive to.
 *
 * Round 5's page layer (spec-final 3.3 and 3.4):
 * - Hover is free: the pointer over a stage draws nothing. A drag on a
 *   live box past 6 px is a grab (hands.ts, loaded with the engine): the
 *   scene turns 1:1 with it, and letting go hands it to one critically
 *   damped spring back to its pose. Under 6 px it is still a click, so
 *   every tap above works as it did. cursor: grab only once a box is live.
 *   Touch drags sideways only (touch-action: pan-y), so a thumb scrolls.
 * - A desktop row switch is Index's sweep: the stage being left
 *   (data-leaving) keeps a still of its last frame under the sweep, dropped
 *   at "exp-swept"; the stage coming in (data-entering) goes live at once,
 *   with no fade; and between two phone stages the phone is carried from
 *   where the last one's screen was. data-entering="fast" (browsing) has
 *   no carry and no settle.
 * - Phones: a box's first poster-to-live handoff is a scan line in its
 *   own --sc, once per box per page view, instead of the fade. */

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
/** the phone scan-in (spec-final 3.4, phone) */
const SCAN_MS = 220;
/** the scenes with a phone to carry */
const CARRY = new Set<SceneId>(["vizweight", "pickle-ai", "healthar"]);
/** a press that travels this far is a grab, not a click */
const GRAB_PX = 6;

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
  // the last frame's screen rect of each scene (box px), for the carry
  const hits = new Map<SceneId, Rect>();
  // the grab: hands.ts's maker once it is in, and the attached scene's hand
  let makeHand: (() => Hand) | null = null;
  let hand: Hand | null = null;
  // boxes that have had their phone scan-in
  const scanned = new WeakSet<HTMLElement>();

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
    const wide = wideNow();
    const reg = t ? front.regs.get(t)! : null;
    // Index's sweep: "" for a switch, "fast" while browsing
    const entering = reg?.box.closest("[data-entering]")?.getAttribute("data-entering");
    let from: Rect | undefined;
    if (prev) {
      const r = front.regs.get(prev);
      const leaving = Boolean(r?.box.closest("[data-leaving]"));
      // the carry: where the last phone's screen was, in the new box's px
      const hit = hits.get(prev);
      if (r && reg && hit && wide && leaving && entering === "" && CARRY.has(prev) && CARRY.has(reg.id)) {
        const a = r.box.getBoundingClientRect();
        const b = reg.box.getBoundingClientRect();
        from = { x: hit.x + a.left - b.left, y: hit.y + a.top - b.top, w: hit.w, h: hit.h };
      }
      // A phone keeps the box it leaves on that box's last frame, so scrolling
      // back shows its own 3d at rest, never the poster's other composition;
      // on desktop the stage being swept away keeps it until the sweep ends.
      if (r && ((t && !wide) || (wide && leaving))) still(r.box, e, wide);
      else if (r) unlive(r.box);
    }
    hand = null;
    if (!t || !reg) {
      e.detach();
      attached = null;
      return;
    }
    const arrive = Boolean(prev) && wide && !o.reduced && entering !== "fast";
    attached = t;
    hand = makeHand?.() ?? null;
    e.attach(reg.box, reg.cfg, { arrive, from }).then(
      (ok) => {
        if (ok && attached === t && engine === e) live(reg.box);
      },
      () => fail(),
    );
  }

  /** A desktop stage coming in under the sweep shows its canvas at once,
   * with no fade over the poster, so the canvas waits two frames first: its
   * first frame is then already in the compositor's layer when it is shown,
   * and its pins (placed only on a live box) never point at an empty field
   * while the GPU catches up (round-5 review R4). The poster, its screen
   * warmed by Index, is what the sweep uncovers until then. */
  function live(box: HTMLElement) {
    if (!(wideNow() && box.closest("[data-entering]"))) return liveNow(box);
    const e = engine;
    const id = attached;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        // still the sweep's, even if the line has reached the bottom by now
        if (engine === e && attached === id && id && front.regs.get(id)?.box === box) liveNow(box, true);
      }),
    );
  }

  function liveNow(box: HTMLElement, sweptIn = false) {
    const cv = engine?.canvas;
    const wide = wideNow();
    // a desktop stage coming in under the sweep is shown by the sweep; a
    // phone box's first handoff is its scan line
    const swept = sweptIn || (wide && Boolean(box.closest("[data-entering]")));
    const scan = !wide && !o.reduced && !scanned.has(box) && !box.hasAttribute("data-gl-still");
    if (cv && (swept || scan)) cv.style.transition = "none";
    box.setAttribute("data-gl-live", "");
    if (cv && (swept || scan)) {
      void getComputedStyle(cv).opacity; // settle the style before the transition is back
      cv.style.transition = "";
    }
    window.clearTimeout(flatTimer);
    // A still left from an earlier visit sits over the canvas while it fades
    // in (it is later in the box), and goes once the fade is done.
    const flat = () => {
      if (!box.hasAttribute("data-gl-live")) return;
      box.setAttribute("data-gl-flat", "");
      dropStill(box);
    };
    if (scan && cv) {
      scanned.add(box);
      scanIn(box, cv);
      flatTimer = window.setTimeout(flat, SCAN_MS);
    } else if (o.reduced || swept) flat();
    else flatTimer = window.setTimeout(flat, FADE_MS);
  }

  /** The phone's poster-to-live handoff: the canvas uncovers top-down under
   * a 2 px line in the stage's own scan color (--sc, _data/index.ts). */
  function scanIn(box: HTMLElement, cv: HTMLCanvasElement) {
    const opts: KeyframeAnimationOptions = { duration: SCAN_MS, easing: "ease-out" };
    cv.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], opts);
    const line = document.createElement("div");
    line.setAttribute("aria-hidden", "true");
    line.style.cssText = "position:absolute;left:0;right:0;top:0;height:2px;z-index:2;pointer-events:none;background:var(--sc,var(--i))";
    box.append(line);
    const h = cv.clientHeight;
    const a = line.animate([{ transform: "translateY(-2px)" }, { transform: `translateY(${h - 2}px)` }], opts);
    const gone = () => line.remove();
    a.finished.then(gone, gone);
  }

  function unlive(box: HTMLElement) {
    dropStill(box);
    box.removeAttribute("data-gl-live");
    box.removeAttribute("data-gl-flat");
  }

  /** The canvas leaves this box: a copy of its last frame stays in its place
   * (data-gl-still), and the poster stays hidden under it (data-gl-flat).
   * Under a desktop sweep the box stays data-gl-live too, so its pins keep
   * their places beside the drawn things until the sweep is done. */
  function still(box: HTMLElement, e: Engine, keepLive = false) {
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
    if (!keepLive) box.removeAttribute("data-gl-live");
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
    // the grab's math, its own small chunk (spec-final 5: hands.ts)
    if (!o.reduced && !makeHand)
      import("./hands").then(
        (m) => {
          makeHand = m.createHand;
          if (attached) hand ??= makeHand();
        },
        () => {},
      );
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
    // show.ts moves the canvas between boxes; a thumb on it still scrolls
    e.canvas.style.touchAction = "pan-y pinch-zoom";
    return e;
  }

  // ---- what each box passes on

  const hover = (id: SceneId, x: number, y: number) => (attached === id ? (engine?.hover(x, y) ?? null) : null);
  const pick = (id: SceneId, x: number, y: number) => (attached === id ? (engine?.pick(x, y) ?? null) : null);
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

  const DEBUG = typeof location !== "undefined" && /[?&]debug\b/.test(location.search);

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
      if (f.hit) hits.set(id, f.hit);
      if ((f.state ?? null) !== box.getAttribute("data-gl-state")) {
        if (f.state) box.setAttribute("data-gl-state", f.state);
        else box.removeAttribute("data-gl-state");
      }
      // ?debug: the frame's pins and tap rects, for the checks (exp-3d-check 13g)
      if (DEBUG) box.dataset.glDebug = JSON.stringify({ pins: f.pins, taps: f.taps });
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
      cursor();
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
    const under = side ? [...side.querySelectorAll<HTMLElement>(":scope > :is([data-k], [data-act], [data-pushpad])")] : [];
    /** How far right the steps' notes and buttons reach, and how tall the tallest
     * step's are, measured with every step's shown. */
    const noteRoom = (): [number, number] => {
      if (!side?.querySelector("[data-k]")) return [0, 0];
      let wide = 0;
      const tall: Record<string, number> = {};
      for (const el of under) {
        el.style.display = "grid";
        const k = el.dataset.k ?? el.dataset.act ?? el.dataset.pushpad!;
        tall[k] = (tall[k] ?? 0) + el.offsetHeight + 8;
        wide = Math.max(wide, el.getBoundingClientRect().right);
        el.style.display = "";
      }
      return [wide, Math.max(60, ...Object.values(tall))];
    };
    let keepKey = "";
    const keep = () => {
      const el = inset ?? (wide.matches ? steps : null);
      const b = box.getBoundingClientRect();
      const r = el?.getBoundingClientRect();
      const [right, tall] = el && el === steps ? noteRoom() : [0, 0];
      const v =
        !r || r.width < 2
          ? [0, 0, 0, 0]
          : [r.left - b.left, r.top - b.top, Math.max(r.width, right - r.left), r.height + tall].map(Math.round);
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

    // The pointer over the stage (desktop) only names and points: hover is
    // free (spec-final 3.2.8), so nothing here asks the scene for a frame.
    let raf = 0;
    let hx = 0;
    let hy = 0;
    // over the sidewalk's land, where a click checks a spot
    let overLand = false;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = box.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      hx = e.clientX - r.left;
      hy = e.clientY - r.top;
      // the stand-in player takes a click
      const over = onTap(hx, hy);
      if (over !== overTap && stage) {
        overTap = over;
        stage.style.cursor = over ? "pointer" : "";
        cursor();
      }
      // the sidewalk readout: one raycast a frame at most; every spot on
      // the tile can be checked
      if (readout && !raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          const on = box.hasAttribute("data-gl-live");
          const t = on ? hover(id, hx, hy) : null;
          if (readout.textContent !== (t ?? "")) readout.textContent = t ?? "";
          overLand = on && Boolean(t || pick(id, hx, hy));
          cursor();
        });
    };
    const onLeave = () => {
      if (overTap && stage) stage.style.cursor = "";
      overTap = false;
      overLand = false;
      cancelAnimationFrame(raf);
      raf = 0;
      if (readout) readout.textContent = "";
      cursor();
    };
    stage?.addEventListener("pointermove", onMove);
    stage?.addEventListener("pointerleave", onLeave);

    // ---- the grab (spec-final 3.3)
    let g: { id: number; x0: number; y0: number; on: boolean; touch: boolean } | null = null;
    // posters don't lie: grab only once the box is live
    function cursor() {
      const live = box.hasAttribute("data-gl-live") && !o.reduced;
      box.style.cursor = g?.on ? "grabbing" : overTap || overLand ? "pointer" : live ? "grab" : "";
    }
    // the controls in the box keep their own presses
    const OWN = "button, input, label, select, textarea, summary, details, [data-side]";
    const onGrabDown = (e: PointerEvent) => {
      if (e.defaultPrevented || g || o.reduced || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (attached !== id || !engine || !box.hasAttribute("data-gl-live")) return;
      const t = e.target as Element;
      if (t.closest(OWN) || inset?.parentElement?.contains(t)) return;
      g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, touch: e.pointerType === "touch" };
    };
    const onGrabMove = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x0;
      const dy = e.clientY - g.y0;
      if (!g.on) {
        if (Math.hypot(dx, dy) < GRAB_PX) return;
        // a thumb going up or down is the page's scroll (pan-y)
        if (g.touch && Math.abs(dy) > Math.abs(dx)) {
          g = null;
          return;
        }
        hand ??= makeHand?.() ?? null;
        if (!hand || attached !== id) {
          g = null;
          return;
        }
        g.on = true;
        engine?.hand(null); // caught where it is, mid-settle too
        hand.press();
        try {
          box.setPointerCapture(e.pointerId);
        } catch {}
        window.getSelection()?.removeAllRanges();
        box.style.userSelect = "none";
        cursor();
      }
      if (!hand || attached !== id) return;
      const [nx, ny] = hand.drag(dx, g.touch ? 0 : dy, e.timeStamp);
      engine?.point(nx, ny);
    };
    const onGrabUp = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.id) return;
      const was = g.on;
      g = null;
      if (!was) return;
      box.style.userSelect = "";
      cursor();
      const h = hand;
      if (h && attached === id) {
        h.release(e.timeStamp);
        engine?.hand((dt) => h.step(dt));
      }
      // the press was a grab: its click selects nothing
      if (e.type === "pointerup") {
        const kill = (c: MouseEvent) => {
          c.preventDefault();
          c.stopImmediatePropagation();
        };
        window.addEventListener("click", kill, { capture: true, once: true });
        window.setTimeout(() => window.removeEventListener("click", kill, { capture: true }), 0);
      }
    };
    // a link's or a picture's own drag would end the grab
    const onDragStart = (e: DragEvent) => {
      if (box.hasAttribute("data-gl-live")) e.preventDefault();
    };
    box.style.touchAction = "pan-y pinch-zoom";
    box.addEventListener("pointerdown", onGrabDown);
    box.addEventListener("pointermove", onGrabMove);
    box.addEventListener("dragstart", onDragStart);
    for (const t of ["pointerup", "pointercancel"] as const) box.addEventListener(t, onGrabUp);

    // the radios work without any of this; the scene only follows them
    const onChange = (e: Event) => {
      const k = radios.indexOf(e.target as HTMLInputElement);
      if (k >= 0) engine?.step(id, k);
    };
    box.addEventListener("change", onChange);

    // A step's action (StepAct): the scene plays it (pickle-ai's selection),
    // then the button moves the page on. Not taken without a live scene.
    const actBtn = box.querySelector<HTMLButtonElement>("button[data-act]");
    // healthar's push step (PushPad): the chest is pressed, not clicked
    const pushBtn = box.querySelector<HTMLButtonElement>("button[data-push]");
    const pushing = () => Boolean(pushBtn?.offsetWidth);
    let overTap = false;
    const onTap = (x: number, y: number) =>
      Boolean(
        (actBtn?.offsetWidth || pushing()) &&
          box.hasAttribute("data-gl-live") &&
          lastF?.taps?.some((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h),
      );
    const onAct = (e: Event) => {
      const { detail } = e as CustomEvent<ActDetail>;
      if (attached !== id || !engine || !box.hasAttribute("data-gl-live")) return;
      e.preventDefault();
      // false: the visitor left the step during the hold, so stay put;
      // "more": the step has a second action (vizweight's 45 degree capture)
      engine.act(id).then((r) => (r === "more" ? detail.more() : r && detail.done()), detail.done);
    };
    // a click on the player, on the court or the phone's screen, before the
    // screen's link (the lift) can take it
    const onClick = (e: MouseEvent) => {
      const r = box.getBoundingClientRect();
      if (!onTap(e.clientX - r.left, e.clientY - r.top)) return;
      e.preventDefault();
      e.stopPropagation();
      // on push the press was taken on pointerdown (onDown)
      if (!pushing()) actBtn?.click();
    };
    box.addEventListener("exp-act", onAct);
    stage?.addEventListener("click", onClick, true);

    // A press (PushPad's exp-press, from its button or the chest below)
    // sinks the scene's chest while the box is live.
    const onPress = (e: Event) => {
      if (attached === id && box.hasAttribute("data-gl-live")) engine?.press(id, (e as CustomEvent<{ down: boolean }>).detail.down);
    };
    // A pointer down on the 3d chest on the push step is a press: sent as
    // the push button's own, held until the pointer lets go.
    let held: number | null = null;
    const sendPress = (down: boolean) =>
      pushBtn?.dispatchEvent(new CustomEvent("exp-press", { bubbles: true, detail: { down } }));
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || !pushing()) return;
      const r = box.getBoundingClientRect();
      if (!onTap(e.clientX - r.left, e.clientY - r.top)) return;
      e.preventDefault();
      held = e.pointerId;
      stage?.setPointerCapture(e.pointerId);
      sendPress(true);
    };
    const onUp = (e: PointerEvent) => {
      if (held !== e.pointerId) return;
      held = null;
      sendPress(false);
    };
    box.addEventListener("exp-press", onPress);
    stage?.addEventListener("pointerdown", onDown, true);

    // sidewalk: a click on the live tile checks that spot, or that cart if
    // it is on one's pin (not the end of a drag, not on the inset)
    let down: [number, number] | null = null;
    const onSpotDown = (e: PointerEvent) => {
      down = [e.clientX, e.clientY];
    };
    const onSpotClick = (e: MouseEvent) => {
      const t = e.target as Element;
      if (attached !== id || !engine || !box.hasAttribute("data-gl-live") || inset?.parentElement?.contains(t)) return;
      if (t.closest("a, button, input, label, details") || (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6)) return;
      const r = box.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const k = lastF?.taps?.findIndex((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) ?? -1;
      const at = k >= 0 ? null : engine.pick(x, y);
      if (k < 0 && !at) return;
      box.dispatchEvent(new CustomEvent("exp-spot", { bubbles: true, detail: k >= 0 ? { vendor: k } : at }));
    };
    // SpotCheck's answer: the scene dives and sweeps, then the card shows
    const onSpotShow = (e: Event) => {
      const { detail } = e as CustomEvent<(SpotShow & { done(): void }) | null>;
      if (!detail) {
        engine?.spot(id, null);
        return;
      }
      if (attached !== id || !engine || !box.hasAttribute("data-gl-live")) return;
      e.preventDefault();
      engine.spot(id, detail).then((ok) => ok && detail.done(), detail.done);
    };
    if (rowsG) {
      box.addEventListener("pointerdown", onSpotDown);
      box.addEventListener("click", onSpotClick);
      box.addEventListener("exp-spot-show", onSpotShow);
    }
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"] as const) stage?.addEventListener(t, onUp);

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
      box.removeEventListener("exp-press", onPress);
      stage?.removeEventListener("pointerdown", onDown, true);
      box.removeEventListener("pointerdown", onSpotDown);
      box.removeEventListener("click", onSpotClick);
      box.removeEventListener("exp-spot-show", onSpotShow);
      box.removeEventListener("pointerdown", onGrabDown);
      box.removeEventListener("pointermove", onGrabMove);
      box.removeEventListener("dragstart", onDragStart);
      for (const t of ["pointerup", "pointercancel"] as const) box.removeEventListener(t, onGrabUp);
      box.style.touchAction = "";
      box.style.userSelect = "";
      box.style.cursor = "";
      for (const t of ["pointerup", "pointercancel", "lostpointercapture"] as const) stage?.removeEventListener(t, onUp);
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

  // Index's sweep is done: the stage it swept away lets go of its still
  const onSwept = () => {
    if (!wideNow()) return;
    for (const r of front.regs.values())
      if (r.id !== attached && r.box.hasAttribute("data-gl-still") && !r.box.closest("[data-leaving]")) unlive(r.box);
  };
  document.addEventListener("exp-swept", onSwept);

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
    document.removeEventListener("exp-swept", onSwept);
    mq.removeEventListener("change", onMq);
    fine.removeEventListener("change", onFine);
    window.clearTimeout(flatTimer);
    // dispose() force-loses the context and removes the canvas; the next
    // run (StrictMode runs effects twice) makes a new canvas
    drop();
  };
}
