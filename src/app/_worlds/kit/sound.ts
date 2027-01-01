/* Small sounds made on the spot, so there is nothing to download. Off until
 * the visitor turns it on with a button on the page (which is also the press
 * a browser needs before it will play anything). */

export function makeSound() {
  let ctx: AudioContext | null = null;
  let out: GainNode | null = null;
  let on = false;
  const now = () => ctx!.currentTime;
  const env = (g: GainNode, peak: number, attack: number, fall: number, at: number) => {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + fall);
  };
  let noise: AudioBuffer | null = null;
  const hiss = () => {
    if (noise) return noise;
    noise = ctx!.createBuffer(1, ctx!.sampleRate, ctx!.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noise;
  };
  return {
    get on() {
      return on;
    },
    set(next: boolean) {
      on = next;
      if (on && !ctx) {
        ctx = new AudioContext();
        out = ctx.createGain();
        out.gain.value = 0.35;
        out.connect(ctx.destination);
      }
      void (on ? ctx?.resume() : ctx?.suspend());
    },
    /** Something solid being hit: wood near 300, glass near 1800. */
    knock(hz = 320, vel = 1, fall = 0.12) {
      if (!on || !ctx || !out) return;
      for (const [k, a] of [
        [1, 1],
        [2.76, 0.35],
        [5.4, 0.12],
      ]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = hz * k;
        env(g, 0.6 * a * Math.min(1, vel), 0.002, fall / k ** 0.4, now());
        o.connect(g).connect(out);
        o.start();
        o.stop(now() + fall + 0.1);
      }
    },
    /** A breath of filtered noise: a click when short, static when long. */
    puff(hz = 2500, vel = 0.5, fall = 0.04, q = 0.8) {
      if (!on || !ctx || !out) return;
      const s = ctx.createBufferSource();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      s.buffer = hiss();
      s.loop = true;
      f.type = "bandpass";
      f.frequency.value = hz;
      f.Q.value = q;
      env(g, vel, 0.002, fall, now());
      s.connect(f).connect(g).connect(out);
      s.start(0, Math.random() * 0.8);
      s.stop(now() + fall + 0.05);
    },
    dispose() {
      on = false;
      void ctx?.close();
      ctx = null;
    },
  };
}
