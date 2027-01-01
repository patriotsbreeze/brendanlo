import { RULES } from "../../exp/_components/StreetMap";
import data from "../../exp/_data/sidewalk.json";
import { COMMIT_WALL, statusesAt } from "../../exp/_lib/street";

/* The street map /exp1 shows with no canvas, as a picture of its own: inline
 * it was two thirds of the page's html, for a map most visits never see
 * (the 3d city replaces it, and a lazy image that is never on screen is
 * never asked for). The same drawing as exp/_components/StreetMap.tsx at
 * the commit's minute, with street.module.css's colors and widths written
 * in, since a picture can't use the page's css. */

export const dynamic = "force-static";

type Row = (typeof data.rows)[number] & { d?: string; pt?: number[] };

// street.module.css [data-s]
const COLOR: Record<string, string> = {
  restricted_now: "#c0271c",
  restricted_later_today: "#c98a12",
  not_restricted_today: "#0d7a5f",
  out_of_season: "#7ba895",
  unknown: "#7b847f",
};
const WATER = "#17241e";
const FIXED = 'vector-effect="non-scaling-stroke"';

export function GET() {
  const f = data.frame;
  const rows = data.rows as Row[];
  const color = statusesAt(RULES, COMMIT_WALL).map((s) => COLOR[s]);

  // each path once, drawn again and again below (StreetMap does the same)
  const land = data.boroughs.map((d) => `<path d="${d}" ${FIXED}/>`).join("");
  const paths = rows.map((r, i) => (r.d ? `<path id="r${i}" d="${r.d}" ${FIXED}/>` : "")).join("");

  const map = (casing: number, line: number, r: number) => {
    const lines = rows.map((q, i) =>
      q.d
        ? `<use href="#r${i}" stroke="${color[i]}"/>`
        : `<circle cx="${q.pt![0]}" cy="${q.pt![1]}" r="${r}" fill="${color[i]}" stroke="${WATER}" stroke-width="1.5"/>`,
    );
    return (
      '<use href="#land" fill="#e2ebe3" stroke="#c3d2c6" stroke-width="1.5"/>' +
      `<use href="#paths" stroke="${WATER}" stroke-width="${casing}" stroke-linecap="round"/>` +
      `<g stroke-width="${line}" stroke-linecap="round">${lines.join("")}</g>`
    );
  };
  const frame = (stroke: string, w: number) =>
    `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="none" stroke="${stroke}" stroke-width="${w}" ${FIXED}/>`;

  // the five boroughs, top left, 30% of the width (.cityFig)
  const w = f.w * 0.3;
  const h = (w * data.h) / data.w;
  const at = `x="${f.x}" y="${f.y}" width="${w}" height="${h}"`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${f.w}" height="${f.h}" viewBox="${f.x} ${f.y} ${f.w} ${f.h}" fill="none">` +
    `<defs><g id="land">${land}</g><g id="paths">${paths}</g></defs>` +
    `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="${WATER}"/>` +
    map(6, 3.5, 2.6) +
    `<svg ${at} viewBox="0 0 ${data.w} ${data.h}"><rect width="${data.w}" height="${data.h}" fill="${WATER}"/>` +
    map(3.25, 1.75, 13) +
    frame(WATER, 4) +
    frame("#f29900", 1.5) +
    "</svg>" +
    `<rect ${at} stroke="#e2ebe3" stroke-width="1" ${FIXED}/>` +
    "</svg>";
  return new Response(svg, { headers: { "content-type": "image/svg+xml" } });
}
