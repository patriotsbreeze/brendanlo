/* The words slide behind nothing: near the names at the top and the buttons
 * at the foot (on a phone, near the picture) they fade into the ground. Only
 * a block that is crossing an edge right now carries a mask. */

const SOFT = 26;

export function veil(root: HTMLElement, canvas: HTMLElement, narrow: boolean) {
  const blocks = [...root.querySelectorAll<HTMLElement>("[data-words]")];
  const had = blocks.map(() => "");
  const put = (i: number, m: string) => {
    if (had[i] === m) return;
    had[i] = m;
    blocks[i].style.maskImage = m;
  };
  // his name stands over the first words: they go before they reach it
  const first = blocks[0].firstElementChild as HTMLElement;
  return {
    update() {
      const vh = window.innerHeight;
      const y = window.scrollY;
      const top = narrow ? canvas.clientHeight - 14 : 70;
      const foot = narrow ? vh : vh - 76;
      blocks.forEach((b, i) => {
        const r = b.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh || (i ? r.top >= top && r.bottom <= foot : y < 2)) return put(i, "");
        const edge = i ? top : first.getBoundingClientRect().top + y - SOFT - 6;
        const a = Math.round(edge - r.top);
        const z = Math.round((i ? foot : vh + 99) - r.top);
        put(i, `linear-gradient(transparent ${a}px, #000 ${a + SOFT}px, #000 ${z - SOFT}px, transparent ${z}px)`);
      });
    },
    clear: () => blocks.forEach((_, i) => put(i, "")),
  };
}
