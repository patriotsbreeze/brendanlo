/* A smooth line through points that never turns back between them (Fritsch
 * and Carlson), so more scroll is always more time. */

export function monotone(xs: number[], ys: number[]) {
  const n = xs.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  const m = xs.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const k = (lo + hi) >> 1;
      if (xs[k] <= x) lo = k;
      else hi = k;
    }
    const h = xs[hi] - xs[lo] || 1e-6;
    const t = (x - xs[lo]) / h;
    const a = t * t * (3 - 2 * t);
    return ys[lo] * (1 - a) + ys[hi] * a + h * (t * (1 - t) * (1 - t) * m[lo] - t * t * (1 - t) * m[hi]);
  };
}
