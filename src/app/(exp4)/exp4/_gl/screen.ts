import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from "three";
import type { Stage } from "../../../_worlds/kit/stage";
import type { Frame, Show } from "../_shows/types";

/* A canvas a show is drawn on, and the texture of it. */
export class Screen {
  canvas = document.createElement("canvas");
  texture: CanvasTexture;
  frame: Frame;
  private g: CanvasRenderingContext2D;
  private last = -1;
  private k = 1;

  constructor(
    stage: Stage,
    public show: Show,
    w: number,
    h: number,
  ) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.g = this.canvas.getContext("2d")!;
    this.texture = new CanvasTexture(this.canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.minFilter = LinearMipmapLinearFilter;
    this.texture.anisotropy = Math.min(4, stage.renderer.capabilities.getMaxAnisotropy());
    // every show is laid out on a 480 line picture, whatever it is drawn at
    this.k = h / 480;
    this.frame = { w: w / this.k, h: 480, free: { x: 24, y: 20, w: w / this.k - 48, h: 440 }, full: false, wide: true };
  }
  /** For the full view: the page's own size and what it keeps clear. */
  fit(w: number, h: number, ratio: number, free: Frame["free"]) {
    const W = Math.round(w * ratio);
    const H = Math.round(h * ratio);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
      // a texture's size is fixed once it is up: start it again
      this.texture.dispose();
    }
    this.k = ratio;
    this.frame = { w, h, free, full: true, wide: w / h > 1 };
  }
  paint(t: number) {
    const dt = this.last < 0 ? 0 : Math.min(0.12, Math.max(0, t - this.last));
    this.last = t;
    this.g.setTransform(this.k, 0, 0, this.k, 0, 0);
    this.show.draw(this.g, this.frame, t, dt);
    this.texture.needsUpdate = true;
  }
  dispose() {
    this.texture.dispose();
  }
}
