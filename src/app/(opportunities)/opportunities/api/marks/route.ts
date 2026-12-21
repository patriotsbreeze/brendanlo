import { readBody, Refused, respond, text } from "../../../../(zetamath)/zetamath/_server/db";
import { setMark } from "../../../../_owner/server";

/** Set (or with status "none", clear) the owner's mark on one listing. The
 * database refuses anyone else. */
export async function POST(request: Request) {
  return respond(async () => {
    const { tab, item, status, note } = await readBody(request);
    const t = text(tab);
    const s = text(status);
    if (!/^[a-z]{1,20}$/.test(t) || !/^[a-z-]{1,20}$/.test(s)) throw new Refused("bad_mark");
    const n = typeof note === "string" ? note.slice(0, 2000) : "";
    await setMark(t, text(item), s, n);
    return { ok: true };
  });
}
