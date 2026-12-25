import { ownerList, ownerMarks, type Mark } from "./server";
import { daysUntil, DOCS, newIn, type Club, type Event, type HandshakeJob, type Job, type Money, type Professor, type Program, type Startup } from "./types";

/* What the overview and the admin dashboard say about all the lists at once:
 * how many of each, and what is due soon. Owner only, like the lists. */

export type Due = {
  tab: string;
  id: string;
  title: string;
  org: string;
  deadline: string;
  days: number;
  url: string | null;
  mark: string | null;
  /** Can apply for sure, by what the page says. */
  sure: boolean;
};

export type Digest = {
  counts: Record<keyof typeof DOCS, number>;
  qualified: Record<string, number>;
  /** How many of each were added in the last week, to what was there already. */
  fresh: Record<keyof typeof DOCS, number>;
  due: Due[];
  marks: Mark[];
};

/** Marks that mean it has been sent in, or won't be: nothing left to be due. */
const DONE = new Set(["skip", "applied", "oa", "interview", "offer", "rejected", "accepted", "going", "won", "joined"]);

export async function digest(withinDays = 45): Promise<Digest> {
  const [professors, handshake, internships, quant, yc, startups, events, programs, nasa, uchicago, clubs, marks] = await Promise.all([
    ownerList<Professor>(DOCS.professors),
    ownerList<HandshakeJob>(DOCS.handshake),
    ownerList<Job>(DOCS.internships),
    ownerList<Job>(DOCS.quant),
    ownerList<Job>(DOCS.yc),
    ownerList<Startup>(DOCS.startups),
    ownerList<Event>(DOCS.events),
    ownerList<Program>(DOCS.programs),
    ownerList<Program>(DOCS.nasa),
    ownerList<Money>(DOCS.uchicago),
    ownerList<Club>(DOCS.clubs),
    ownerMarks(),
  ]);
  const markOf = new Map(marks.map((m) => [`${m.tab}/${m.item}`, m.status]));
  const due: Due[] = [];
  const add = (tab: string, id: string, title: string, org: string, deadline: string | null, url: string | null, qualified: string) => {
    const days = daysUntil(deadline);
    if (days === null || days < 0 || days > withinDays) return;
    const mark = markOf.get(`${tab}/${id}`) ?? null;
    if (mark && DONE.has(mark)) return;
    due.push({ tab, id, title, org, deadline: deadline as string, days, url, mark, sure: qualified === "yes" });
  };
  for (const j of handshake) if (!j.applied) add("handshake", j.id, j.title, j.company, j.deadline, j.url, j.qualified);
  for (const [tab, list] of [
    ["internships", internships],
    ["quant", quant],
    ["yc", yc],
    ["programs", programs],
    ["nasa", nasa],
    ["uchicago", uchicago],
  ] as const) {
    for (const j of list) if (j.qualified !== "no") add(tab, j.id, j.title, j.company, j.deadline, j.url, j.qualified);
  }
  for (const e of events) add("events", e.id, e.name, e.organizer ?? "", e.deadline, e.applyUrl ?? e.url, e.qualified);
  due.sort((a, b) => a.days - b.days || a.org.localeCompare(b.org));
  const fresh = (l: { added?: string | null }[]) => l.filter(newIn(l)).length;
  const yes = (l: { qualified: string }[]) => l.filter((j) => j.qualified === "yes").length;
  return {
    counts: {
      professors: professors.length,
      handshake: handshake.length,
      internships: internships.length,
      quant: quant.length,
      yc: yc.length,
      startups: startups.length,
      events: events.length,
      programs: programs.length,
      nasa: nasa.length,
      uchicago: uchicago.length,
      clubs: clubs.length,
    },
    qualified: {
      handshake: yes(handshake),
      internships: yes(internships),
      quant: yes(quant),
      yc: yes(yc),
      events: yes(events),
      programs: yes(programs),
      nasa: yes(nasa),
      uchicago: yes(uchicago),
    },
    fresh: {
      professors: fresh(professors),
      handshake: fresh(handshake),
      internships: fresh(internships),
      quant: fresh(quant),
      yc: fresh(yc),
      startups: fresh(startups),
      events: fresh(events),
      programs: fresh(programs),
      nasa: fresh(nasa),
      uchicago: fresh(uchicago),
      clubs: fresh(clubs),
    },
    due,
    marks,
  };
}
