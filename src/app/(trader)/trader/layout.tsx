import { RunsProvider } from "../../(zetamath)/zetamath/_components/RunsProvider";
import { AccountLine } from "./_components/AccountLine";
import { Tabs } from "./_components/Tabs";
import { HomeLink, ZetamathLink } from "./_components/TLink";
import { TraderProvider } from "./_components/TraderProvider";

export default function TraderLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // zetamath's provider for who is logged in: one login for both.
    <RunsProvider runs={false}>
      <TraderProvider>
        <div className="page trader">
          <header className="top">
            <span className="mark">trader</span>
            <Tabs />
          </header>
          <main>{children}</main>
          <footer className="footer">
            <span>
              <HomeLink>brendan lo</HomeLink> · <ZetamathLink>zetamath</ZetamathLink>
            </span>
            <AccountLine />
          </footer>
        </div>
      </TraderProvider>
    </RunsProvider>
  );
}
