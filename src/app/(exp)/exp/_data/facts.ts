/* The counts and dates in the project write-ups that don't already live in
 * another _data file, each with where it came from. Repos are
 * github.com/patriotsbreeze/* unless noted. */

export const VIZ = {
  // VizWeight TECHNICAL.md:312-330, the "vs Cal AI, 34 meals" rows: mean
  // energy error per meal 198.37 kcal for Cal AI and 98.87 for VizWeight,
  // weighed on a kitchen scale. docs/index.html:127 rounds them the same way.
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
};

export const RESOURCE_UPLOADS = {
  // hoohacksv2 public/uploads: 22 webcam test photos. 12 show a Red Bull
  // (looked at one by one); `md5sum | uniq -c` finds 9 byte-identical copies
  // of one of those shots.
  redBull: 12,
  sameFile: 9,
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
  // cba3 judge: patriotsbreeze/cmsc problem files (10 + 21 + 20); README
  cbaProblems: 51,
  cbaTests: 267,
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
