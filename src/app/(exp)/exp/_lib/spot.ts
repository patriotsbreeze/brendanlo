/* sidewalk's "check a spot": a port of street rules' queryPointReport
 * (yogendrarau/Sidewalk src/lib/legality/query.js:35-85, his commit
 * a180159) and the words of its report panel (StreetRuleReport.jsx), for
 * the page. This code comes with the page; the list's data comes later
 * (sidewalk.ts), in the one download the 3d tile uses too.
 *
 * The port exists because query.js imports data.js, which imports the
 * app's raw json files. The distance math is the app's own, vendored
 * unchanged (street-rules/geo.js), and so is the status (status.js). The
 * page decides every answer here, for the 3d tile and the flat map alike;
 * the scene only animates the matches it is handed. */

import { SIDEWALK } from "../_data/facts";
import { loadSidewalk, type Sidewalk as Data } from "./sidewalk";
import { pointToGeometryMeters } from "./street-rules/geo.js";
import { rowStatusAt } from "./street-rules/status.js";
import type { Status, Wall } from "./street";

type Row = Data["rows"][number] & { d?: string; pt?: number[]; side?: string };
type Geometry = Parameters<typeof pointToGeometryMeters>[1];

// query.js:20-21, ON_BLOCK_METERS and NEARBY_METERS (facts.ts)
const { onBlockM: ON_BLOCK_M, nearbyM: NEARBY_M } = SIDEWALK;
// geo.js EARTH_RADIUS_M: a degree of latitude, in metres
const DEG_M = (6371008.8 * Math.PI) / 180;

export type PointStatus = "on_listed_block" | "near_listed_block" | "no_listed_block_nearby";
export type Report = {
  status: PointStatus;
  /** every listed row within 120 m, nearest first: the app reports the
   * first five (MAX_MATCHES, :22); the card reads the nearest and the
   * tile lights them all */
  near: { i: number; d_m: number }[];
};
/** Where a check is: a sample cart (its index in sidewalk.json's vendors),
 * a named keyboard stop, or a tap on the map (map units). */
export type Where = { x: number; y: number; vendor: number | null; place?: string };

/** The report panel's words for one check, lowercased (the site's voice). */
export type Card = {
  off: boolean; // the app's off-list variant (.rules-report.off-list)
  cart: string | null; // the vendor block's name
  place: string | null; // a keyboard stop with no cart
  title: string;
  street: string | null;
  span: string | null;
  cite: string | null;
  body: string;
  side: string | null;
  caption: string;
  /** what the live region says once the card shows */
  say: string;
};

export type Spots = {
  /** metres per map unit (from the build script's projection) */
  m: number;
  /** the app's two bands, metres */
  r25: number;
  r120: number;
  vendors: { name: string; pt: number[] }[];
  /** the keyboard's six stops, in order (spec-sidewalk 1, keyboard) */
  stops: Where[];
  check(w: Where): Report;
  card(w: Where, r: Report, wall: Wall): Card;
};

// The app's strings, src/i18n/catalogs/marketplace.js (English), lowercased.
// SIDEWALK's capitals and "city's" straight quote follow the site's voice.
const T = {
  sampleVendorTitle: "street vendor", // :117
  ruleOnListTitle: "this block is on the city’s restricted list.", // :98
  ruleNearTitle: "a listed block is nearby.", // :99
  ruleNotOnListTitle: "this spot is not on the list sidewalk has.", // :100
  // :101-105, {{hours}} is StreetRuleReport.jsx:86-87's start and end joined by a dash,
  // written "to" here as the tile's readout does
  restricted_now: (h: string) =>
    `the published list shows vending restricted here right now, ${h}. restrictions can change, and other rules may also apply to this block.`,
  restricted_later_today: (h: string) =>
    `the published list shows vending restricted here later today, ${h}. restrictions can change, and other rules may also apply to this block.`,
  not_restricted_today: () =>
    "the published list shows no restricted hours here for today. it lists hours on other days. restrictions can change, and other rules may also apply to this block.",
  out_of_season: (s: string) =>
    `the published list restricts this block only during a season that is not active today (${s}). restrictions can change, and other rules may also apply.`,
  unknown: () =>
    "this block is on the published list, but sidewalk could not read its hours. treat it as restricted and check with the city.",
  // :106; the app's pair of em dashes is a pair of parentheses here, the
  // only change of wording
  ruleNotOnListBody:
    "not appearing on this list does not establish that vending is allowed here. other rules (sidewalk width, distance from doorways, bus stops, and school entrances) are not in this dataset. confirm with the responsible agency before you set up.",
  // :108
  ruleSideNote: (side: string) => `the list marks this entry “${side}”. this tool cannot tell which side of the street you are on.`,
};
const BODY: Record<Status, (x: string) => string> = T;

// The washington square stop (no cart): the spec's off-list spot inside
// the frame, 40.7308, -73.9973 (round5 sidewalk-spec/spots.mjs)
const WSQ = { place: "washington square park, no cart", ll: [-73.9973, 40.7308] };
// keyboard order (spec-sidewalk 1): south, so each press pans
const ORDER = ["sv-15", "sv-02", "sv-01", WSQ, "sv-13", "sv-08"] as const;

const low = (s: string) => s.toLowerCase().replace(/'/g, "’");

let loaded: Promise<Spots> | null = null;
export function loadSpots(): Promise<Spots> {
  if (loaded) return loaded;
  const p = loadSidewalk().then(make);
  p.catch(() => (loaded = null)); // the next press tries again
  return (loaded = p);
}

function make(data: Data): Spots {
  const { kx, minX, maxY, s } = data.proj;
  // the build script's P, inverted
  const ll = (x: number, y: number) => ({ lng: (x / s + minX) / kx, lat: maxY - y / s });
  const P = ([lng, lat]: number[]) => ({ x: (lng * kx - minX) * s, y: (maxY - lat) * s });
  const rows = data.rows as Row[];
  // each row's geometry back in lon/lat, once
  const geo: Geometry[] = rows.map((r) => {
    if (r.pt) {
      const q = ll(r.pt[0], r.pt[1]);
      return { type: "Point", coordinates: [q.lng, q.lat] };
    }
    return {
      type: "MultiLineString",
      coordinates: r
        .d!.split("M")
        .filter(Boolean)
        .map((sp) =>
          sp.split("L").map((c) => {
            const [x, y] = c.trim().split(/\s+/).map(Number);
            const q = ll(x, y);
            return [q.lng, q.lat];
          }),
        ),
    };
  });
  const vendors = data.vendors;

  const at = (w: Where) => {
    // a cart is checked at its own lon/lat, as selectVendor does
    const v = w.vendor === null ? null : vendors[w.vendor];
    return v ? { lng: v.ll[0], lat: v.ll[1] } : ll(w.x, w.y);
  };

  function check(w: Where): Report {
    const p = at(w);
    const near: Report["near"] = [];
    rows.forEach((_, i) => {
      const d = pointToGeometryMeters(p, geo[i]);
      if (d <= NEARBY_M) near.push({ i, d_m: Math.round(d * 10) / 10 });
    });
    near.sort((a, b) => a.d_m - b.d_m);
    const status: PointStatus = !near.length
      ? "no_listed_block_nearby"
      : near[0].d_m <= ON_BLOCK_M
        ? "on_listed_block"
        : "near_listed_block";
    return { status, near };
  }

  function card(w: Where, r: Report, wall: Wall): Card {
    const cart = w.vendor === null ? null : low(vendors[w.vendor].name);
    const place = w.place ?? null;
    const off = r.status === "no_listed_block_nearby";
    const title = off ? T.ruleNotOnListTitle : r.status === "near_listed_block" ? T.ruleNearTitle : T.ruleOnListTitle;
    const who = cart ?? place;
    if (off) {
      return {
        off,
        cart,
        place,
        title,
        street: null,
        span: null,
        cite: null,
        body: T.ruleNotOnListBody,
        side: null,
        caption: `no listed block within ${NEARBY_M} m.`,
        say: `${who ? who + ". " : ""}${title}`,
      };
    }
    // the nearest match, as StreetRuleReport's focusRow; its status at the
    // clock's minute (the panel's row_status, recomputed for each minute)
    const row = rows[r.near[0].i];
    const rs = rowStatusAt(
      data.schedules[row.sch] as Parameters<typeof rowStatusAt>[0],
      data.seasons[row.sea] as Parameters<typeof rowStatusAt>[1],
      wall,
    );
    const sea = data.seasons[row.sea];
    const hours = rs.today.startRaw !== null ? `${rs.today.startRaw} to ${rs.today.endRaw}` : "";
    const arg = rs.status === "out_of_season" ? `${sea.start_raw} to ${sea.end_raw}` : hours;
    const street = low(row.street);
    return {
      off,
      cart,
      place,
      title,
      street,
      span: low(`${row.from} to ${row.to}`),
      cite: low(row.cite),
      // "7 p.m.." in the app (its hours end in a period): one period here
      body: low(BODY[rs.status as Status](arg)).replace("..", "."),
      side: row.side ? low(T.ruleSideNote(row.side)) : null,
      caption: `${Math.round(r.near[0].d_m)} m from the nearest listed block.`,
      say: `${who ? who + ". " : ""}${title} ${street}.`,
    };
  }

  const stops: Where[] = ORDER.map((o) => {
    if (typeof o === "string") {
      const k = vendors.findIndex((v) => v.id === o);
      return { x: vendors[k].pt[0], y: vendors[k].pt[1], vendor: k };
    }
    return { ...P(o.ll), vendor: null, place: o.place };
  });

  return { m: DEG_M / s, r25: ON_BLOCK_M, r120: NEARBY_M, vendors, stops, check, card };
}
