/* The kinds of question the memory engine (_lib/engines/memory.ts) tags,
 * keyed by "skill.tag", with the name the stats show. Stored with each
 * answer, so a key is never renamed or reused. Imports nothing: the stats
 * page loads it. */

export const MEMORY_KINDS: Readonly<Record<string, string>> = {
  "cog.memory.forward-code": "a code, typed back as shown",
  "cog.memory.forward-digits": "digits, typed back as shown",
  "cog.memory.reverse-code": "a code, typed back reversed",
  "cog.memory.reverse-digits": "digits, typed back reversed",
  "cog.memory.sorted-up": "digits, typed back smallest first",
  "cog.memory.sorted-down": "digits, typed back largest first",
  "cog.speed.pick-match": "pick the exact code",
  "cog.speed.count-matches": "count the exact codes",
  "cog.target.make-target": "which expression makes the target",
  "cog.target.fill-box": "what number goes in the box",
  "cog.switch.boxes-pick": "boxed numbers, pick the answers",
  "cog.switch.boxes-count": "boxed numbers, count the yeses",
  "cog.switch.pairs-pick": "letter-number pairs, pick the answers",
  "cog.switch.pairs-count": "letter-number pairs, count the yeses",
};
