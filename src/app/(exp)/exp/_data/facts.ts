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
