/* The counts and dates in the project write-ups that don't already live in
 * another _data file, each with where it came from. Repos are
 * github.com/patriotsbreeze/* unless noted. */

export const VIZ = {
  // VizWeight TECHNICAL.md:7 and :306-330 (Table 2 and Appendix A1), the
  // "vs Cal AI, 34 meals" rows, three-item meals weighed on a kitchen scale:
  // mean energy error per meal 198.37 kcal for Cal AI and 98.87 for
  // VizWeight (aggregate 75.36% vs 37.56%, p < 0.0001). docs/index.html:127-132
  // rounds and draws them the same way (198 and 99 kcal bars). The manuscript
  // is in submission. Left off the page on purpose (Brendan: only the
  // important numbers): lipids 102.48% vs 16.14%, protein 84.36% vs 41.42%,
  // carbohydrates 54.86% vs 56.87% (not significant), and SnapCalorie on 128
  // meals, energy 37.97% vs 19.95%.
  meals: 34,
  calAiOff: 198,
  vizOff: 99,
  // VizWeight/Resources/SRRefuse.json has 1,943 entries (TECHNICAL.md:275),
  // taken from field 53 of SR28's ABBREV.txt (TECHNICAL.md:277).
  refuseFoods: 1943,
  refuseField: 53,
  // `git log main`: 190 commits, 169 as patriotsbreeze and 21 as Brendan Lo,
  // both his. (All branches have 194, one of them a rebased duplicate and one
  // authored "Claude" on an unmerged branch, so main is the honest count.)
  mainCommits: 190,
  // First commit "Initial implementation: LiDAR nutritional tracking app",
  // 2026-06-09 23:55 -04:00. "Mark VizWeight as live in the App Store",
  // 2026-12-04 02:16 -06:00.
  firstCommit: "jun 9",
  onStore: "dec 4",
};

export const PICKLE = {
  // Pickleball-AI (private): first commit a6f9b69 "init" 2026-07-31; HANDOFF.md:74
  // "1.0.0 RELEASED on the App Store 2026-08-25", after one automated
  // guideline 3.1.2 rejection on 2026-08-21 for a missing Terms of Use link.
  firstCommit: "jul 31",
  onStore: "aug 25",
  // brendan, in chat, 2026-12-18: "i have 100 users for pickle ai", then
  // corrected to "100+ users" (round5 NOTES-brendan 2)
  users: "100+",
};

export const HEALTHAR = {
  // patriotsbreeze/HealthAR at 9ec85ee. Packages/RescueAudio/.../ClickGenerator.swift:9,
  // beatsPerMinute = 110 (the app's click track and BeatPulse.swift's beat).
  beat: 110,
  // Packages/RescueVision/.../CompressionRate.swift:95-96, "AHA 2025: 100 to
  // 120 a minute" (target 100...120); docs/research_brief.md:87, the same range.
  rate: [100, 120] as const,
  // Packages/RescueVision/.../TorsoMap.swift: alongTorso = 0.22 (the chest is
  // 22% of the way from the shoulders' middle to the hips') and
  // radiusFraction = 0.14 (the ring, about a palm). The file's own header:
  // "UNVALIDATED DEMO ESTIMATE".
  along: 0.22,
  radius: 0.14,
  // clinical/phrases.v1.json push_hard, "Push hard, at least two inches":
  // the manikin's chest sinks 5 cm (two inches) under a press.
  depthCm: 5,
};

export const SIDEWALK = {
  // yogendrarau/Sidewalk src/lib/legality/query.js:20-21, in his a180159:
  // ON_BLOCK_METERS = 25 and NEARBY_METERS = 120, the point report's bands
  // ("on a listed block", "a listed block is nearby")
  onBlockM: 25,
  nearbyM: 120,
};

export const RESOURCE_APP = {
  // hoohacksv2 components/MainApp.tsx:33 useState(250): every session starts
  // at 250 credits; the raffles cost purchaseRaffle(100), (1000), (10000).
  credits: 250,
  raffles: ["100", "1,000", "10,000"],
  // the resource captures (round4/B flow.mjs) post 4 test photos, so the
  // dashboard reads 4 items diverted; the pen's $3.00 is the stand-in
  // gemini answer typed into that run, not a model's.
  diverted: 4,
  penValue: "$3.00",
  // the map capture (round5 build/b5 mapflow.mjs, the same 4 test photos):
  // 4 pins on the map and "4 items" over its list
  pins: 4,
};

/* Read off the captures the stages show (under redesign/assets/ when they
 * were made), so the copy beside each one matches it. */
export const CAPTURED = {
  // vizweight/shot-answer-full.webp: "116 calories consumed" in the ring.
  vizKcal: 116,
  // vizweight-weigh capture ("Plate weight 359 g, the whole plate, food and
  // all") and VizWeight docs/index.html:97, the photo pin "Plate before 359 g"
  // on plate-before-700.webp, the same plate the stage shows.
  vizPlate: 359,
  // pickle-ai's game report capture (the app store "game hero" shot; it shows
  // sample-game footage, so only its counts are used): "15 detected · 8
  // measured · 5 graded".
  pickleDetected: 15,
  pickleMeasured: 8,
  pickleGraded: 5,
};

/* Numbers in the tier-2 lines. Each repeats a work.ts row's line, and that
 * row's `src` says where it came from. */
export const TIER2 = {
  // trader: src/app/(trader); README /trader section
  traderFirms: 24,
  traderSims: 30,
  // exitplan: ZHANGV25/gb10hack git log, 6 of 57 by patriotsbreeze
  exitMine: 6,
  exitTotal: 57,
  // rbac-hnsw: Similarity-RBAC, the permission mask is a uint64
  maskBits: 64,
  // dva-mcts: Test-Time-Scaling results/small_tree_exploitation.json
  dvaNodes: 30,
  dvaCalls: 21.48,
  dvaBaseline: 401,
  // monops-eq: Monops-Eq paper/main.pdf
  monopsPages: 51,
};

/* pickle-ai court, from pickle-ai.app's apps/web/src/components/CourtDiagram.astro
 * (header comment and :59): 44 x 20 ft, kitchen 7 ft each side of the net,
 * 2 in lines; the phone "just off the near sideline (a fence post, a tripod or
 * the floor), level with the middle of your half, facing across". The diagram
 * has no net height: 34 in at the centre and 36 in at the posts are from the
 * USA Pickleball official rulebook, section 2 (court and equipment). These are
 * geometry only; none of them is shown as text. */
export const COURT = { lengthFt: 44, widthFt: 20, kitchenFt: 7, lineIn: 2, netIn: 34, postIn: 36 };

/* proteus, the icml 2026 poster row. Every number is verbatim from its
 * openreview abstract (forum wZVHPYvc65, FM4LS workshop, ICML 2026), held as
 * airas-org/airas-papers-db data/fm4ls/2026.json: "831 curated
 * protein-PTM-drug triples spanning 48 kinases, 120 inhibitors, and 5 PTM
 * types" and "Zero-shot evaluation on 17 novel drugs yields 88.9% direction
 * accuracy". The pdf and poster were not read (openreview refused them here). */
export const PROTEUS = { triples: 831, newDrugs: 17, direction: "88.9%" };

/* force network: resume.ts ("Co-Founder & Software Lead", 2022 – Present,
 * "100+ game servers", "800+ users"); brendan, in chat, 2026-12-18: "this is
 * another project of mine: https://forcenetwork.cloud/ 800 users." 14 is his
 * age in 2022: the page header says 18 in 2026, and the round-4 line already
 * said "since i was 14". */
export const FORCE = { age: 14, servers: "100+", users: "800+" };
