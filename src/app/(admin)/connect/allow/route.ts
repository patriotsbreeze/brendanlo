import { call, readBody, Refused, respond, text } from "../../../(zetamath)/zetamath/_server/db";
import { token } from "../../../(zetamath)/zetamath/_server/session";
import { isScope, originOf, redirectOk, sendBack } from "../../../_owner/agent/oauth";

/** The owner's answer on /connect, and where to go with it. The database makes a
 * code only for the owner's own login, so an agent can't let in another. */
export async function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request);
    const site = originOf(request);
    const state = typeof body.state === "string" && body.state.length <= 2000 ? body.state : null;
    if (!redirectOk(body.redirect)) throw new Refused("bad_agent");
    if (body.allow !== true) return { to: sendBack(body.redirect, site, state, { error: "access_denied" }) };
    const scopes = Array.isArray(body.scopes) ? body.scopes.filter((s) => typeof s === "string" && isScope(s)) : [];
    const { code } = await call<{ code: string }>("agent_allow", {
      p_token: await token(),
      p_label: text(body.label).trim().slice(0, 60),
      p_scopes: scopes,
      p_redirect: body.redirect,
      p_challenge: text(body.challenge),
    });
    return { to: sendBack(body.redirect, site, state, { code }) };
  });
}
