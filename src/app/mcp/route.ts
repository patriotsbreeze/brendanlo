import {
  createMcpHandler,
  OAuthError,
  OAuthErrorCode,
  originValidationResponse,
  requireBearerAuth,
  type AuthInfo,
} from "@modelcontextprotocol/server";
import { call, Refused } from "../(zetamath)/zetamath/_server/db";
import { originOf } from "../_owner/agent/oauth";
import { agentServer } from "../_owner/agent/tools";

/* The MCP server the owner's Claude project connects to: brendanlo.dev/mcp. What it
 * can do is in _owner/agent/tools.ts, and who may is in _owner/agent/oauth.ts. Each
 * request stands alone, so any instance can answer it. */

export const maxDuration = 60;

const verifier = {
  async verifyAccessToken(token: string): Promise<AuthInfo> {
    try {
      const who = await call<{ id: string; label: string; scopes: string[] }>("agent_whoami", { p_token: token });
      // Asked again next time, so it only has to outlast this request.
      return { token, clientId: who.id, scopes: who.scopes, expiresAt: Math.floor(Date.now() / 1000) + 300 };
    } catch (e) {
      if (e instanceof Refused && e.code === "bad_token") throw new OAuthError(OAuthErrorCode.InvalidToken, "not a token this site gave, or it has run out");
      throw e;
    }
  },
};

const handler = createMcpHandler(
  ({ authInfo }) => {
    if (!authInfo) throw new Error("mcp: nobody signed in");
    return agentServer(authInfo.token, authInfo.scopes);
  },
  // The tools never change while it runs, so there is nothing to wait to hear of.
  { maxSubscriptions: 0 },
);

async function serve(request: Request): Promise<Response> {
  // Claude's servers send no Origin. A browser does, and only these may ask.
  const stranger = originValidationResponse(request, ["claude.ai", "claude.com", "brendanlo.dev", "localhost", "127.0.0.1"]);
  if (stranger) return stranger;
  const auth = await requireBearerAuth({
    verifier,
    resourceMetadataUrl: `${originOf(request)}/.well-known/oauth-protected-resource/mcp`,
  })(request);
  if (auth instanceof Response) return auth;
  const reply = await handler.fetch(request, { authInfo: auth });
  // Read to its end first: a reply can start before its tool has run, and Next acts
  // on revalidatePath only up to when this returns.
  return new Response(reply.body && (await reply.arrayBuffer()), { status: reply.status, headers: reply.headers });
}

export { serve as GET, serve as POST, serve as DELETE };
