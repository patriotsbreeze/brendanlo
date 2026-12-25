import { revalidatePath } from "next/cache";
import { call, readBody, Refused, respond, text } from "../../../../(zetamath)/zetamath/_server/db";
import { token } from "../../../../(zetamath)/zetamath/_server/session";
import { ownerChanges } from "../../../../_owner/server";

/** Changes further back than /admin starts with: ?before=<id of the last one shown>,
 * ?who=<agent or "you">. Owner only, by the database again. */
export async function GET(request: Request) {
  return respond(async () => {
    const q = new URL(request.url).searchParams;
    const before = Number(q.get("before") ?? 0);
    if (!Number.isSafeInteger(before) || before < 0) throw new Refused("bad_edit");
    return { changes: await ownerChanges(before || null, q.get("who")?.slice(0, 60) || null) };
  });
}

/** Undo a change ({undo: 12}), or cut an agent off ({remove: "its id"}). The
 * database refuses anyone but the owner. */
export async function POST(request: Request) {
  return respond(async () => {
    const { undo, remove } = await readBody(request);
    const t = await token();
    if (typeof undo === "number" && Number.isSafeInteger(undo) && undo > 0) {
      const did = await call<{ tab: string; item: string }>("owner_undo", { p_token: t, p_id: undo });
      if (did.tab === "site") revalidatePath(did.item === "home" ? "/" : `/p/${did.item}`);
      return { ok: true };
    }
    const id = text(remove);
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new Refused("bad_edit");
    await call("agent_remove", { p_token: t, p_id: id });
    return { ok: true };
  });
}
