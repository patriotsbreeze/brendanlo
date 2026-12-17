// Prints /exp/resume to public/exp/brendan-lo-resume.pdf.
//
// The PDF is made from the page, never edited from an older PDF, so what the
// page leaves out (the GPA) is not hiding under a white box in the text layer.
//
//   npm run build && npx next start -p 3100 &
//   node scripts/exp-resume-pdf.mjs            # or pass another base URL
//
// Uses the Playwright that is already on the machine; it is not a dependency.
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const base = process.argv[2] ?? "http://localhost:3100";
const out = new URL("../public/exp/brendan-lo-resume.pdf", import.meta.url);

await mkdir(new URL(".", out), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${base}/exp/resume`, { waitUntil: "networkidle" });
await page.emulateMedia({ media: "print" });

// The one thing this file exists to guarantee, checked before anything is
// written.
const text = await page.evaluate(() => document.body.innerText);
// Generic on purpose, so the number itself never lands in the repo.
if (/\bGPA\b|grade point|\b[0-4]\.\d{1,2}\s*\/\s*4(\.0)?\b/i.test(text)) {
  await browser.close();
  console.error("the resume page mentions a GPA; not writing it out");
  process.exit(1);
}

await page.pdf({
  path: out.pathname,
  format: "Letter",
  printBackground: false,
  preferCSSPageSize: true,
  // A tagged PDF keeps headings and lists for screen readers and resume parsers.
  tagged: true,
});
await browser.close();
console.log(`wrote ${out.pathname}`);
