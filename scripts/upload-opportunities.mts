/* Puts .data/opportunities/dist (from build-opportunities.mts) in the database,
 * where /opportunities reads it in production:
 *   ZETAMATH_DB_SECRET=sb_secret_... node scripts/upload-opportunities.mts
 * The secret key is the only one zetamath_owner_put answers to. It never goes in
 * the repo or a browser. ZETAMATH_DB_URL picks another project. */

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const DIST = path.join(process.cwd(), ".data", "opportunities", "dist");
const URL_ = process.env.ZETAMATH_DB_URL ?? "https://qsgcljgkbtenripxkegb.supabase.co";
const KEY = process.env.ZETAMATH_DB_SECRET;
if (!KEY) {
  console.error("set ZETAMATH_DB_SECRET (Supabase secret key) first.");
  process.exit(1);
}

const only = process.argv.slice(2);
const names = (await readdir(DIST)).filter((n) => /^[a-z0-9][a-z0-9._-]{0,63}$/.test(n) && (only.length === 0 || only.includes(n)));
for (const name of names.sort()) {
  const bytes = await readFile(path.join(DIST, name));
  const type = name.endsWith(".pdf") ? "application/pdf" : "application/json";
  const res = await fetch(`${URL_}/rest/v1/rpc/zetamath_owner_put`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_name: name, p_type: type, p_body: bytes.toString("base64") }),
  });
  const said = await res.text();
  console.log(`${res.ok ? "ok  " : "FAIL"} ${name} (${Math.round(bytes.length / 1024)} KB)${res.ok ? "" : ` ${res.status} ${said.slice(0, 200)}`}`);
  if (!res.ok) process.exitCode = 1;
}
