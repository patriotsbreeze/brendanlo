import { call } from "../(zetamath)/zetamath/_server/db.ts";

/* What the public pages say. The home page's words are below; once they have been
 * changed on the site (by the owner's agent, over MCP) the database has them
 * instead, under tab "site" of zetamath.owner_edits. The same goes for pages made
 * there, which are at /p/<name>. Only words: how a page looks stays in the repo.
 *
 * Anyone can read these pages, so nothing here is private, and nothing in them can
 * run: text is shown as text, and a link is [words](https://...) and no more. */

export type Point = string | { text: string; points: string[] };
export type Section = { title: string; text?: string; points?: Point[] };
export type SitePage = {
  /** The heading. */
  name: string;
  /** Beside the heading, on the right. */
  aside?: string;
  /** For search engines and link previews. */
  description?: string;
  links?: { text: string; url: string }[];
  intro?: string;
  sections: Section[];
};

export const HOME: SitePage = {
  name: "brendan lo",
  aside: "chicago, il",
  description: "brendan lo — 18, cs + math at uchicago. ai/ml (sometimes bio) research, hackathons, and building things.",
  links: [
    { text: "resume", url: "/exp/brendan-lo-resume.pdf" },
    { text: "linkedin", url: "https://www.linkedin.com/in/brendan-lo-8b0b80247/" },
    { text: "github", url: "https://github.com/patriotsbreeze" },
    { text: "beli", url: "https://beliapp.co/app/brendanlo" },
  ],
  intro:
    "hi, i'm brendan lo, 18, cs + math @ uchicago. i enjoy ai/ml research, hanging out with my friends, and building really cool things.",
  sections: [
    {
      title: "highlights & accomplishments",
      text: "3x icml, yc sus ’26, eagle scout, 2nd @ nyc hackathon, 1x journal of cell biology paper, frc robotics world’s engineering inspiration award, and a bunch of projects totalling 10k users.",
    },
    {
      title: "my takes",
      points: [
        "philosophy is important; but uncontrolled philosophical thinking -> arrogance.",
        "distribution is the most important thing not at scale; but the product is the most important thing at scale.",
        {
          text: "agi will be reached when we are able to make something capable of all human senses.",
          points: [
            "for ex, neural networks and CoT reasoning are partially based on how the brain works.",
            "world models, better synthetic data generation (digital twins or better?), llms, and some new architecture (still unknown) will get us there.",
          ],
        },
        {
          text: "frontend is more important than ever. true, human originality and art is vital to ui/ux.",
          points: [
            "llm’s will keep improving, but not to the point of understanding ai slop. all the frontier models will produce new and newer outputs, which will eventually develop a consensus of ai slop.",
          ],
        },
        {
          text: "full-stack is even more important now than ever with ai coding.",
          points: [
            "swe’s won’t be replaced by ai; instead, they will be expected to get more work done. more code gets written, so more of the job becomes architecting it, reviewing it, and knowing why it breaks.",
            "there’s a massive backlog of ideas from people that finally gets built by an ai-pilled engineer.",
            "security matters more than effort now. when code is cheap to write, the scarce thing isn’t how hard you worked on it — it’s whether anyone checked what it exposes.",
            "it’s just like the compiler. people called the compiler cheating, and talked about how they preferred assembly. then they called python inefficient. and so on…",
          ],
        },
      ],
    },
  ],
};

/** A page's name in its address: /p/<name>. */
export const PAGE_NAME = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

/** The page with that name, or null if there is none. Throws if it can't be read,
 * so a page already made is kept as it was. */
export async function sitePage(name: string): Promise<SitePage | null> {
  if (!PAGE_NAME.test(name)) return null;
  const { page } = await call<{ page: unknown }>("site_page", { p_page: name });
  if (page === null) return null;
  const read = readPage(page);
  if (read.ok) return read.page;
  console.error(`site page ${name}: ${read.why}`);
  return null;
}

// ----------------------------------------------------------------- checking

/** Where a link may go: another site, an email, a file or page here. */
export const linkOk = (url: string) =>
  url.length <= 500 && !/[\s<>"\\]/.test(url) && (/^https:\/\/[^/]/.test(url) || /^mailto:[^@]+@[^@]+$/.test(url) || /^\/(?!\/)/.test(url));

export type Bit = string | { text: string; url: string };

/** Where a link typed in text goes: up to its closing bracket, past any pair inside
 * the address, as Wikipedia's have. */
export const LINK_TO = String.raw`\]\(((?:[^()\s]|\([^()\s]{0,500}\)){1,500})\)`;
const LINK = new RegExp(String.raw`\[([^\][]{1,200})${LINK_TO}`, "g");

/** Text split at its [words](url) links. One that may not be a link stays as typed. */
export function bits(text: string): Bit[] {
  const out: Bit[] = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    if (!linkOk(m[2])) continue;
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push({ text: m[1], url: m[2] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A page from whatever was sent, or what is wrong with it. */
export function readPage(v: unknown): { ok: true; page: SitePage } | { ok: false; why: string } {
  const bad: string[] = [];
  const known = (o: Record<string, unknown>, keys: string[], where: string) => {
    for (const k of Object.keys(o)) if (!keys.includes(k)) bad.push(`${where} has no "${k}" (it has ${keys.join(", ")})`);
  };
  const words = (x: unknown, where: string, max: number, needed = false): string | undefined => {
    if (x === undefined || x === null || (typeof x === "string" && x.trim() === "")) {
      if (needed) bad.push(`${where} is missing`);
      return undefined;
    }
    if (typeof x !== "string" || !x.isWellFormed() || x.includes("\0")) bad.push(`${where} should be text`);
    else if (x.length > max) bad.push(`${where} is over ${max} characters`);
    else return x.trim();
    return undefined;
  };
  const some = (x: unknown, where: string, max: number): unknown[] => {
    if (x === undefined || x === null) return [];
    if (!Array.isArray(x)) bad.push(`${where} should be a list`);
    else if (x.length > max) bad.push(`${where} has more than ${max}`);
    else return x;
    return [];
  };

  if (!isObject(v)) return { ok: false, why: "a page is an object: {name, sections, ...}" };
  known(v, ["name", "aside", "description", "links", "intro", "sections"], "the page");
  const page: SitePage = { name: words(v.name, "name", 80, true) ?? "", sections: [] };
  const aside = words(v.aside, "aside", 80);
  const description = words(v.description, "description", 300);
  const intro = words(v.intro, "intro", 2000);
  if (aside) page.aside = aside;
  if (description) page.description = description;
  if (intro) page.intro = intro;
  const links = some(v.links, "links", 12).flatMap((l, i) => {
    if (!isObject(l)) return bad.push(`links ${i + 1} should be {text, url}`), [];
    known(l, ["text", "url"], `links ${i + 1}`);
    const text = words(l.text, `links ${i + 1} text`, 60, true);
    const url = words(l.url, `links ${i + 1} url`, 500, true);
    if (url && !linkOk(url)) bad.push(`links ${i + 1} url should start with https://, mailto: or /`);
    return text && url ? [{ text, url }] : [];
  });
  if (links.length > 0) page.links = links;
  page.sections = some(v.sections, "sections", 30).flatMap((s, i) => {
    const where = `section ${i + 1}`;
    if (!isObject(s)) return bad.push(`${where} should be {title, text, points}`), [];
    known(s, ["title", "text", "points"], where);
    const out: Section = { title: words(s.title, `${where} title`, 120, true) ?? "" };
    const text = words(s.text, `${where} text`, 6000);
    if (text) out.text = text;
    const points = some(s.points, `${where} points`, 60).flatMap((p, j): Point[] => {
      const here = `${where} point ${j + 1}`;
      if (!isObject(p)) return [words(p, here, 2000, true) ?? ""];
      known(p, ["text", "points"], here);
      const inner = some(p.points, `${here} points`, 30).map((q, k) => words(q, `${here}.${k + 1}`, 2000, true) ?? "");
      const own = words(p.text, `${here} text`, 2000, true) ?? "";
      return [inner.length > 0 ? { text: own, points: inner } : own];
    });
    if (points.length > 0) out.points = points;
    return [out];
  });
  return bad.length > 0 ? { ok: false, why: bad.slice(0, 8).join("; ") } : { ok: true, page };
}
