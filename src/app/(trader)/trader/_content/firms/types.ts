/* A firm's guide: its whole hiring process, every online test it gives and how
 * to get very good at each, its interviews, and a plan. One file per firm in
 * this folder, listed in index.ts. Written from tradermath.org and checked
 * against other sources (firm sites, Glassdoor, Reddit, WSO, candidates'
 * write-ups), in our own words. */

export type Stage = {
  /** "Online assessment", "Phone interview", "Superday", ... */
  stage: string;
  /** What happens, one or two sentences. */
  what: string;
  /** Numbers: how long, how many, how it is scored. */
  format?: string;
  tips?: string[];
};

export type Sample = { q: string; a: string; how: string };

export type TestGuide = {
  /** As candidates call it, e.g. "80 in 8". */
  name: string;
  /** The firm's or vendor's name, e.g. "Zap-N", "HackerRank". */
  official?: string;
  /** The simulator for it in _lib/drills.ts, if there is one. */
  drill?: string;
  /** Where it falls in the process. */
  when: string;
  /** One line: questions, time, scoring, skipping. */
  format: string;
  /** What it measures. */
  covers: string[];
  samples: Sample[];
  traps: string[];
  /** How to get very good at it: concrete tactics, in order of payoff. */
  strategy: string[];
  /** A strong score on it, as near as is known, e.g. "60+ net out of 80". With
   * a drill, the number to aim for is the drill's target × max, as the plan and
   * the lessons give it too. */
  target?: string;
};

export type Interview = {
  round: string;
  format: string;
  topics: string[];
  examples: { q: string; a: string }[];
};

export type FirmGuide = {
  slug: string;
  name: string;
  /** Two or three letters for the badge, e.g. "OP". */
  short: string;
  /** "Prop market maker", "Quant hedge fund / market maker", ... */
  kind: string;
  hq: string;
  /** Offices a US student would apply to, Chicago first if it has one. */
  offices: string[];
  /** Two or three sentences in our own words. */
  about: string;
  roles: string[];
  /** The pipeline, in order. */
  process: Stage[];
  tests: TestGuide[];
  interviews: Interview[];
  /** What the firm is screening for. */
  screensFor: string[];
  /** An ordered prep plan, specific drills first. */
  plan: string[];
  /** When applications open and how long it takes. */
  timeline?: string;
  /** Where sources disagree, and what we believe. */
  disagreements?: string[];
  sources: { label: string; url: string }[];
  /** "2026-12": when this was last checked. */
  checked: string;
};
