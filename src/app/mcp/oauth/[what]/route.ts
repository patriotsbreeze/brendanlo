import { call, Refused, text } from "../../../(zetamath)/zetamath/_server/db";
import { CLIENT, originOf, redirectOk, resourceMetadata, resourceOf, serverMetadata } from "../../../_owner/agent/oauth";

/* Everything about signing in to /mcp but the page the owner sees (/connect).
 * next.config.ts shows the two documents at the /.well-known addresses that
 * clients look at. */

type Context = { params: Promise<{ what: string }> };

const json = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" },
  });

export async function GET(request: Request, { params }: Context) {
  const { what } = await params;
  if (what === "resource") return json(resourceMetadata(originOf(request)));
  if (what === "server") return json(serverMetadata(originOf(request)));
  return json({ error: "not_found" }, 404);
}

export async function POST(request: Request, { params }: Context) {
  const { what } = await params;
  if (what === "register") return register(request);
  if (what === "token") return token(request);
  return json({ error: "not_found" }, 404);
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version",
    },
  });
}

/** Everyone is told the same client id (see _owner/agent/oauth.ts), as long as
 * they are somewhere a code could be sent. */
async function register(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const uris = typeof body === "object" && body !== null ? (body as { redirect_uris?: unknown }).redirect_uris : null;
  if (!Array.isArray(uris) || uris.length === 0 || uris.length > 10 || !uris.every(redirectOk)) {
    return json({ error: "invalid_redirect_uri", error_description: "only Claude's own callback, or one on localhost" }, 400);
  }
  const name = text((body as { client_name?: unknown }).client_name).slice(0, 60);
  return json(
    {
      client_id: CLIENT,
      ...(name && { client_name: name }),
      redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    201,
  );
}

type Pair = { access_token: string; refresh_token: string; expires_in: number; scopes: string[] };

async function token(request: Request) {
  const bad = (error: string, about: string) => json({ error, error_description: about }, 400);
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return bad("invalid_request", "send application/x-www-form-urlencoded");
  }
  const form = new URLSearchParams((await request.text()).slice(0, 8000));
  const get = (k: string) => form.get(k) ?? "";
  if (get("client_id") && get("client_id") !== CLIENT) return json({ error: "invalid_client" }, 401);
  const resource = get("resource");
  if (resource && resource.replace(/\/$/, "") !== resourceOf(originOf(request))) return bad("invalid_target", "that isn't this server");
  try {
    let pair: Pair;
    if (get("grant_type") === "authorization_code") {
      pair = await call<Pair>("agent_swap", {
        p_code: get("code"),
        p_verifier: get("code_verifier"),
        p_redirect: get("redirect_uri"),
      });
    } else if (get("grant_type") === "refresh_token") {
      pair = await call<Pair>("agent_refresh", { p_refresh: get("refresh_token") });
    } else {
      return bad("unsupported_grant_type", "authorization_code or refresh_token");
    }
    return json({
      access_token: pair.access_token,
      token_type: "Bearer",
      expires_in: pair.expires_in,
      refresh_token: pair.refresh_token,
      scope: pair.scopes.join(" "),
    });
  } catch (e) {
    if (e instanceof Refused && e.code === "bad_code") return bad("invalid_grant", "that has been used, has run out, or was never given");
    console.error("mcp token:", e);
    return json({ error: "temporarily_unavailable" }, 503);
  }
}
