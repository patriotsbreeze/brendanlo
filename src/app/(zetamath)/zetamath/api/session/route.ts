import { after } from "next/server";
import { cleanUsername, type Account } from "../../_lib/accounts";
import { call, readBody, respond, text } from "../../_server/db";
import { drop, start, token } from "../../_server/session";

/** Who is logged in, without their runs. */
export async function GET() {
  return respond(async () => call<{ account: Account | null }>("whoami", { p_token: await token() }));
}

/** Log in, or sign up when `create` is set. `want`: see start(). */
export async function POST(request: Request) {
  return respond(async () => {
    const { username, password, create, want } = await readBody(request);
    const started = await call<{ token: string; account: Account }>(
      create === true ? "sign_up" : "log_in",
      { p_username: cleanUsername(text(username)), p_password: text(password) },
    );
    return start(started, want);
  });
}

export async function DELETE() {
  return respond(async () => {
    const mine = await token();
    // First, so that it works with the database down: the cookie is the only copy.
    await drop();
    // Told once the browser has its reply, which never depended on this.
    if (mine) after(() => call("log_out", { p_token: mine }).catch((e) => console.error("zetamath:", e)));
    return { account: null };
  });
}
