import type { NextRequest } from "next/server";

/* How the owner's own AI agent is let in to /mcp: OAuth 2.1 with this site as both
 * ends. Claude reads the two documents below, registers, and sends the owner to
 * /connect, where they log in and press allow. Claude then swaps the code for
 * tokens. The database (supabase/migrations/20261224000000_agents.sql) makes and
 * checks the codes and tokens; this file is what it all has to agree on.
 *
 * There is nothing to register, since anyone may hold a client id and it proves
 * nothing: everyone gets the same one. What matters is where the code can be sent,
 * and that is only Claude, or a program on the owner's own computer. */

const SITE = "https://brendanlo.dev";
export const CLIENT = "brendanlo-dev-agent";
export const SCOPES = {
  opportunities: "read and change your opportunities lists, statuses and notes",
  site: "change what brendanlo.dev's home page and /p pages say, which goes live right away",
} as const;
export type Scope = keyof typeof SCOPES;
export const isScope = (s: string): s is Scope => Object.hasOwn(SCOPES, s);

/** This site's address: always the one name in production, whichever it was
 * reached by, since tokens and metadata have to name one. */
export function origin(host: string | null): string {
  if (process.env.VERCEL_ENV === "production" || !host) return SITE;
  return `${/^(localhost|127\.0\.0\.1|[a-z0-9-]+\.localhost)(:\d+)?$/.test(host) ? "http" : "https"}://${host}`;
}
export const originOf = (request: Request | NextRequest) => origin(request.headers.get("host"));
export const resourceOf = (site: string) => `${site}/mcp`;

const CLAUDE = ["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"];

/** Whether a code may be sent there: to Claude, or to Claude Code (or the MCP
 * inspector) listening on this very computer, on whatever port it got. */
export function redirectOk(uri: unknown): uri is string {
  if (typeof uri !== "string" || uri.length > 300) return false;
  if (CLAUDE.includes(uri)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}\/(callback|oauth\/callback)$/.test(uri);
}

export const resourceMetadata = (site: string) => ({
  resource: resourceOf(site),
  authorization_servers: [site],
  scopes_supported: Object.keys(SCOPES),
  bearer_methods_supported: ["header"],
  resource_name: "brendanlo.dev",
});

export const serverMetadata = (site: string) => ({
  issuer: site,
  authorization_endpoint: `${site}/connect`,
  token_endpoint: `${site}/mcp/oauth/token`,
  registration_endpoint: `${site}/mcp/oauth/register`,
  scopes_supported: Object.keys(SCOPES),
  response_types_supported: ["code"],
  response_modes_supported: ["query"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  token_endpoint_auth_methods_supported: ["none"],
  code_challenge_methods_supported: ["S256"],
  authorization_response_iss_parameter_supported: true,
});

export type Ask = { redirect: string; challenge: string; state: string | null; scopes: Scope[] };

/** What /connect was asked for, or why it won't do it. Never sent back to the
 * address given: until it is known to be a good one, that is how a link here could
 * be made to go somewhere else. */
export function readAsk(q: Record<string, string | string[] | undefined>, site: string): Ask | { why: string } {
  const one = (k: string) => (typeof q[k] === "string" ? q[k] : undefined);
  const redirect = one("redirect_uri");
  if (!redirectOk(redirect)) return { why: "it asked for the sign-in to be sent somewhere this site doesn't send them." };
  if (one("client_id") !== CLIENT) return { why: "this site doesn't know that client id. remove the connector and add it again." };
  if (one("response_type") !== "code") return { why: "it asked for a kind of sign-in this site doesn't do." };
  const challenge = one("code_challenge");
  if (one("code_challenge_method") !== "S256" || !challenge || !/^[A-Za-z0-9_-]{43}$/.test(challenge))
    return { why: "it left out the proof (PKCE) this site needs." };
  const resource = one("resource");
  if (resource && resource.replace(/\/$/, "") !== resourceOf(site)) return { why: "it asked for a different site." };
  const state = one("state") ?? null;
  if (state && state.length > 2000) return { why: "it sent too much." };
  const wanted = (one("scope") ?? "").split(" ").filter(isScope);
  return { redirect, challenge, state, scopes: wanted.length > 0 ? wanted : (Object.keys(SCOPES) as Scope[]) };
}

/** Back to whoever asked, with what they came for. */
export function sendBack(redirect: string, site: string, state: string | null, said: Record<string, string>): string {
  const url = new URL(redirect);
  for (const [k, v] of Object.entries(said)) url.searchParams.set(k, v);
  if (state) url.searchParams.set("state", state);
  url.searchParams.set("iss", site);
  return url.href;
}

/** What to call it, going by where it lives, until the owner says. */
export const guessLabel = (redirect: string) => (redirect.startsWith("https://") ? "Claude project" : "Claude Code");
