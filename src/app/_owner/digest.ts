import { ownerList, ownerMarks, type Mark } from "./server";
import { daysUntil, DOCS, type Event, type HandshakeJob, type Job, type Professor, type Program, type Startup } from "./types";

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
};

export type Digest = {
  counts: Record<keyof typeof DOCS, number>;
  qualified: Record<string, number>;
  due: Due[];
  marks: Mark[];
};

/** Marks that mean it has been sent in, or won't be: nothing left to be due. */
const DONE = new Set(["skip", "applied", "oa", "interview", "offer", "rejected", "accepted", "going"]);

export async function digest(withinDays = 45): Promise<Digest> {
  const [professors, handshake, internships, quant, yc, startups, events, programs, nasa, marks] = await Promise.all([
    ownerList<Professor>(DOCS.professors),
    ownerList<HandshakeJob>(DOCS.handshake),
    ownerList<Job>(DOCS.internships),
    ownerList<Job>(DOCS.quant),
    ownerList<Job>(DOCS.yc),
    ownerList<Startup>(DOCS.startups),
    ownerList<Event>(DOCS.events),
    ownerList<Program>(DOCS.programs),
    ownerList<Program>(DOCS.nasa),
    ownerMarks(),
  ]);
  const markOf = new Map(marks.map((m) => [`${m.tab}/${m.item}`, m.status]));
  const due: Due[] = [];
  const add = (tab: string, id: string, title: string, org: string, deadline: string | null, url: string | null) => {
    const days = daysUntil(deadline);
    if (days === null || days < 0 || days > withinDays) return;
    const mark = markOf.get(`${tab}/${id}`) ?? null;
    if (mark && DONE.has(mark)) return;
    due.push({ tab, id, title, org, deadline: deadline as string, days, url, mark });
  };
  for (const j of handshake) if (!j.applied) add("handshake", j.id, j.title, j.company, j.deadline, j.url);
  for (const [tab, list] of [
    ["internships", internships],
    ["quant", quant],
    ["yc", yc],
    ["programs", programs],
    ["nasa", nasa],
  ] as const) {
    for (const j of list) if (j.qualified !== "no") add(tab, j.id, j.title, j.company, j.deadline, j.url);
  }
  for (const e of events) add("events", e.id, e.name, e.organizer ?? "", e.deadline, e.applyUrl ?? e.url);
  due.sort((a, b) => a.days - b.days || a.org.localeCompare(b.org));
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
    },
    qualified: {
      handshake: yes(handshake),
      internships: yes(internships),
      quant: yes(quant),
      yc: yes(yc),
      events: yes(events),
      programs: yes(programs),
      nasa: yes(nasa),
    },
    due,
    marks,
  };
}
