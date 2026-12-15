import type { Metadata } from "next";
import { TraderAccount } from "../_components/TraderAccount";

export const metadata: Metadata = {
  title: "account",
  description: "log in to keep your trader stats. the same account as zetamath.",
  alternates: { canonical: "/trader/account" },
  robots: { index: false, follow: true },
};

export default function AccountTab() {
  return <TraderAccount />;
}
