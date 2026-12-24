// Counts the words /exp shows, so the page can't drift back into explaining.
//
//   npm run build && npx next start -p 3100 &
//   node scripts/exp-words.mjs                 # or pass another base URL
//   node scripts/exp-words.mjs --dump          # also print every string
//
// Every stage is forced open, then each visible text node is counted. Left
// out: anything aria-hidden, .visually-hidden (the skip link isn't one; it
// sits off screen until focused, and counts), the inside of a closed
// <details> (its <summary> counts), <dialog>, <noscript>, and attributes
// (alt, aria-label). Each "sources" panel is counted on its
// own. Fails if the page is over 900 words or any sources panel over 35.
//
// Uses the Playwright that is already on the machine; it is not a dependency.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const dump = args.includes("--dump");
const base = args.find((a) => !a.startsWith("--")) ?? "http://localhost:3100";
const CAP = 900;
const SOURCES_CAP = 35;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${base}/exp`, { waitUntil: "networkidle" });
// Open every stage; take out what isn't shown to a sighted reader. A closed
// <details> and a closed <dialog> already render nothing past the summary.
await page.addStyleTag({
  content: `.stage, [data-stage] { display: grid !important; }
    [aria-hidden="true"], .visually-hidden, noscript { display: none !important; }`,
});

const result = await page.evaluate(() => {
  // A word is a run with a letter or digit in it, so a lone "." after a
  // link isn't one.
  const words = (t) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const text = document.body.innerText;
  const strings = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const sources = [...document.querySelectorAll("details")].map((d) => {
    const p = [...d.childNodes].filter((c) => c.nodeName !== "SUMMARY").map((c) => c.textContent).join(" ");
    return { stage: d.closest("[data-stage]")?.getAttribute("data-stage") ?? "?", words: words(p) };
  });
  return { total: words(text), strings, sources };
});
await browser.close();

if (dump) for (const s of result.strings) console.log(s);
const over = result.sources.filter((s) => s.words > SOURCES_CAP);
console.log(`visible words: ${result.total} (cap ${CAP})`);
for (const s of result.sources) console.log(`  sources, ${s.stage}: ${s.words} (cap ${SOURCES_CAP})`);
if (result.total > CAP || over.length) {
  console.error("over budget");
  process.exit(1);
}
