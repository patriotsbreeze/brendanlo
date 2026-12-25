import type { Metadata } from "next";
import { headers } from "next/headers";
import { guessLabel, origin, readAsk } from "../../_owner/agent/oauth";
import { Gate } from "../../_owner/Gate";
import { whoami } from "../../_owner/server";
import { Allow } from "./Allow";

/* Where Claude sends the owner to let it in to /mcp. */

export const metadata: Metadata = { title: { absolute: "connect" } };

export default async function ConnectPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ask = readAsk(await searchParams, origin((await headers()).get("host")));
  if ("why" in ask) {
    return (
      <div className="page">
        <section className="gate">
          <h1>connect</h1>
          <p className="lede">this link can&rsquo;t connect anything: {ask.why}</p>
        </section>
      </div>
    );
  }
  const who = await whoami();
  return (
    <div className="page">
      {who.state === "owner" ? (
        <Allow ask={ask} username={who.account.username} label={guessLabel(ask.redirect)} />
      ) : (
        <Gate state={who.state} name="connect" />
      )}
    </div>
  );
}
