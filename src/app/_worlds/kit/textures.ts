import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Texture, VideoTexture } from "three";
import type { Stage } from "./stage";

/* Pictures, drawn canvases and clips as textures. */

const dress = <T extends Texture>(t: T, stage: Stage): T => {
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};

/** A picture, decoded off the main thread. top: row 0 is the picture's top,
 * which exp's makePhone().setScreen wants; three's own shapes want the other. */
export async function picture(stage: Stage, url: string, o: { top?: boolean } = {}): Promise<Texture> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const bmp = await createImageBitmap(await r.blob(), o.top ? {} : { imageOrientation: "flipY" });
  const t = new Texture(bmp);
  t.flipY = false;
  t.addEventListener("dispose", () => bmp.close());
  return dress(t, stage);
}

/** Something drawn with 2D canvas. draw is called now, and again by redraw(). */
export function drawn(stage: Stage, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g, w, h);
  const t = dress(new CanvasTexture(c), stage);
  return {
    texture: t,
    redraw(next: typeof draw = draw) {
      g.clearRect(0, 0, w, h);
      next(g, w, h);
      t.needsUpdate = true;
      stage.wake();
    },
  };
}

/** The family behind a next/font variable, loaded and ready to draw with. */
export async function font(root: HTMLElement, variable: string, weight: number | string = 400): Promise<string> {
  const family = getComputedStyle(root).getPropertyValue(variable).trim() || "sans-serif";
  await document.fonts.load(`${weight} 48px ${family}`).catch(() => {});
  return family;
}

/** A silent looping clip. play() only while it can be seen. */
export function clip(stage: Stage, src: string) {
  const v = document.createElement("video");
  Object.assign(v, { src, muted: true, loop: true, playsInline: true, preload: "auto" });
  const t = new VideoTexture(v);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  return {
    texture: t,
    video: v,
    play: () => void v.play().catch(() => {}),
    pause: () => v.pause(),
    dispose() {
      v.pause();
      v.removeAttribute("src");
      v.load();
      t.dispose();
    },
  };
}
