"use client";

import { daysUntil, type Pay, type Qualified, type Requirements } from "../../../_owner/types";

/* Small pieces every tab shows the same way. */

export function Deadline({ iso, text }: { iso: string | null; text?: string | null }) {
  const days = daysUntil(iso);
  if (iso === null || days === null) return <span className="muted">{text || "no deadline listed"}</span>;
  const cls = days < 0 ? "past" : days <= 7 ? "soon" : undefined;
  const when = days < 0 ? `${-days}d ago` : days === 0 ? "today" : `in ${days}d`;
  return (
    <span className={cls} title={text ?? undefined}>
      due {iso.slice(0, 10)} ({when})
    </span>
  );
}

/** An address as a mailto link takes it: whatever is in it, it is only an address. */
export const mailTo = (address: string) => encodeURIComponent(address).replace("%40", "@");

/** "2026-12-17" → "Dec 17". */
export function monthDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function payText(pay: Pay | null, hourly: number | null): string | null {
  if (pay?.text) return pay.text;
  if (hourly !== null) return `$${Math.round(hourly)}/hr`;
  if (pay && (pay.min !== null || pay.max !== null)) {
    const n = (x: number) => `$${x.toLocaleString("en-US")}`;
    const range = pay.min !== null && pay.max !== null && pay.min !== pay.max ? `${n(pay.min)}–${n(pay.max)}` : n((pay.max ?? pay.min) as number);
    return pay.unit ? `${range}/${pay.unit}` : range;
  }
  return null;
}

export function Q({ q, why }: { q: Qualified; why?: string | null }) {
  const word = q === "yes" ? "qualified" : q === "maybe" ? "maybe" : "not yet";
  return (
    <span className={`badge ${q}`} title={why ?? undefined}>
      {word}
    </span>
  );
}

/** "resume · cover letter · OA" from what an application asks for. */
export function needs(r: Requirements): string[] {
  const out: string[] = [];
  if (r.resume) out.push("resume");
  if (r.coverLetter) out.push("cover letter");
  if (r.transcript) out.push("transcript");
  if (r.portfolio) out.push("portfolio");
  if (r.oa) out.push("OA");
  if (r.interview) out.push(`interview: ${r.interview}`);
  for (const o of r.other) out.push(o);
  return out;
}

/** The short keys the requirement filter uses. */
export function needKeys(r: Requirements): string[] {
  const out: string[] = [];
  if (r.resume) out.push("resume");
  if (r.coverLetter) out.push("cover letter");
  if (r.coverLetter === false) out.push("no cover letter");
  if (r.transcript) out.push("transcript");
  if (r.portfolio) out.push("portfolio");
  if (r.oa) out.push("OA");
  if (r.other.some((o) => /recommend|reference/i.test(o))) out.push("recommendations");
  if (r.other.some((o) => /essay|statement|question/i.test(o))) out.push("essays");
  return out;
}

export function Tags({ items }: { items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <span className="tags">
      {items.map((t) => (
        <span key={t} className="tag">
          {t}
        </span>
      ))}
    </span>
  );
}

export function Ext({ href, children }: { href: string | null | undefined; children: React.ReactNode }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function Sources({ urls }: { urls: readonly string[] }) {
  if (urls.length === 0) return null;
  return (
    <p className="tiny muted">
      sources:{" "}
      {urls.map((u, i) => (
        <span key={u}>
          {i > 0 && " · "}
          <a href={u} target="_blank" rel="noopener noreferrer">
            {host(u)}
          </a>
        </span>
      ))}
    </p>
  );
}

export function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** A sortable date: the deadline if it is still ahead, else far away. */
export function deadlineKey(iso: string | null): number | null {
  const d = daysUntil(iso);
  if (d === null) return null;
  return d < 0 ? 100_000 - d : d;
}

/** A city-ish label for the location filter: "New York, NY" → "New York". */
export function cityOf(loc: string): string {
  const s = loc.trim();
  if (/remote/i.test(s)) return "Remote";
  const city = s.split(",")[0].trim();
  const aliases: Record<string, string> = { NYC: "New York", "New York City": "New York", SF: "San Francisco" };
  return aliases[city] ?? city;
}
