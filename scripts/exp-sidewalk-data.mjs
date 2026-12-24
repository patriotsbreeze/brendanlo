// Builds src/app/(exp)/exp/_data/sidewalk.json from the Street Rules data in
// yogendrarau/Sidewalk (commit a180159, patriotsbreeze, 2026-08-15):
//   src/data/vending-legality/restricted-streets.rules.json
//   src/data/vending-legality/restricted-streets.geometry.json
//   src/data/vending-legality/nyc-borough-outlines.json
//   src/data/sample-vendors.json (the app's made-up sample carts)
//
//   node scripts/exp-sidewalk-data.mjs /path/to/Sidewalk
//
// It projects lon/lat to SVG coordinates once, here, so the page ships path
// strings and no map library. Equirectangular with x scaled by cos(40.70°),
// which is close enough at city scale. Row order, schedules and seasons are
// copied as the parser wrote them; nothing is re-derived.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const repo = process.argv[2];
if (!repo) {
  console.error("usage: node scripts/exp-sidewalk-data.mjs /path/to/Sidewalk");
  process.exit(1);
}
const dir = join(repo, "src/data/vending-legality");
const read = (f) => JSON.parse(readFileSync(join(dir, f), "utf8"));
const rules = read("restricted-streets.rules.json");
const geometry = read("restricted-streets.geometry.json");
const outlines = read("nyc-borough-outlines.json");
const sample = JSON.parse(readFileSync(join(repo, "src/data/sample-vendors.json"), "utf8"));

// The parser's own guard: refuse unless it is exactly the 190-row snapshot.
if (rules.rows.length !== 190 || rules.meta.counts.rows !== 190) {
  throw new Error(`expected 190 rows, got ${rules.rows.length}`);
}

const W = 2000;
const KX = Math.cos((40.7 * Math.PI) / 180);
const all = [];
const walk = (c) => (typeof c[0] === "number" ? all.push(c) : c.forEach(walk));
outlines.features.forEach((f) => walk(f.geometry.coordinates));
const minX = Math.min(...all.map((p) => p[0] * KX));
const maxX = Math.max(...all.map((p) => p[0] * KX));
const minY = Math.min(...all.map((p) => p[1]));
const maxY = Math.max(...all.map((p) => p[1]));
const S = W / (maxX - minX);
const H = Math.round((maxY - minY) * S);
const r1 = (n) => Math.round(n * 10) / 10;
const P = ([lon, lat]) => [r1((lon * KX - minX) * S), r1((maxY - lat) * S)];
const line = (pts) => "M" + pts.map((c) => P(c).join(" ")).join("L");

const boroughs = outlines.features.map((f) => {
  const g = f.geometry;
  const polys = g.type === "MultiPolygon" ? g.coordinates : [g.coordinates];
  return polys.flatMap((poly) => poly.map((ring) => line(ring) + "Z")).join("");
});

const byRow = new Map(geometry.features.map((f) => [f.properties.row_id, f]));
const rows = rules.rows.map((row) => {
  const f = byRow.get(row.id);
  if (!f) throw new Error(`no geometry for ${row.id}`);
  const g = f.geometry;
  const shape =
    g.type === "Point"
      ? { pt: P(g.coordinates) }
      : { d: g.coordinates.map(line).join("") };
  return {
    id: row.id,
    street: row.street_display,
    from: row.from_display,
    to: row.to_display,
    borough: row.borough,
    tier: row.match.tier,
    sch: row.schedule_id,
    sea: row.season_id,
    cite: row.rule_cite_display,
    // StreetRuleReport.jsx shows the side note only when /side/i matches it
    // ("east side only"); a bare "West" is half of a street's name, so only
    // those rows carry it
    ...(row.side_note && /side/i.test(row.side_note) ? { side: row.side_note } : {}),
    ...shape,
  };
});

// Hydrate schedules exactly the way src/lib/legality/data.js does.
const labels = rules.clock_labels;
const schedules = rules.schedules.map((s) => ({
  days: s.days.map((d) => (d === null ? null : { startRaw: labels[d[0]].raw, endRaw: labels[d[1]].raw })),
}));

// The main frame: Manhattan up to about 86th Street (lat 40.785) plus
// downtown Brooklyn, where the rows cluster. Same coordinate space; the page just uses a viewBox.
const [fx0, fy0] = P([-74.03, 40.785]);
const [fx1, fy1] = P([-73.93, 40.68]);
const frame = { x: fx0, y: fy0, w: r1(fx1 - fx0), h: r1(fy1 - fy0) };
const inFrame = (x, y) => x >= fx0 && x <= fx1 && y >= fy0 && y <= fy1;
const firstPoint = (r) => r.pt ?? r.d.slice(1).split("L")[0].split(" ").map(Number);
const framed = rows.filter((r) => inFrame(...firstPoint(r))).length;

// The app's sample carts (all invented: sample-vendors.json meta.note) whose
// spot is in the frame, in the file's order, with their own lon/lat for the
// spot check (spec-sidewalk 2) and the projected point for the pins.
const vendors = sample.vendors
  .map((v) => ({ id: v.id, name: v.name, ll: [v.lng, v.lat], pt: P([v.lng, v.lat]) }))
  .filter((v) => inFrame(...v.pt));
if (vendors.length !== 5) throw new Error(`expected 5 sample carts in the frame, got ${vendors.length}`);

const out = {
  source: {
    repo: "yogendrarau/Sidewalk",
    commit: "a180159",
    pdf: rules.meta.provenance.source,
    counts: rules.meta.counts,
  },
  w: W,
  h: H,
  frame,
  framed,
  // P's inverse: lon = (x / s + minX) / kx, lat = maxY - y / s (map units)
  proj: { kx: KX, minX, maxY, s: S },
  vendors,
  boroughs,
  rows,
  schedules,
  seasons: rules.seasons,
};

const dest = new URL("../src/app/(exp)/exp/_data/sidewalk.json", import.meta.url);
writeFileSync(dest, JSON.stringify(out));
const tiers = rows.reduce((m, r) => ((m[r.tier] = (m[r.tier] ?? 0) + 1), m), {});
console.log(`wrote ${dest.pathname}: ${rows.length} rows ${JSON.stringify(tiers)}, ${framed} in frame, ${W}x${H}`);
