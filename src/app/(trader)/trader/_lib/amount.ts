// -------------------------------------------------------------------- input

/** A bound as typed: "1.2k", "3e5", "1,200", "$4m", "2.5 × 10^6", "45%",
 * "1/3", "12 1/2", and with the question's unit after it ("12 years", "40 mg").
 * A percent is a share (45% -> 0.45) unless the question is itself in %.
 * null if it is not a number. */
export function parseAmount(text: string, unit?: string): number | null {
  // A mixed number first: with its space gone, "12 1/2" would read as 121/2.
  const plain = text.replace(
    /(^|[^\d./])(\d{1,3}(?:[\s,_]\d{3})+|\d+)\s+([1-9]\d*)\s*\/\s*(\d+)(?![\d./])/,
    (_, before, w, n, d) => `${before}${Number(w.replace(/[\s,_]/g, "")) + Number(n) / Number(d)}`,
  );
  // One that is not plain ("2.5 1/2", "1 200 000/3") would still run together.
  if (/\d\s+\d[\d.,]*\s*\//.test(plain)) return null;
  // Commas only where they group thousands: "12,5" may mean 12.5, never 125.
  if (plain.replace(/\s/g, "").replace(/(^|[^\d.,])\d{1,3}(,\d{3})+(?![\d,])/g, "$1").includes(",")) return null;
  let s = plain
    .trim()
    .toLowerCase()
    .replace(/[\s,_$≈~]/g, "")
    .replace(/−/g, "-")
    .replace(/[×x*]10\^/, "e")
    .replace(/^10\^/, "1e");
  // The unit word, if typed: "12years", "40mg", "1.2mseconds", "1year".
  const word = (unit ?? "").toLowerCase();
  if (/^[a-z]{2,}$/.test(word)) {
    for (const w of [word, word.replace(/s$/, "")]) {
      if (w.length >= 2 && s.endsWith(w) && s.length > w.length) {
        s = s.slice(0, -w.length);
        break;
      }
    }
  }
  if (!s) return null;
  const fraction = /^(\d+\.?\d*)\/(\d+\.?\d*)$/.exec(s);
  if (fraction) {
    const v = Number(fraction[1]) / Number(fraction[2]);
    return Number.isFinite(v) ? v : null;
  }
  let scale = 1;
  if (s.endsWith("%")) {
    s = s.slice(0, -1);
    if (unit !== "%") scale = 0.01;
  } else {
    const words: [RegExp, number][] = [
      [/(trillion|tn|t)$/, 1e12],
      [/(billion|bn|b)$/, 1e9],
      [/(million|mn|mil|m)$/, 1e6],
      [/(thousand|k)$/, 1e3],
    ];
    for (const [re, v] of words) {
      if (re.test(s)) {
        s = s.replace(re, "");
        scale = v;
        break;
      }
    }
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(s)) return null;
  const n = Number(s) * scale;
  return Number.isFinite(n) ? n : null;
}
