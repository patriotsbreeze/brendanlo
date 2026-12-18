// Writes src/app/(exp)/exp/_data/commits.json: one real commit under each
// tier-1 stage on /exp (spec-final 3.6.3), shown as its own wall-clock time
// and its subject, verbatim.
//
//   node scripts/exp-commits.mjs                 # check, fetch, write
//   node scripts/exp-commits.mjs --cache=/tmp/x  # where the clones go
//
// Rules, each enforced here and the script stops on any miss:
// - the repo is patriotsbreeze's own and public on github (round 5
//   OVERRIDES 5). Public is asked of the github api with no token
//   (`private: false`); where that api can't be reached it falls back to an
//   anonymous `git ls-remote` with every credential helper switched off,
//   which only a public repo answers.
// - the commit's author is patriotsbreeze (name, or his noreply address).
// - the time is kept as the commit's own iso time with its own offset; the
//   page shows that wall clock and never converts it.
// pickle-ai has no line (a private repo). sidewalk has none: its repo is
// yogendrarau's team repo, not his. Clones are bare and blob-less.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src/app/(exp)/exp/_data/commits.json");
const OWNER = "patriotsbreeze";
const AUTHOR = /^(\d+\+)?patriotsbreeze@users\.noreply\.github\.com$/i;

// stage id → the commit, picked by hand from each repo's log
const PINS = [
  // "new logo!", 1:54 am (personal.md's pick)
  { stage: "vizweight", repo: "patriotsbreeze/VizWeight", sha: "830c268b7366fd16a3877a933ffe6021014d523f" },
  // "fixed pin drop (hopefully)", 5:08 am
  { stage: "resource", repo: "patriotsbreeze/hoohacksv2", sha: "bceee88b315375d55f96b3221e95437754f54edf" },
  // healthar: none. Its first commit ("Initial commit", 1:37 am) said nothing
  // about the night (round-5 review R5), and his other HealthAR commits are
  // 9 to 14 word sentences the word cap has no room for.
];

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const cache = arg("cache") ?? join(tmpdir(), "exp-commits");
mkdirSync(cache, { recursive: true });

// no prompts, no stored credentials: what answers is what anyone can read
const ANON = { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "", SSH_ASKPASS: "", GCM_INTERACTIVE: "never" };
const git = (args, opts = {}) =>
  execFileSync("git", ["-c", "credential.helper=", ...args], { encoding: "utf8", env: ANON, stdio: ["ignore", "pipe", "pipe"], ...opts });

async function isPublic(repo) {
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: { accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(8000),
    });
    // with no token a private repo is a 404
    if (r.status === 404) return { ok: false, how: "api 404" };
    if (r.ok) {
      const j = await r.json();
      return { ok: j.private === false && j.owner?.login?.toLowerCase() === OWNER, how: `api private=${j.private}` };
    }
  } catch {}
  try {
    git(["ls-remote", "--heads", `https://github.com/${repo}`]);
    return { ok: true, how: "anonymous ls-remote" };
  } catch {
    return { ok: false, how: "anonymous ls-remote refused" };
  }
}

const commits = {};
let bad = 0;
for (const { stage, repo, sha } of PINS) {
  const fail = (why) => {
    console.error(`  ${stage}: ${why}`);
    bad++;
  };
  if (repo.split("/")[0].toLowerCase() !== OWNER) {
    fail(`${repo} is not ${OWNER}'s`);
    continue;
  }
  const pub = await isPublic(repo);
  if (!pub.ok) {
    fail(`${repo} is not public (${pub.how})`);
    continue;
  }
  const dir = join(cache, `${repo.replace("/", "_")}.git`);
  if (existsSync(dir)) git(["-C", dir, "fetch", "-q", "origin", "+refs/heads/*:refs/heads/*"]);
  else git(["clone", "-q", "--bare", "--filter=blob:none", `https://github.com/${repo}`, dir]);
  const [full, name, email, time, subject] = git(["-C", dir, "show", "-s", "--format=%H%x00%an%x00%ae%x00%aI%x00%s", sha])
    .trim()
    .split("\0");
  if (full !== sha) {
    fail(`${sha} not found in ${repo}`);
    continue;
  }
  if (name.toLowerCase() !== OWNER && !AUTHOR.test(email)) {
    fail(`${sha.slice(0, 7)} is by ${name}, not ${OWNER}`);
    continue;
  }
  commits[stage] = { repo, sha, time, subject };
  console.log(`  ${stage}: ${repo}@${sha.slice(0, 7)} ${time} ${JSON.stringify(subject)} (public: ${pub.how})`);
}
if (bad) {
  console.error(`${bad} pin(s) failed; ${OUT} not written`);
  process.exit(1);
}
writeFileSync(OUT, `${JSON.stringify({ by: "scripts/exp-commits.mjs", commits }, null, 2)}\n`);
console.log(`wrote ${OUT}`);
