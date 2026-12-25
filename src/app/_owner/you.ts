/* The research notes speak of the site's owner by name ("Brendan has Java; his
 * agent work fits"), but only the owner reads them, so they are shown as "you".
 * Sentence by sentence, so that a founder's "he" stays the founder's. */

const IRREGULAR: Record<string, string> = { is: "are", has: "have", was: "were", does: "do", goes: "go", isn: "aren", hasn: "haven", doesn: "don", wasn: "weren" };
const NOT_VERBS = new Set(["this", "plus", "across", "less", "as", "perhaps", "always", "previous", "its"]);
const BETWEEN = "also|only|now|still|already|currently|partly|never|just|both|\\w+ly";

function plural(verb: string): string {
  if (verb in IRREGULAR) return IRREGULAR[verb];
  if (NOT_VERBS.has(verb) || !verb.endsWith("s") || verb.endsWith("ss")) return verb;
  if (verb.endsWith("ies")) return `${verb.slice(0, -3)}y`;
  return /(ch|sh|x|ss|zz)es$/.test(verb) ? verb.slice(0, -2) : verb.slice(0, -1);
}

/** "he partly meets" to "you partly meet". */
function subject(who: string, s: string): string {
  return s
    .replace(new RegExp(`(?<![\\w'’-])(?:${who})['’]s (?=been|built|done|had|taken|published|shipped)`, "g"), "you've ")
    .replace(new RegExp(`(?<![\\w'’-])(?:${who})((?: (?:${BETWEEN}))*) ([a-z]+)`, "g"), (_, mid: string, verb: string) => `you${mid} ${plural(verb)}`)
    .replace(new RegExp(`(?<![\\w'’-])(?:${who})(?![\\w'’-])`, "g"), "you");
}

/** The second verb of the same "he": "you ship Swift and has an app". "is" and
 * "was" are left out, since "makes you stand out and is a lead" is right. */
const SECOND = "has|does|ships|writes|builds|documents|meets|clears|attends|knows|runs|lives|wants|needs|combines|uses|studies|takes|works|graduates|lacks|fits";
function secondVerbs(s: string): string {
  const again = new RegExp(`(\\b[Yy]ou\\b(?:[^.;:]|\\.\\d|: (?=[^.;:]*\\)))*?(?:,| and| but|, and|, but)(?: (?:${BETWEEN}))*) (${SECOND})\\b`);
  for (let i = 0; i < 6 && again.test(s); i++) s = s.replace(again, (_, before: string, verb: string) => `${before} ${plural(verb)}`);
  return s;
}

/** A sentence that brings in someone else by name or post. */
const OTHER = /\b(?:[Ff]ounders?|CEO|CTO|COO|Dr\.),? (?!Matching)[A-Z][a-z]|\b(?:CEO|CTO|COO)\b|[A-Z][a-z]+ \([^)]*(?:founder| student,)/;

/** `others` are people the notes may call "he" without saying who they are. */
export function toYou(text: string, others?: string[]): string;
export function toYou(text: string | null, others?: string[]): string | null;
export function toYou(text: string | null, others: string[] = []): string | null {
  if (!text) return text;
  let mine = true;
  return text
    .split(/(?<=[.!?;])(\s+)/)
    .map((part) => {
      if (/^\s*$/.test(part)) return part;
      const named = /\bBrendan\b/.test(part);
      if (named) mine = true;
      else if (OTHER.test(part) || others.some((name) => part.includes(name))) mine = false;
      let s = part.replace(/\bBrendan(?: Lo)?['’]s(?=\s*(?:$|[.,;:)(]))/g, "yours").replace(/\bBrendan(?: Lo)?['’]s?(?= )/g, "your");
      s = subject("Brendan(?: Lo)?", s);
      if (mine) {
        s = subject("[Hh]e", s.replace(/\b[Hh]e['’]s (?!been|built|done|had|taken|published|shipped)/g, "you're ").replace(/\b[Hh]e['’](d|ll)\b/g, "you'$1"))
          .replace(/\b[Hh]imself\b/g, "yourself")
          .replace(/\bhim\b/g, "you")
          // "matches his." and "his are posters", then "his work".
          .replace(/\b([Hh])is(?=\s*(?:$|[.,;:)(]|(?:is|are|was|were)\b))/g, (_, h: string) => (h === "H" ? "Yours" : "yours"))
          .replace(/\b[Hh]is\b/g, "your")
          .replace(/\b([Yy]ou), who (has|is|does)\b/g, (_, you: string, verb: string) => `${you}, who ${plural(verb)}`)
          .replace(/(\b[Yy]ou \([^)]*\)) (does|is|has)\b/g, (_, you: string, verb: string) => `${you} ${plural(verb)}`);
        s = secondVerbs(s);
      }
      // A capital where the sentence had one.
      return /^["'(]*[A-Z]/.test(part) ? s.replace(/^(["'(]*)(you)/, (_, q: string) => `${q}You`) : s;
    })
    .join("");
}

/** Where the notes speak of the owner. Everything else is about the listing. */
const ABOUT_YOU = new Set([
  "deadlineText", "qualifiedReason", "notes", "housing", "prestigeReason", "effort", "play", "stacks", "careerValue",
  "firstYear", "what", "whyYou", "process", "nextOpen", "accepts", "howToGetIn", "whyFit",
]);
/** And the parts of it for fields that have parts. */
const PARTS: Record<string, readonly string[]> = { requirements: ["other"], travel: ["text"], buildIdea: ["title", "pitch", "proof"] };

/** A row, or some fields of one, with the research notes' words turned to "you". Only
 * for those notes: in anything else "he" is whoever it says. `contact` is someone
 * they may call "he" too. */
export function asYou<T extends object>(row: T, contact?: string | null): T {
  const others = (contact ?? "").match(/[A-Z][\p{L}'-]{2,}/gu) ?? [];
  const turn = (v: unknown): unknown => (typeof v === "string" ? toYou(v, others) : Array.isArray(v) ? v.map(turn) : v);
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => {
      if (ABOUT_YOU.has(k)) return [k, turn(v)];
      const parts = PARTS[k];
      if (!parts || typeof v !== "object" || v === null) return [k, v];
      return [k, Object.fromEntries(Object.entries(v).map(([i, x]) => [i, parts.includes(i) ? turn(x) : x]))];
    }),
  ) as T;
}
