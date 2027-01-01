import { cookies } from "next/headers";
import { LogOut } from "../../_owner/LogOut";
import { listsVersion, ownerMade, siteBase, whoami } from "../../_owner/server";
import { token } from "../../(zetamath)/zetamath/_server/session";
import { Gate } from "./_components/LazyGate";
import { Live } from "./_components/live";
import { OppTabs } from "./_components/OppTabs";
import { sound, type Saved } from "./_components/saved";
import { SavedFilters } from "./_components/SavedContext";

/* Only the owner gets past here. Each page also checks (pages render alongside
 * this layout, not inside its decision), through ownerList and friends, which
 * the database answers for nobody else. */

export default async function OpportunitiesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const asked = (await token()) ? ownerMade().catch(() => []) : [];
  const who = await whoami();
  if (who.state !== "owner") {
    return (
      <div className="page">
        <Gate state={who.state} name="opportunities" />
      </div>
    );
  }
  const [base, made, version] = await Promise.all([siteBase(), asked, listsVersion().catch(() => "")]);
  // Each is kept for its own page's address, so only this page's come. Read here, once,
  // rather than by every page: see _components/saved.ts.
  const saved: Record<string, Partial<Saved>> = {};
  for (const { name, value } of (await cookies()).getAll()) {
    const s = name.startsWith("opp.") ? sound(value) : null;
    if (s) saved[name.slice(4)] = s;
  }
  return (
    <div className="page wide">
      <Live version={version} />
      <header className="top">
        <span className="mark">opportunities</span>
        <OppTabs made={made} version={version} />
      </header>
      <main>
        <SavedFilters value={saved}>{children}</SavedFilters>
      </main>
      <footer className="footer">
        <span>
          <a href={`${base}/`}>brendan lo</a> · <a href={`${base}/admin`}>admin</a>
        </span>
        <span>
          logged in as {who.account.username}. <LogOut />
        </span>
      </footer>
    </div>
  );
}
