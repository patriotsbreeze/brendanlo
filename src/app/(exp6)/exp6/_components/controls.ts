import { STORY_IDS, type StoryId } from "../../../_worlds/ids";
import type { RibbonWorld } from "../_scene/scene";
import type { StopId, Tell } from "../_scene/types";
import { waveAt } from "./wave";

/* Joins the page to the ribbon. The words are the server's markup and stay
 * where they are; this only says which of them are showing, by attributes:
 *
 *   data-on       on the stop whose words are up
 *   data-open     on the story whose sheet is off the ribbon
 *   data-opened   on the root while there is one
 *
 * Every press is a real button or link, caught here once. */

const isStory = (id: string): id is StoryId => (STORY_IDS as readonly string[]).includes(id);
/** A link's name for a stretch, and the stop it means. */
const stopFor = (id: string) => (id === "smaller" ? "smaller-0" : id === "takes" ? "take-0" : id);
const stretchOf = (stop: string) => (stop.startsWith("smaller-") ? "smaller" : stop.startsWith("take-") ? "takes" : stop);

export function connect(el: HTMLElement, world: () => RibbonWorld | null) {
  let opened: StoryId | null = null;
  let back: HTMLElement | null = null; // what to give the focus back to
  let live = false;
  let left: string | undefined; // where we were when the scene went, to be made again
  const q = (s: string) => el.querySelector<HTMLElement>(s);

  /** While a sheet is up the rest of the page is out of reach of the tab key. */
  const alone = (id: StoryId | null) => el.querySelectorAll<HTMLElement>("[data-stop], nav").forEach((s) => (s.inert = Boolean(id) && s.id !== id));

  /** Put a story's sheet up, or (null) let it fly back. */
  function show(id: StoryId | null, sheet = 0) {
    const w = world();
    if (!w) return;
    const was = opened;
    if (was && was !== id) {
      const s = q(`#${was}`);
      s?.removeAttribute("data-open");
      s?.querySelector("[data-open-story]")?.setAttribute("aria-expanded", "false");
    }
    opened = id;
    el.toggleAttribute("data-opened", Boolean(id));
    document.documentElement.toggleAttribute("data-held", Boolean(id));
    alone(id);
    if (!id) {
      w.close();
      if (was) (back ?? q(`[data-open-story="${was}"]`))?.focus({ preventScroll: true });
      back = null;
      return;
    }
    const s = q(`#${id}`)!;
    s.setAttribute("data-open", "");
    s.querySelector("[data-open-story]")?.setAttribute("aria-expanded", "true");
    const tabs = [...s.querySelectorAll<HTMLButtonElement>("[data-sheet]")];
    const n = Math.min(Math.max(0, sheet), Math.max(0, tabs.length - 1));
    tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
    s.dataset.n = String(n);
    const alt = s.querySelector<HTMLElement>("[data-alt]");
    if (alt) alt.textContent = n > 0 ? (alt.dataset[`a${n}`] ?? "") : "";
    w.go(id);
    w.open(id, n);
    if (was !== id) {
      s.querySelector("[data-words]")?.scrollTo(0, 0);
      s.querySelector<HTMLElement>("[data-more]")?.focus({ preventScroll: true });
    }
  }
  // a story being open is a place in the history: Back lets it go
  function open(id: StoryId, sheet = 0) {
    if (!opened) history.pushState({ ribbon: 1 }, "", `#${id}`);
    else if (opened !== id) history.replaceState(history.state, "", `#${id}`);
    show(id, sheet);
  }
  function close() {
    if (!opened) return;
    if ((history.state as { ribbon?: number } | null)?.ribbon) history.back();
    else {
      history.replaceState(null, "", location.pathname + location.search);
      show(null);
    }
  }
  /** The address says where to be. now: without the ride there. */
  function read(now: boolean) {
    const w = world();
    if (!w) return;
    const id = decodeURIComponent(location.hash.slice(1));
    if (isStory(id)) {
      if (now) w.go(id, true);
      show(id);
    } else {
      if (opened) show(null);
      if (id && now) w.go(stopFor(id), true);
    }
  }

  const tell: Tell = {
    at(id) {
      el.querySelectorAll("[data-stop][data-on]").forEach((s) => s.getAttribute("data-stop") !== id && s.removeAttribute("data-on"));
      if (!id) return;
      q(`[data-stop="${id}"]`)?.setAttribute("data-on", "");
      const part = stretchOf(id);
      const link = q(`nav [data-go="${part}"]`);
      const here = q("[data-here]");
      if (link && here) here.textContent = link.dataset.name ?? "";
      el.querySelectorAll("nav [data-go][aria-current]").forEach((a) => a !== link && a.removeAttribute("aria-current"));
      link?.setAttribute("aria-current", "true");
    },
    along(stop, part) {
      const b = q("[data-buckle]");
      if (!b) return;
      void stop;
      const i = Math.min(el.querySelectorAll("nav [data-go]").length - 1, Math.floor(part));
      b.style.setProperty("--x", part.toFixed(3));
      b.style.setProperty("--y", (waveAt(i, part - i + 0.5) / 32).toFixed(3));
    },
    field(id) {
      const s = q(`#${id}`);
      if (!s) return;
      for (const v of ["--field", "--ink", "--front", "--print", "--shade"]) el.style.setProperty(v, s.style.getPropertyValue(v));
      document.body.style.background = s.style.getPropertyValue("--field");
    },
    want: open,
    play(story, name, value) {
      const s = q(`#${story}`);
      if (!s) return;
      s.querySelectorAll<HTMLElement>(`[data-show="${name}"]`).forEach((e) => (e.textContent = String(value)));
      s.querySelectorAll<HTMLInputElement>(`input[data-play="${name}"]`).forEach((e) => Number(e.value) !== Number(value) && (e.value = String(value)));
      s.querySelector("[data-play-of]")?.setAttribute(`data-${name}`, String(value));
    },
    follow(id) {
      q(id === "end" ? '#end a[href^="mailto"]' : `[data-stop="${id}"] a[href]`)?.click();
    },
  };

  const click = (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    const w = world();
    if (!live || !w) return;
    const go = t.closest<HTMLElement>("[data-go]");
    if (go && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      if (opened) close();
      return w.go(stopFor(go.dataset.go!));
    }
    const o = t.closest<HTMLElement>("[data-open-story]");
    if (o) {
      back = o;
      return open(o.dataset.openStory as StoryId);
    }
    if (t.closest("[data-close]")) return close();
    const sound = t.closest<HTMLElement>("[data-sound]");
    if (sound) {
      const is = sound.querySelector("[data-sound-is]")!;
      const on = is.textContent === "off";
      is.textContent = on ? "on" : "off";
      return w.sound(on);
    }
    const sheet = t.closest<HTMLElement>("[data-sheet]");
    if (sheet && opened) return show(opened, Number(sheet.dataset.sheet));
    const play = t.closest<HTMLElement>("button[data-play]");
    if (play) w.set(play.dataset.play!, play.dataset.value ?? "");
  };
  const input = (e: Event) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.play) world()?.set(t.dataset.play, t.type === "range" ? Number(t.value) : t.value);
  };
  const key = (e: KeyboardEvent) => {
    const w = world();
    if (!live || !w) return;
    if (e.key === "Escape") return close();
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea")) return;
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    if (!opened) return w.next(step);
    const s = q(`#${opened}`)!;
    const n = s.querySelectorAll("[data-sheet]").length;
    if (n) show(opened, (Number(s.dataset.n ?? 0) + step + n) % n);
  };
  // tabbing into words that are not up yet pulls the ribbon to them
  const focus = (e: FocusEvent) => {
    const t = e.target as HTMLElement;
    const s = t.closest<HTMLElement>("[data-stop]");
    if (live && s && !opened && !s.hasAttribute("data-on") && t.matches(":focus-visible")) world()?.go(s.dataset.stop as StopId);
  };
  // any press ends the opening
  const skip = () => {
    el.setAttribute("data-skip", "");
    world()?.skip();
  };
  const pop = () => live && read(false);

  el.addEventListener("click", click);
  el.addEventListener("input", input);
  el.addEventListener("focusin", focus);
  el.addEventListener("pointerdown", skip);
  window.addEventListener("keydown", skip);
  window.addEventListener("keydown", key);
  window.addEventListener("popstate", pop);

  return {
    tell,
    /** The scene is up, or it is gone. */
    live(on: boolean) {
      live = on;
      if (on) {
        if (left && !location.hash) world()?.go(left as StopId, true);
        return read(true);
      }
      left = q("[data-stop][data-on]")?.dataset.stop ?? left;
      document.documentElement.removeAttribute("data-held");
      el.removeAttribute("data-opened");
      alone(null);
      el.querySelectorAll("[data-open]").forEach((s) => s.removeAttribute("data-open"));
      opened = null;
    },
    dispose() {
      this.live(false);
      el.removeEventListener("click", click);
      el.removeEventListener("input", input);
      el.removeEventListener("focusin", focus);
      el.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("keydown", key);
      window.removeEventListener("popstate", pop);
    },
  };
}
export type Controls = ReturnType<typeof connect>;
