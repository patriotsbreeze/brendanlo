/* sidewalk.json for the browser: the 3d tile (_gl/city.ts) and the spot
 * check (spot.ts) share this one download, of about 20 KB gzip, and only
 * once either is needed.
 *
 * Fetched, not import()ed: the bundler keeps a failed import() failed for
 * the rest of the page view, so one lost request would leave the check dead
 * until a reload. The build gives the file a hashed name and a long cache
 * life, as it does for a chunk. */

export type Sidewalk = typeof import("../_data/sidewalk.json");

let got: Promise<Sidewalk> | null = null;

/** The data, once per page view; after a failure the next call asks again. */
export function loadSidewalk(): Promise<Sidewalk> {
  if (got) return got;
  const p = fetch(new URL("../_data/sidewalk.json", import.meta.url)).then((r) => {
    if (!r.ok) throw new Error(`sidewalk.json: ${r.status}`);
    return r.json() as Promise<Sidewalk>;
  });
  p.catch(() => (got = null));
  return (got = p);
}
