import { parseAttempt, type Attempt } from "../../_lib/attempts";
import type { Account } from "../../../../(zetamath)/zetamath/_lib/accounts";
import { call, readBody, Refused, respond, text } from "../../../../(zetamath)/zetamath/_server/db";
import { token } from "../../../../(zetamath)/zetamath/_server/session";

/* The same database, accounts and login cookie as /zetamath: logging in on
 * either logs in on both. */

const MAX = 100;

/** Who is logged in, and their attempts: all of them, in one reply. That fits
 * because zetamath_trader_save keeps an account to about 3.5 MB of them. */
export async function GET() {
  return respond(async () => {
    const said = await call<{ account: Account | null; attempts: unknown[] }>("trader_read", {
      p_token: await token(),
    });
    // Anything stored some other way that doesn't parse is left out, not shown wrong.
    const attempts = (Array.isArray(said.attempts) ? said.attempts : [])
      .map(parseAttempt)
      .filter((a): a is Attempt => a !== null);
    return { account: said.account, attempts };
  });
}

/** Record attempts. Saving one again is harmless; only `excluded` can change. */
export async function POST(request: Request) {
  return respond(async () => {
    const { account, attempts: list } = await readBody(request);
    if (!Array.isArray(list) || list.length > MAX) throw new Refused("bad_runs");
    const attempts = list.map(parseAttempt);
    if (attempts.some((a) => a === null)) throw new Refused("bad_runs");
    return call<{ ok: true }>("trader_save", {
      p_token: await token(),
      p_username: text(account),
      p_attempts: attempts,
    });
  });
}
