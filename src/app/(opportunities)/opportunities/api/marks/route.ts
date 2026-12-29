import { readBody, Refused, respond, text } from "../../../../(zetamath)/zetamath/_server/db";
import { listsVersion, ownerMarks, quietly, setMark, whoami } from "../../../../_owner/server";

/** Every mark, and what says whether the lists have changed. */
export async function GET() {
  return respond(async () => {
    const asked = quietly(Promise.all([ownerMarks(), listsVersion()]));
    const { state } = await whoami();
    if (state !== "owner") return { state };
    const [marks, version] = await asked;
    return { state, version, marks: Object.fromEntries(marks.map((m) => [`${m.tab}/${m.item}`, { status: m.status, note: m.note }])) };
  });
}

/** Set (or with status "none", clear) the owner's mark on one listing. A status or
 * note left out stays as it is in the database, whatever the page thought it was.
 * The database refuses anyone else. */
export async function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request);
    const t = text(body.tab);
    const item = text(body.item);
    const given = { status: typeof body.status === "string", note: typeof body.note === "string" };
    if (!given.status && !given.note) throw new Refused("bad_mark");
    const old = given.status && given.note ? undefined : (await ownerMarks()).find((m) => m.tab === t && m.item === item);
    const note = given.note ? (body.note as string).slice(0, 2000) : (old?.note ?? "");
    const status = given.status ? text(body.status) : (old?.status ?? (note ? "interested" : "none"));
    if (!/^[a-z]{1,20}$/.test(t) || !/^[a-z-]{1,20}$/.test(status)) throw new Refused("bad_mark");
    await setMark(t, item, status, note);
    return { ok: true, mark: status === "none" && !note ? null : { status, note } };
  });
}
