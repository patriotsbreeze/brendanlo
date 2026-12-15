import type { Lesson } from "./types.ts";

/* Cognitive games: optiver's zap-n, imc's shl and neurolympics, arctic shores
 * at maven (and reportedly mako), all options' multitasking and reaction tests, and ctc's
 * ccat-style aptitude test. Firm notes from tradermath.org, checked against
 * criteria corp's ccat page, the shl and arctic shores sites, and the
 * psychology of working memory and task switching. */

export const cogLesson: Lesson = {
  area: "cog",
  title: "cognitive games",
  why:
    "optiver's zap-n (nine short games after the numerical tests: task switching, response conflict, pincode memory, code match, target number, sweet spot timing, pump, skyline planning, mystery figure), imc's shl inductive reasoning (and the neurolympics games it used before), the arctic shores games at maven (and, by some reports, mako), all options' multitasking and reaction tests, and ctc's aptitude test (most reports say criteria's ccat: 50 questions in 15 minutes) all measure the raw machinery a trader uses: how much you can hold in your head, how quickly you switch rules without making mistakes, how fast and accurately you compare things, and how flexibly you do arithmetic. there is less to learn here than on a maths test, but there is a lot to gain from familiarity. a lot of points on these tests are lost in the first minute of a game you have never seen, in errors just after a rule changes, and in time spent working out how to play. know how each game is scored, practise the exact format until the controls are automatic, and use the few techniques that really work: chunking, reading the cue first, comparing one feature at a time, and working back from the target.",
  tactics: [
    {
      title: "chunk digits into numbers, not lists",
      body:
        "you can hold only a handful of items at once, but a 2- or 3-digit chunk counts as one item, so turn 8 digits into three or four chunks and say them in a rhythm, like a phone number. to reverse, flip the order of the chunks and then read each chunk backwards. to sort, count how many of each digit as you rehearse. this one habit is most of the pincode game, and the same idea (group cells into one shape, boards into one line) covers imc's capture grid and akuna's board-memory questions.",
      example: "4 8 1 9 3 6 2 7 → 48 · 19 · 36 · 27; reversed: 27 · 36 · 19 · 48 read backwards → 72 63 91 84",
    },
    {
      title: "accuracy first, then rhythm",
      body:
        "in switching, conflict and go/no-go games an error costs far more than a 200 ms pause. adaptive games like neurolympics move the difficulty down after an error, and errors cluster just after a rule change. read the cue before the stimulus on every trial, keep a steady pace, and never speed up to make up for a mistake (that is when the next one comes).",
      example: "flanker: '< < > < <' with 'answer the middle': > . fix your eyes on the centre spot before the row appears",
    },
    {
      title: "work backward from the target",
      body:
        "for target-number games, do not try combinations left to right. list the few ways to build the target (its factor pairs, and one step from a round number), then ask which of your numbers already gives one piece and whether the rest can make the other piece. when nothing whole works, divide by a fraction.",
      example: "4 7 8 8 → 24: 24 = 4 × 6, and 7 − 8 ÷ 8 = 6, so (7 − 8 ÷ 8) × 4",
    },
    {
      title: "compare one feature at a time",
      body:
        "for code match, ctc's address lists, all options' pair-finding and its shape-match test, do not read everything. check in chunks of 2 or 3 characters, starting with where the differences are planted: lookalike characters (0 and O, 1 and l and I, 5 and S, 8 and B, rn and m), two neighbours swapped, one digit changed. for shapes, find one lopsided feature and see if it points the same way: a mirrored copy is never a match, and in tradermath's version neither is a turned one (reports differ on rotations, so check the instructions).",
      example: "7G4Q-B81S vs 7G4Q-B18S: the second half differs (81 vs 18), a swapped pair",
    },
    {
      title: "learn what each game scores in the practice round",
      body:
        "the practice round is free information. in tradermath's zap-n trainers, skyline is scored against the fewest moves possible and is not timed, so plan before moving, and mystery figure scores the number of guesses, so make each guess informative. in all options' multitasking test, wrong clicks and clicks with no question open cost points. ccat-style tests have no penalty for a wrong answer, so never leave one blank. read the instructions on the invite, because the vendor's rules beat anyone's notes, including these.",
    },
    {
      title: "pump: cash in at about half the highest pop",
      body:
        "balloon games (zap-n's pump, the arctic shores balloon) pay per pump and lose everything on a pop. if a colour is equally likely to pop anywhere from 1 to about N pumps, stopping at k pays k × (N − k)/N on average, which is highest at k = N/2. learn each colour's N from your first pops and update it: a few pops rarely include the very top, so N sits a bit above the highest pop you have seen. do not turn timid after a pop: the game looks at how you take risk and react to losses, and a sensible rule applied calmly is the best answer.",
      example: "pops seen at 9, 14 and 20 pumps → the highest of three pops is typically about 3/4 of the way up, so N ≈ 26 → cash in around 13",
    },
    {
      title: "plan before the first move, split the possibilities",
      body:
        "skyline is like the tower of hanoi: count the moves you need before you touch anything (3 discs take 7 moves, n discs 2^n − 1). mystery figure is like mastermind: pick each guess so that the feedback splits the remaining candidates as evenly as possible, and never make a guess whose feedback you could already predict.",
    },
    {
      title: "budget the aptitude tests",
      body:
        "ctc's 50 in 15 (if your invite is the ccat) is about 18 seconds a question, and criteria says fewer than 1% of takers answer all 50: bank the quick verbal and arithmetic items and guess on anything still stuck at 25 seconds. mako's 37 in 15 (24 s each) locks each answer. for shl inductive reasoning at imc, check rules in a fixed order (count, position, rotation, shading, size), name the answer before looking at the options, and strike any option that copies a panel you were given.",
    },
    {
      title: "set up the room",
      body:
        "a laptop with a real keyboard and mouse, a quiet room, notifications off and every other tab closed (some platforms flag tab switches). turn the sound on for all options' multitasking test, since its questions are spoken. take each game in one sitting, because some cannot be paused, and sit them when you are fresh, not after a day of other tests.",
    },
  ],
  skills: [
    {
      skill: "cog.memory",
      idea:
        "working memory holds a handful of items, but an item can be a chunk, so turn digits into fewer, bigger chunks and rehearse them as sounds (or a shape, for grids). everything else, reversing and sorting included, is done on the chunks.",
      method: [
        "as the digits flash, group them in twos or threes and hear them in a rhythm ('forty-eight, nineteen, thirty-six').",
        "say the chunks once more, silently, right after they disappear: one rehearsal holds them through the typing.",
        "reversed: reverse the order of the chunks, then read each chunk backwards, then check the count of digits.",
        "sorted: tally the digits as you rehearse (two 3s, one 7, ...), then type them low to high.",
        "grids (imc capture): see the target cells as one shape (an L, a diagonal, a 2 × 2 block) and do not look at the decoy colour at all.",
        "boards (akuna's letter-grid game asks later about earlier boards and your own picks): keep a one-line summary of each board and of each pick rather than trying to hold everything.",
      ],
      examples: [
        {
          q: "pincode: 5 8 2 9 1 4 7 flashes once. type it back.",
          a: "5829147",
          how: "chunk as 582 · 91 · 47 (or 58 · 29 · 147): three items, not seven.",
        },
        {
          q: "the same digits, reversed.",
          a: "7419285",
          how: "chunks 582 · 91 · 47 → order reversed: 47 · 91 · 582 → each read backwards: 74 · 19 · 285.",
        },
        {
          q: "the same digits, sorted from low to high.",
          a: "1245789",
          how: "tally while rehearsing: 1, 2, 4, 5, 7, 8, 9, one of each. with a repeat (say two 4s) the tally is what stops you dropping one.",
        },
      ],
      traps: [
        "trying to keep the digits as a picture, which fades within a couple of seconds",
        "reversing digit by digit from the end without chunks, which loses the middle",
        "dropping a repeated digit in sorted mode",
        "clicking a bright decoy cell in a grid game",
      ],
    },
    {
      skill: "cog.switch",
      idea:
        "a switch costs you only if you start reacting before you have read which rule is on. read the cue first and then the stimulus, every trial, and let speed come from key mappings you no longer have to think about, not from anticipating.",
      method: [
        "learn both mappings until they are automatic before the timed part (for example: parity rule, odd = left; size rule, under 5 = left).",
        "look where the cue appears and name the rule silently ('parity') before you look at the number.",
        "expect to be a little slower on a trial just after a switch; that is normal, so do not rush the next one to catch up.",
        "conflict games (flanker, simon): fix your eyes on the centre target. the side a stimulus appears on and the arrows around it mean nothing unless the rule says so.",
        "when a colour flips the rule (imc's align: blue means the middle arrow, red means the outer ones), say the rule in your head before the row appears.",
        "go/no-go (imc's link): hold back on non-targets just after a rule change, which is where impulsive presses happen.",
        "divided attention (all options' multitasking): the main task is your baseline score. answer an interruption quickly, write down any timed target, and go straight back.",
      ],
      examples: [
        {
          q: "cue 'parity', number 7. odd = left, even = right.",
          a: "left",
          how: "cue first, then 7 → odd → left. had the cue been 'size' with under 5 = left, the same 7 would be right.",
        },
        {
          q: "a red row: > > < > >. red means answer the outer arrows.",
          a: "right",
          how: "the outer arrows point right. habit pulls you to the middle one, so say 'red, outside' before you look.",
        },
        {
          q: "all options, spoken at 2:10: 'when the clock reads 2:50, what comes after 5, 9, 13, 17, 21?'",
          a: "25, clicked at 2:50",
          how: "solve it at once, write '2:50 → 25', return to the number lists, and click in the middle of that second.",
        },
      ],
      traps: [
        "pressing before reading the cue",
        "speeding up after an error, which is when errors cluster",
        "answering the side the stimulus is on rather than what it shows",
        "leaving a contacts or schedule overlay open while the main score stops",
      ],
    },
    {
      skill: "cog.speed",
      idea:
        "perceptual speed tests are search tasks. you win by checking the few places where differences hide, in a fixed order, instead of reading everything.",
      method: [
        "codes: compare in chunks of 2 or 3 characters from the left; strike options with the wrong length or the wrong first chunk first.",
        "know the planted differences: lookalike characters (0/O, 1/l/I, 5/S, 2/Z, 8/B, rn/m), two neighbours swapped, a single digit changed.",
        "address and data lists (ctc): numbers first, then suffixes (st, ave, way), then spelling. count the mismatches.",
        "shapes (all options' reaction test, 2.5 s each): pick one lopsided feature (the tab, the long arm) and check whether any of the four has it in the same place. a mirror image is never a match; whether a turned copy counts differs between reports (tradermath's trainer says it does not), so read the instructions.",
        "pairs in a list (all options): shortlist by the first two digits, then compare the last two. a wrong click costs points, so confirm before clicking.",
        "never let an item time out if a wrong answer costs nothing.",
      ],
      examples: [
        {
          q: "find the exact copy of 7G4Q-B81S: (a) 7G4Q-B8IS (b) 7G4O-B81S (c) 7G4Q-B18S (d) 7G4Q-B81S",
          a: "(d)",
          how: "chunk 7G4Q | B81S. (b) fails the first chunk (O for Q). in the second, (a) has I for 1 and (c) swaps 8 and 1.",
        },
        {
          q: "row: 5302, 5320, 7781, 5302, 7718. click the pair.",
          a: "both 5302s",
          how: "three numbers start 53; their endings are 02, 20, 02. 7781 and 7718 are a swapped-pair trap.",
        },
        {
          q: "the figure below the row is a mirror image of the third figure.",
          a: "no match",
          how: "the same outline is not enough: a mirrored copy puts the tab on the other side. decide on that one feature.",
        },
      ],
      traps: [
        "reading whole codes and losing your place",
        "accepting a mirror image, or a rotated copy when the rules say rotations differ",
        "missing a swapped pair of digits",
        "letting items time out when guessing is free",
      ],
    },
    {
      skill: "cog.target",
      idea:
        "do not search forward through combinations. start from the target, list the few ways to build it, then ask which pair of your numbers makes a piece you need. division by a small fraction solves most of the hands that look impossible.",
      method: [
        "list the target's factor pairs (24: 1 × 24, 2 × 12, 3 × 8, 4 × 6) and near neighbours (25 − 1, 20 + 4, 30 − 6).",
        "see whether one of your numbers is already in a pair, and whether the other three can make its partner.",
        "if not, combine two numbers into one (a + b, a − b, a × b, a ÷ b) and solve the smaller problem with three numbers.",
        "when no whole-number route works, look for a small fraction to divide by: 8 ÷ (3 − 8 ÷ 3) = 24, 6 ÷ (1 − 3 ÷ 4) = 24.",
        "spare 1s can multiply or divide anything for free, or shift a total by one.",
        "watch the round clock; if skipping is allowed, skip a hand after about 30 seconds rather than losing the round.",
      ],
      examples: [
        {
          q: "make 24 from 4, 7, 8, 8.",
          a: "(7 − 8 ÷ 8) × 4",
          how: "24 = 4 × 6. there is a 4, so make 6 from 7, 8, 8: 7 − 8 ÷ 8 = 6.",
        },
        {
          q: "make 24 from 3, 3, 8, 8.",
          a: "8 ÷ (3 − 8 ÷ 3)",
          how: "no whole-number route works. 24 = 8 ÷ (1/3), and 3 − 8/3 = 1/3.",
        },
        {
          q: "make 24 from 1, 5, 5, 5.",
          a: "5 × (5 − 1 ÷ 5)",
          how: "24 = 5 × 4.8, and 4.8 = 5 − 1/5.",
        },
        {
          q: "make 50 from 2, 3, 10, 12.",
          a: "(10 + 12 + 3) × 2",
          how: "50 = 2 × 25. there is a 2, so make 25 from 10, 12, 3: just add them.",
        },
      ],
      traps: [
        "trying every order left to right (there are thousands of expressions)",
        "forgetting division and fractions",
        "sinking a whole round into one hand: 458 of the 1820 hands of four cards from 1 to 13 cannot make 24 at all",
      ],
    },
  ],
  benchmarks: [
    "ccat format (reported for ctc, 50 in 15): the average test taker gets 24 right and fewer than 1% answer all 50 (criteria corp). firms publish no cutoff; prep sites aim for 40+, and so does /trader's ctc simulator.",
    "working memory: adults average about 7 digits forward ('seven plus or minus two'). with chunking, our target is 10 forward and 8 reversed or sorted on the pincode drills.",
    "target number (our target): a solvable four-number hand to 24 in under 15 seconds on average. 1362 of the 1820 four-card hands from 1 to 13 can make 24 (our count by computer), so if a drill only deals solvable hands, one that looks impossible usually needs a fraction.",
    "imc's shl inductive reasoning: tradermath's practice version is 20 items in 24 minutes (72 seconds each), harder items worth more and no going back; imc does not publish the real count (the interactive variant is reported at 15 in 18 minutes). aim to answer every item and get three quarters right.",
    "neurolympics (imc in earlier cycles): adaptive, and practice clones of it settle where you are right about 70% of the time, so expect to be wrong about 30% of the time. that is the design, not failure.",
    "all options' reaction test: 2.5 seconds a figure for 5 minutes. aim for no time-outs and 90%+ right.",
    "mako's aptitude test: 37 questions in 15 minutes, no penalty and no going back. answer all 37.",
    "zap-n publishes no scores or cutoffs: aim for no avoidable errors, a steady pace, and every game's controls known before the real thing.",
  ],
  routine: [
    "week 1, 15 minutes a day: 5 minutes of pincode (forward, reversed, sorted; start at 6 digits and add one after three in a row right), 5 minutes of target-number hands, 5 minutes of task switching. play once through every practice game your invite names.",
    "week 2, 20 minutes a day: the same, plus 5 minutes of code and shape matching. log every error by type (cue misread, lookalike, mirror, dropped digit) and drill the biggest one.",
    "week 3, 25 minutes a day: on alternate days either a full 50-in-15 aptitude mock (ccat style) or a 20-item shl inductive set; on the other days the full zap-n style set once through.",
    "week 4: short, sharp sessions only (10 to 15 minutes): full mocks of whatever tests your invite names, at the time of day you will sit them.",
    "test day: a 5-minute warm-up (one pincode set, two target hands), a real keyboard, a quiet room, notifications off, and one sitting.",
  ],
  resources: [
    { label: "tradermath: zap-n style trainers (task switch, pincode, code match, target number, pump, skyline and more)", url: "https://www.tradermath.org/online-assessments/cognitive-tests/lobby" },
    { label: "criteria corp: ccat prep, format and sample questions", url: "https://www.criteriacorp.com/candidates/ccat-prep" },
    { label: "shl: practice tests, including inductive reasoning", url: "https://www.shl.com/shldirect/en/practice-tests/" },
    { label: "tradermath: imc inductive reasoning practice", url: "https://www.tradermath.org/online-assessments/inductive-reasoning/lobby" },
    { label: "tradermath: all options multitasking practice", url: "https://www.tradermath.org/multitasking/dashboard" },
    { label: "tradermath: all options shape match practice", url: "https://www.tradermath.org/shape-match/dashboard" },
    { label: "arctic shores: what their game-based assessments measure", url: "https://www.arcticshores.com/" },
    { label: "human benchmark: number memory (digit span) test", url: "https://humanbenchmark.com/tests/number-memory" },
    { label: "4 numbers: make-24 practice with solutions", url: "https://www.4nums.com/" },
    { label: "chunking (wikipedia): why grouping digits raises your span", url: "https://en.wikipedia.org/wiki/Chunking_(psychology)" },
    { label: "task switching (wikipedia): switch costs and how cues help", url: "https://en.wikipedia.org/wiki/Task_switching_(psychology)" },
    { label: "eriksen flanker task (wikipedia)", url: "https://en.wikipedia.org/wiki/Eriksen_flanker_task" },
  ],
};
