import { cookies, headers } from "next/headers";
import { after } from "next/server";
import type { Account } from "../_lib/accounts";
import { call } from "./db";

/* Who is logged in: a random token in a cookie. The database has its hash.
 *
 * One login for the whole site: /zetamath, /trader, and every short name of
 * either (z.brendanlo.dev, trader.brendanlo.dev, ...). So the cookie is for
 * path "/" and, on brendanlo.dev, for the domain, which every subdomain sees.
 * Anywhere else (localhost, a preview deployment) it stays with the host.
 *
 * Before the trader pages it was "zetamath_session", for path /zetamath and its
 * host alone, so a browser can have one on each name. The first request that
 * sees one moves it over, which keeps that login. After that the browser has
 * had the new cookie, and MOVED says so even once it has logged out: any old
 * one seen later is thrown away, or it would log the browser back in. */

const COOKIE = "brendanlo_session";
const OLD = "zetamath_session";
const OLD_PATH = "/zetamath";
const MOVED = "brendanlo_moved";
const DAYS = 180;
const SITE = "brendanlo.dev";

/** The domain to set the cookie for, or undefined for this host alone. */
async function domain(): Promise<string | undefined> {
  const host = ((await headers()).get("host") ?? "").toLowerCase().replace(/:\d+$/, "");
  return host === SITE || host.endsWith(`.${SITE}`) ? SITE : undefined;
}

async function set(value: string): Promise<void> {
  const jar = await cookies();
  const where = {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    domain: await domain(),
  };
  jar.set(COOKIE, value, { ...where, maxAge: DAYS * 86_400 });
  // Not cleared by drop(). As long as browsers allow, which outlasts any old cookie.
  jar.set(MOVED, "1", { ...where, maxAge: 400 * 86_400 });
}

/** Throw an old cookie away, and log it out unless it is the login in use. */
async function retire(old: string, now: string | undefined): Promise<void> {
  try {
    (await cookies()).delete({ name: OLD, path: OLD_PATH });
  } catch {
    // Read-only here: next time.
  }
  // After the reply, so that nothing waits on the database or needs it up.
  if (old !== now) after(() => call("log_out", { p_token: old }).catch((e) => console.error("zetamath:", e)));
}

export async function token(): Promise<string | null> {
  const jar = await cookies();
  const now = jar.get(COOKIE)?.value;
  const old = jar.get(OLD)?.value;
  if (!old) return now ?? null;
  // Logged in, or out, since this browser last saw it.
  if (now || jar.has(MOVED)) {
    await retire(old, now);
    return now ?? null;
  }
  // Moved over, so /trader and the other names see it too. Only where a reply
  // can still set cookies, which every route here can; a page cannot, and then
  // it moves next time.
  try {
    await set(old);
    jar.delete({ name: OLD, path: OLD_PATH });
  } catch {
    // Read-only here: use it as it is.
  }
  return old;
}

async function keep(value: string): Promise<void> {
  await set(value);
  const old = (await cookies()).get(OLD)?.value;
  if (old) await retire(old, value);
}

/** Log this browser in, and what to tell it. A page that says what it `want`s next,
 * "runs" or "account", gets that here instead of having to ask again. One from
 * before that says nothing, and gets the account as the log-in gave it, as does
 * one whose answer can't be had: it is logged in all the same, and can ask. */
export async function start(started: { token: string; account: Account }, want: unknown) {
  await keep(started.token);
  if (want === "runs" || want === "account") {
    try {
      // Not token(): the cookie is on the reply, not on this request.
      const said = await call<{ account: Account | null }>(want === "runs" ? "read" : "whoami", {
        p_token: started.token,
      });
      if (said.account) return said;
    } catch (e) {
      console.error("zetamath:", e);
    }
  }
  return { account: started.account };
}

export async function drop(): Promise<void> {
  const jar = await cookies();
  jar.delete({ name: COOKIE, path: "/", domain: await domain() });
  jar.delete({ name: OLD, path: OLD_PATH });
}
