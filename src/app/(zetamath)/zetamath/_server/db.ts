import { refusalStatus } from "../_lib/accounts.ts";

/* The only way to the database: call one of the zetamath_* functions in
 * supabase/migrations, which do all the checking.
 *
 * The key is Supabase's publishable one. It is meant to be public, and can do
 * nothing but call those functions. Only the production deployment uses it:
 * `next dev` runs the same SQL in this process, and a preview has no database
 * unless it is given one in the environment.
 *
 * A few functions take a Google account on this server's word, once it has
 * checked the ID token (_server/google.ts). Those are granted to service_role
 * alone, and called with Supabase's secret key, from ZETAMATH_DB_SECRET: an
 * `sb_secret_...` key, which must never reach a browser or the repo. */

const LIVE = {
  url: "https://qsgcljgkbtenripxkegb.supabase.co",
  key: "sb_publishable_TAQgJ_JVAI0irS7K4TgedQ_YtvCYGTq",
};

const { ZETAMATH_DB_URL, ZETAMATH_DB_KEY, ZETAMATH_DB_SECRET, VERCEL_ENV } = process.env;
const remote =
  ZETAMATH_DB_URL && ZETAMATH_DB_KEY
    ? { url: ZETAMATH_DB_URL, key: ZETAMATH_DB_KEY }
    : VERCEL_ENV === "production"
      ? LIVE
      : null;

export class Refused extends Error {
  // Not a parameter property, which scripts/ (node, stripping types) can't read.
  readonly code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

type As = "anon" | "server";

/** The database, or something in front of it, answered with an error. */
class Failed extends Error {
  readonly status: number;
  readonly code: string;
  constructor(fn: string, status: number, code: string, message: string) {
    super(`${fn}: ${status} ${code} ${message}`);
    this.status = status;
    this.code = code;
  }
}

/** Asked twice, these do and answer the same as asked once: reads, saves that skip
 * what is stored already, and deleting a session by its hash. */
const SAFE = new Set(
  [
    ["whoami", "read", "answers", "save", "trader_read", "trader_save", "log_out", "keep_awake"],
    ["owner_docs", "owner_doc", "owner_edits", "owner_marks", "owner_history"],
    ["agents", "agent_whoami", "site_page", "site_pages"],
  ]
    .flat()
    .map((name) => `zetamath_${name}`),
);
/** What a gateway says when it could not get an answer. Not 500: that is the SQL
 * itself failing, or running too long, and would again. */
const GATEWAY = new Set([502, 503, 504, 520, 521, 522, 523, 524]);
/** Failures from before anything was run: no connection made, or the API having
 * none of its own to the database, or not having read its functions yet. */
const NEVER_RAN = new Set(["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "PGRST000", "PGRST002", "PGRST003"]);
/** A connection lost on the way, ours to the API or the API's to the database
 * (PGRST001), when what was asked for may have been done. */
const DROPPED = new Set(["ECONNRESET", "UND_ERR_SOCKET", "PGRST001"]);
/** Milliseconds before asking again. */
const PAUSE = 150;

/** The code of an error reply, or of what broke the connection. */
function codeOf(e: unknown): string {
  if (e instanceof Failed) return e.code;
  const { cause } = e as { cause?: { code?: unknown } };
  return typeof cause?.code === "string" ? cause.code : "";
}

function worthAnother(fn: string, e: unknown): boolean {
  if (NEVER_RAN.has(codeOf(e))) return true;
  if (SAFE.has(fn)) return !(e instanceof Failed) || GATEWAY.has(e.status);
  // The first may have gone through, and then its session is a spare that nobody
  // has the token to. Better than turning away the right password.
  return fn === "zetamath_log_in" && DROPPED.has(codeOf(e));
}

async function once(at: string, key: string, fn: string, args: Record<string, unknown>): Promise<unknown> {
  const res = await fetch(`${at}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
    // Less each for the ones that get two tries whatever goes wrong.
    signal: AbortSignal.timeout(SAFE.has(fn) ? 5000 : 8000),
  });
  if (!res.ok) {
    // Not the details: they can quote what was sent, and that can be a password.
    const why = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
    throw new Failed(fn, res.status, why?.code ?? "", why?.message ?? "");
  }
  // Awaited here, so that a reply cut off halfway counts as a failed try.
  return await res.json();
}

/** What the database says to someone with no login cookie, which needs no asking.
 * So with it down they get the log-in form, not an error, and they are logged out
 * either way. Visitors no longer help keep it awake (api/keep-awake) by this: the
 * cron alone has to, and does. Made afresh each time, as a caller may change it. */
const NOBODY: Record<string, () => unknown> = {
  zetamath_whoami: () => ({ account: null }),
  zetamath_read: () => ({ account: null, runs: [] }),
  zetamath_trader_read: () => ({ account: null, attempts: [] }),
};

async function send(fn: string, args: Record<string, unknown>, as: As): Promise<unknown> {
  const dev = process.env.NODE_ENV === "development";
  // Before NOBODY: "accounts are off here" is not "you are logged out".
  if (!remote && !dev) throw new Refused("no_database");
  if (!args.p_token && Object.hasOwn(NOBODY, fn)) return NOBODY[fn]();
  if (remote) {
    const key = as === "server" ? ZETAMATH_DB_SECRET : remote.key;
    // Not set up here yet, which only Google sign-in needs.
    if (!key) throw new Refused("google_off");
    try {
      return await once(remote.url, key, fn, args);
    } catch (e) {
      if (!worthAnother(fn, e)) throw e;
      const what = e instanceof Failed ? `${e.status} ${e.code}` : codeOf(e) || (e as Error).name;
      console.warn(`zetamath: ${fn} failed (${what.trim()}), asking again`);
      await new Promise((r) => setTimeout(r, PAUSE));
      return once(remote.url, key, fn, args);
    }
  }
  const { callDev } = await import("./devdb");
  return callDev(fn, args, as === "server" ? "service_role" : "anon");
}

async function answer<T>(name: string, args: Record<string, unknown>, as: As): Promise<T> {
  const said = (await send(`zetamath_${name}`, args, as)) as { error?: string };
  if (typeof said?.error === "string") throw new Refused(said.error);
  return said as T;
}

/** Throws Refused when the database says no, which respond() turns into a reply. */
export async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  return answer<T>(name, args, "anon");
}

/** The same, for the functions only this server may call. Never pass them
 * anything about a Google account that _server/google.ts has not checked. */
export async function callAsServer<T>(name: string, args: Record<string, unknown>): Promise<T> {
  return answer<T>(name, args, "server");
}

/** Run a route's body, and turn whatever it throws into a JSON error. */
export async function respond(body: () => Promise<unknown>): Promise<Response> {
  const json = (value: unknown, status = 200) =>
    Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
  try {
    return json(await body());
  } catch (e) {
    if (e instanceof Refused) return json({ error: e.code }, refusalStatus(e.code));
    console.error("zetamath:", e);
    return json({ error: "unreachable" }, refusalStatus("unreachable"));
  }
}

/** The request's JSON object. Insisting on the content type means another site
 * cannot post a form here. */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return {};
  const body: unknown = await request.json().catch(() => null);
  return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
}

/** A short string from that object, in one spelling, or "" for anything the
 * database could not store as text. */
export function text(v: unknown): string {
  if (typeof v !== "string" || v.length > 200 || v.includes("\0") || !v.isWellFormed()) return "";
  return v.normalize("NFC");
}
