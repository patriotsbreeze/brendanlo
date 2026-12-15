import type { Lesson } from "./types.ts";

/* Mental math: Optiver 80 in 8, Flow Traders 60 in 6, All Options 80 in 8,
 * Akuna 80 in 8 (typed), Maven 50 in 5 (typed), PEAK6's oral round and Five
 * Rings. Every worked line here is checked arithmetic; keep it that way. */
export const mathLesson: Lesson = {
  area: "math",
  title: "mental math",
  why:
    "arithmetic on a clock is the first filter at most trading firms. Optiver's 80 in 8 is 80 multiple-choice questions in 8 minutes, 4 choices, +1 right, and picking an answer moves you on with no skipping. tradermath and at least one candidate report −2 for a wrong answer; most other prep sites say −1, and Optiver publishes neither, so train for −2. Flow Traders' 60 in 6 (80 in 8 in some offices) is +1 / −1 with blanks scoring 0 and no going back. All Options gives some roles an 80 in 8 with no scratch paper. Akuna's older 80 in 8 and Maven's 50 in 5 are typed, and Maven's page is slow to click through. all of these come to about 6 seconds a question. PEAK6 reads about 30 questions aloud in 4 minutes in the first interview, and Five Rings has a typed OA plus a rapid-fire screening call. none of it is hard math: + − × ÷, decimals, fractions, percents, squares and 'a ∘ ? = c'. what separates people is never slipping, because the wrong choices are built from the slips people make under pressure: a moved decimal point, a dropped borrow, the sum offered for the difference. at −2, a wrong answer is a 3-point swing against a right one.",
  tactics: [
    {
      title: "click only when it pays: do the negative-marking math once",
      body: "Optiver's 80 in 8 has 4 choices and is reported as +1 right, −2 wrong (some prep sites say −1). at −2 a blind guess is worth ¼ × 1 + ¾ × (−2) = −1.25, a guess between 3 is −1, and even a 50/50 is −0.5: you need to be at least 2/3 sure before a click pays. there is no skip button there, so the fix is not guessing better, it is getting to certain faster (next tactic). at −1, as on Flow Traders' 60 in 6 (+1 / −1, blank 0), a blind guess is −0.5 and a 50/50 breaks even, so on Flow leave it blank unless you have cut it to two and lean one way. on typed tests with no reported penalty (Akuna, Maven, Five Rings) always enter your best answer.",
      example: "at −2: blind −1.25 · one ruled out −1 · 50/50 −0.5 · break-even at 2/3 sure. at −1: blind −0.5 · 50/50 0",
    },
    {
      title: "read the four choices first, then compute only what tells them apart",
      body: "the wrong options are made from slips: the decimal point moved (0.14 vs 0.014), the last digit nudged (249 vs 247), a borrow dropped (239), the operation swapped (the sum for a difference). so get the size (count zeros and decimal places) and the last digit, which take a second each. if exactly one option matches both, that is a certain answer, not a guess. only when the options share size and last digit (23.8 × 16.7: every option ends in 6, all within 1 of each other) do you need the whole calculation.",
      example: "735 − 486 → last digit 15 − 6 = 9, size ≈ 740 − 490 = 250 → 249, not 239 or 1221",
    },
    {
      title: "strip zeros and decimal points, multiply the digits, then put the size back",
      body: "for anything with decimals or trailing zeros, split the digits from the size. multiply or divide the bare digits, then count powers of ten once: each decimal place is −1, each trailing zero +1. this beats the decimal-shift distractor, the most common trap on every one of these tests.",
      example: "0.7 × 6000 × 60 → 7 × 6 × 6 = 252; tens: −1 + 3 + 1 = +3 → 252,000",
    },
    {
      title: "learn the fraction table cold",
      body: "once you know these, converting fractions is recall, not arithmetic, and they turn up in fraction, decimal, percent and division questions alike. sevenths cycle the digits 142857 (2/7 = .285714, 3/7 = .428571), ninths repeat the numerator (4/9 = .444…), elevenths repeat 9 × the numerator (3/11 = .2727…), eighths are multiples of .125.",
      example: "1/7 .1429 · 1/8 .125 · 1/9 .1111 · 1/11 .0909 · 1/12 .0833 · 1/13 .0769 · 1/14 .0714 · 1/15 .0667 · 1/16 .0625",
    },
    {
      title: "a ∘ ? = c: undo it, don't solve it",
      body: "missing-number questions are the same arithmetic run backwards. a + ? = c is c − a (count up from a); a − ? = c is a − c; a × ? = c is c ÷ a; a ÷ ? = c is a ÷ c. when both sides are products (a × b = c × ?), cancel before you multiply anything. then plug the answer back in: it is one operation.",
      example: "38 × 2 = 4 × ? → 4 is 2 × 2, so ? = 38 ÷ 2 = 19",
    },
    {
      title: "use a shortcut when the numbers invite one",
      body: "a few patterns cover most of the products: two numbers the same distance from a round middle (difference of squares), both near 100 (the base method), a square ending in 5, × 25 as × 100 ÷ 4, × 11 by adding the digits, × 97 as × 100 minus a bit. spot the pattern in the first half-second; if there isn't one, split the easier number.",
      example: "47 × 53 = 50² − 3² = 2491 · 97 × 94 = (97 − 6)|(3 × 6) = 9118 · 65² = (6 × 7)|25 = 4225 · 36 × 25 = 3600 ÷ 4 = 900",
    },
    {
      title: "percent: swap the numbers or come down from 100",
      body: "x% of y equals y% of x, so do whichever is easy. big percents are easier from the top: 94% is 100% minus 6%. and know the fraction percents: 12.5% = 1/8, 37.5% = 3/8, 62.5% = 5/8, 87.5% = 7/8, 16⅔% = 1/6, 6.25% = 1/16.",
      example: "16% of 25 = 25% of 16 = 4 · 94% of 250 = 250 − 15 = 235",
    },
    {
      title: "pace: 6 seconds is the average, not the limit",
      body: "80 in 8, 60 in 6 and 50 in 5 all give 6 s a question. bank time on the easy ones (+, −, simple ×) at 3–4 s so decimals and products can take 10. look at the clock at checkpoints, not every question. on Flow Traders, where a blank costs nothing and you can't go back, give a question about 10 s and leave it blank if it isn't close. on Optiver there is no skip, so commit to the cheapest route to a certain answer and move.",
      example: "80 in 8 checkpoints: 20 done by 2:00 · 40 by 4:00 · 60 by 6:00",
    },
    {
      title: "make typing and listening cost nothing",
      body: "on typed tests (Akuna, Maven, Five Rings) the keyboard is part of the clock. practise the minus sign, the fraction key and moving to the next box until they are automatic, and type the leading digits while you finish the last one. Maven's real page makes you scroll and click into each box, so train to 50 in 4 minutes on a fast page to fit 50 in 5. for PEAK6's oral round, say the numbers back to yourself once as you hear them, answer aloud, and don't ask for repeats: they eat the clock.",
      example: "Maven: 3–4 s of thinking + 1–3 s of clicking ≈ 6 s a question",
    },
    {
      title: "train accuracy before speed, and keep an error log",
      body: "with −2 a wrong answer, careful beats fast: 65 right and 2 wrong beats 72 right and 6 wrong. write down every miss by type (decimal place, borrow, sign, a times-table fact, a misread operation) and drill that type the next day. two or three kinds of slip usually account for almost all of someone's errors.",
      example: "65 − 2 × 2 = 61 beats 72 − 6 × 2 = 60",
    },
  ],
  skills: [
    {
      skill: "math.add",
      idea: "add from the left, holding one running total, and round to dodge carries.",
      method: [
        "keep the bigger number whole; add the other's hundreds, then tens, then ones, so the answer comes out in the order you type it.",
        "if the ones carry (8 + 7), round the second number up to a ten and take the difference back off: 467 + 298 = 467 + 300 − 2.",
        "with decimals, pad both to the same number of places first: 4.75 + 2.8 = 4.75 + 2.80.",
        "on multiple choice: the last digit is the last digits' sum mod 10; with a rough size that usually picks the answer alone.",
      ],
      examples: [
        { q: "467 + 298", a: "765", how: "467 + 300 = 767, minus 2." },
        { q: "9490 + 228", a: "9718", how: "size about 9700 rules out 10718, but 9708 also ends in 8, so check the tens too: 9 + 2 = 11, write 1. that leaves 9718." },
        { q: "1859 + 852.1", a: "2711.1", how: "add the whole numbers (2711) and carry the .1 across untouched." },
        { q: "4.75 + 2.8", a: "7.55", how: "pad to 2.80 and add hundredths: 475 + 280 = 755." },
      ],
      traps: [
        "a dropped carry in a middle column (9618 for 9718)",
        "lining up last digits instead of decimal points when only one number has decimals",
        "the off-by-1000 option when you carry twice",
      ],
    },
    {
      skill: "math.sub",
      idea: "count up from the smaller number instead of borrowing, or slide both numbers so the one you subtract is round.",
      method: [
        "count up: from the smaller number to the next round one, then on to the bigger, and add the hops: 486 → 500 is 14, 500 → 735 is 235, so 735 − 486 = 249.",
        "or slide: add the same amount to both so the subtracted one is round: 735 − 486 = 749 − 500.",
        "if the second number is bigger, swap them, subtract, and write the minus sign first (Maven's typed test is full of these).",
        "signs: a − (−b) is a + b, and −a + b is −(a − b) when a is bigger.",
      ],
      examples: [
        { q: "735 − 486", a: "249", how: "count up 14 + 235. the 239 option is the borrow slip, 1221 is the sum." },
        { q: "3459 − 5758", a: "−2299", how: "5758 − 3459 = 5799 − 3500 = 2299, then the minus sign." },
        { q: "−6742 + 3714", a: "−3028", how: "rewrite as −(6742 − 3714)." },
        { q: "783 − 78, read aloud", a: "705", how: "783 − 80 = 703, then add back 2." },
      ],
      traps: [
        "a borrow slip that lands exactly 10 off (239 for 249)",
        "forgetting the minus sign when the second number is bigger",
        "the sum offered as a choice for a difference",
        "double negatives: 0.4 − (−0.4) is 0.8",
      ],
    },
    {
      skill: "math.mul",
      idea: "break one number into a round number plus or minus a small one, and work left to right.",
      method: [
        "split the bigger number: 47 × 8 = 40 × 8 + 7 × 8 = 320 + 56 = 376.",
        "near a round number, overshoot and come back: 8 × 97 = 800 − 24; 19 × 36 = 720 − 36 = 684.",
        "× 5 is × 10 ÷ 2; × 25 is × 100 ÷ 4; × 125 is × 1000 ÷ 8 (48 × 125 = 6000).",
        "× 11: write the outer digits with their sum in the middle, carrying if it reaches 10 (72 × 11 = 792).",
        "halve and double when one number is even and the other ends in 5: 16 × 35 = 8 × 70; 14 × 45 = 7 × 90 = 630.",
      ],
      examples: [
        { q: "8 × 97", a: "776", how: "800 − 8 × 3 = 800 − 24." },
        { q: "36 × 25", a: "900", how: "× 100 ÷ 4: 3600 ÷ 4." },
        { q: "16 × 35", a: "560", how: "halve 16, double 35: 8 × 70." },
        { q: "85 × 11", a: "935", how: "8, then 8 + 5 = 13, then 5: the 1 carries into the 8, so 935." },
      ],
      traps: [
        "the × 11 carry (85 × 11 is 935, not 8135)",
        "a right last digit with the wrong tens: check the size too",
        "× 0.25 is ÷ 4, not × 4",
      ],
    },
    {
      skill: "math.div",
      idea: "turn division into a multiplication you know, and cancel before you divide.",
      method: [
        "cancel common zeros and factors first: 1,620,000 ÷ 18,000 = 1620 ÷ 18.",
        "split the number into chunks the divisor goes into cleanly: 684 ÷ 9 = (630 + 54) ÷ 9 = 70 + 6.",
        "÷ 5 is × 2 ÷ 10; ÷ 25 is × 4 ÷ 100; ÷ 125 is × 8 ÷ 1000 (3000 ÷ 125 = 24).",
        "near a round number: 597 ÷ 3 = 600 ÷ 3 − 3 ÷ 3.",
        "brackets first, always: 684 ÷ (54 ÷ 6) is 684 ÷ 9.",
        "check on multiple choice: the answer × the divisor must end in the same digit as the number you divided.",
      ],
      examples: [
        { q: "684 ÷ (54 ÷ 6)", a: "76", how: "the bracket is 9; 684 = 630 + 54, so 70 + 6." },
        { q: "1,620,000 ÷ 18,000", a: "90", how: "drop three zeros from each: 1620 ÷ 18 = 90." },
        { q: "340 ÷ 25", a: "13.6", how: "× 4 then ÷ 100: 1360 ÷ 100." },
        { q: "597 ÷ 3", a: "199", how: "600 ÷ 3 = 200, minus 1." },
      ],
      traps: [
        "dropping a different number of zeros from top and bottom",
        "doing the outer division before the bracket",
        "÷ 0.5 doubles: 30 ÷ 0.5 is 60, not 15",
      ],
    },
    {
      skill: "math.dec",
      idea: "do it in whole numbers, then place the point by counting decimal places or powers of ten.",
      method: [
        "+ and −: pad to the same number of places and work in whole units: 0.33 − 0.025 is 330 − 25 thousandths.",
        "×: drop the points, multiply, then give the answer as many decimal places as the two numbers had together: 0.3 × 0.07 → 21, 3 places → 0.021.",
        "÷: move the point in both numbers until the divisor is whole: 4.2 ÷ 0.06 = 420 ÷ 6.",
        "chains: multiply the digits, net the powers of ten in one step.",
        "when two options differ by a factor of 10, settle it by rounding: 0.3 × 0.07 is about 0.3 × 0.1 = 0.03, so 0.021, not 0.21.",
      ],
      examples: [
        { q: "0.55 + ? = 0.69", a: "0.14", how: "69 − 55 = 14 hundredths. the choices were 0.14 / 0.16 / 0.014 / 0.016: only place value and the last digit matter." },
        { q: "0.33 − 0.025", a: "0.305", how: "330 − 25 = 305 thousandths." },
        { q: "0.02 × 70 × 6000", a: "8400", how: "2 × 7 × 6 = 84; tens: −2 + 1 + 3 = +2, so 8400." },
        { q: "23.8 × 16.7", a: "397.46", how: "23.8 × 16 = 380.8, plus 23.8 × 0.7 = 16.66. every option ended in 6 and sat within 1, so this one has to be computed." },
        { q: "4.2 ÷ 0.06", a: "70", how: "move both points two places: 420 ÷ 6." },
      ],
      traps: [
        "decimal shifts are the most common distractor on every test",
        "0.03² is 0.0009, not 0.009",
        "in sums, lining up last digits instead of the points",
      ],
    },
    {
      skill: "math.frac",
      idea: "know the common fractions as decimals on sight, and add with the smallest common denominator, not the product.",
      method: [
        "learn the table in the tactics (1/7 to 1/16, and the multiples of sevenths, eighths, ninths and elevenths).",
        "+ and −: use the least common denominator: 5/6 − 3/4 = 10/12 − 9/12 = 1/12.",
        "×: cancel across before multiplying: 4/9 × 3/8 = 1/3 × 1/2 = 1/6.",
        "÷: flip the second and multiply: 3/4 ÷ 9/8 = 3/4 × 8/9 = 2/3.",
        "compare by cross-multiplying: 5/8 vs 7/11 is 5 × 11 = 55 vs 7 × 8 = 56.",
        "give typed answers in lowest terms unless told otherwise.",
      ],
      examples: [
        { q: "? − 1/12 = 5/6", a: "11/12", how: "5/6 is 10/12; add 1/12." },
        { q: "2/3 − ? = 1/4", a: "5/12", how: "8/12 − 3/12." },
        { q: "(1/4) × (9/3)", a: "3/4", how: "9/3 is 3 before anything else." },
        { q: "which is bigger, 5/8 or 7/11?", a: "7/11", how: "cross-multiply: 55 < 56." },
        { q: "3/16 as a decimal", a: "0.1875", how: "1/16 = 0.0625, times 3." },
      ],
      traps: [
        "adding tops and bottoms (1/2 + 1/3 is 5/6, not 2/5)",
        "a typed 6/8 where 3/4 is expected",
        "1/7 = 0.142857… repeats; 0.14 is a rounded trap",
      ],
    },
    {
      skill: "math.pct",
      idea: "build any percent from 10%, 5% and 1%, or swap the numbers, or come down from 100%.",
      method: [
        "10% moves the point one place, 5% is half of that, 1% moves it two: 35% of 240 = 3 × 24 + 12.",
        "swap: x% of y = y% of x, so 8% of 50 is 50% of 8.",
        "complement for big percents: 94% of 250 = 250 − 6% of 250.",
        "fraction percents: 12.5% = 1/8, 37.5% = 3/8, 62.5% = 5/8, 87.5% = 7/8, 33⅓% = 1/3, 6.25% = 1/16.",
        "up x% then down x% leaves you x²/100 percent lower (up 20%, down 20% → 96%).",
        "tiny percents: start from 1% and scale: 1% of 62 is 0.62.",
      ],
      examples: [
        { q: "35% of 240", a: "84", how: "10% is 24, so 30% is 72, plus 5% = 12." },
        { q: "94% of 250", a: "235", how: "6% of 250 is 15; 250 − 15. the 240 and 247.5 options are 96% and 99%." },
        { q: "16% of 25", a: "4", how: "swap: 25% of 16." },
        { q: "0.4% of 62", a: "0.248", how: "1% is 0.62, so 0.4% is 0.248. 2.48 and 24.8 are decimal-shift traps." },
        { q: "37.5% of 64", a: "24", how: "3/8 of 64: 8 × 3." },
      ],
      traps: [
        "decimal-shift options on small percents",
        "near-miss percents among the choices (96% or 99% of the number)",
        "x% up then x% down is not back to the start",
      ],
    },
    {
      skill: "math.sq",
      idea: "know squares to 30 (better 50) and powers of 2 to 2^20 by heart; get the rest from a nearby square.",
      method: [
        "ends in 5: n5² is n × (n + 1) followed by 25: 65² = 42|25; 6.5² = 42.25.",
        "near a known square: (a ± b)² = a² ± 2ab + b²: 37² = 1600 − 240 + 9; 52² = 2500 + 200 + 4 = 2704.",
        "near 50: (50 ± k)² is (25 ± k) hundreds plus k²: 53² = 2809, 47² = 2209.",
        "below 1, squaring shrinks and rooting grows: 0.03² = 0.0009 (double the decimal places), and for x between 0 and 1, x² < x < √x.",
        "powers: 2^10 = 1024, so 2^20 ≈ a million; compare powers on a common base: 4^7 = 2^14.",
        "square roots: bracket between two squares and step by the gap ÷ (2 × the root): √2000 ≈ 45 − 25/90.",
      ],
      examples: [
        { q: "6.5²", a: "42.25", how: "6 × 7 = 42, then 25, then place the point: 42.25." },
        { q: "37²", a: "1369", how: "(40 − 3)² = 1600 − 240 + 9. the last digit must be 9 (7² = 49), which kills 1365 and 1385." },
        { q: "which is largest: 7^4, 6^5, 5^6 or 4^7?", a: "4^7", how: "4^7 = 2^14 = 16,384 just beats 5^6 = 15,625; 6^5 = 7776 and 7^4 = 2401." },
        { q: "√2000 to one decimal", a: "44.7", how: "45² = 2025 is 25 over; step back 25 ÷ 90 ≈ 0.28, so about 44.72." },
      ],
      traps: [
        "near-miss squares among the choices: check the last digit",
        "0.03² is 0.0009",
        "an exponent that renders ambiguously (22² read as 2^22)",
      ],
    },
    {
      skill: "math.big",
      idea: "pick the shortcut from how the two numbers relate: same distance from a middle, both near 100, same tens digit; otherwise split the friendlier one.",
      method: [
        "same distance from a round middle: a × b = middle² − distance²: 47 × 53 = 50² − 3²; 26 × 28 = 27² − 1.",
        "both near 100: take one's shortfall off the other, then multiply the shortfalls: 97 × 94 → 91|18. above 100 the same with pluses: 104 × 108 → 112|32 = 11,232.",
        "same tens digit and ones adding to 10: tens × (tens + 1), then ones × ones: 43 × 47 = 20|21.",
        "otherwise split the friendlier number: 23 × 34 = 23 × 30 + 23 × 4 = 690 + 92 = 782.",
        "estimate first so you know the size, and on multiple choice check the last digit (it's the ones digits' product mod 10).",
      ],
      examples: [
        { q: "47 × 53", a: "2491", how: "50² − 3² = 2500 − 9." },
        { q: "97 × 94", a: "9118", how: "shortfalls 3 and 6: 97 − 6 = 91, 3 × 6 = 18, so 9118." },
        { q: "43 × 47", a: "2021", how: "4 × 5 = 20, 3 × 7 = 21: 2021." },
        { q: "17 × 93", a: "1581", how: "17 × 100 − 17 × 7 = 1700 − 119." },
        { q: "88 × 87", a: "7656", how: "base 100 with big shortfalls: 88 − 13 = 75, 12 × 13 = 156, so 7500 + 156." },
      ],
      traps: [
        "when the shortfalls' product has three digits, it carries into the hundreds (88 × 87 is 7656, not 75156)",
        "difference of squares only works when the numbers are equally far from the middle",
        "a dropped cross term in a split",
      ],
    },
    {
      skill: "math.missing",
      idea: "undo the operation instead of solving an equation in your head; with products on both sides, cancel first.",
      method: [
        "a + ? = c → c − a, by counting up from a.",
        "a − ? = c → a − c; ? − a = c → c + a.",
        "a × ? = c → c ÷ a, written as a fraction and cancelled: 90 ÷ 1125 = 2/25.",
        "a ÷ ? = c → a ÷ c; ? ÷ a = c → c × a.",
        "a × b = c × ? → a × b ÷ c, cancelling c against a or b before multiplying.",
        "sanity check the size: if a is big and c small, the missing factor is below 1.",
      ],
      examples: [
        { q: "1125 × ? = 90", a: "0.08", how: "90/1125: divide both by 45 → 2/25 = 0.08. check: 1125 × 0.08 = 90." },
        { q: "2 × 232 = 16 × ?", a: "29", how: "cancel the 2 into the 16: 232 ÷ 8." },
        { q: "? ÷ 0.25 = 36", a: "9", how: "? = 36 × 0.25 = 36 ÷ 4." },
        { q: "748 − ? = 469", a: "279", how: "count up from 469: 31 to 500, 248 to 748." },
      ],
      traps: [
        "multiplying out both sides instead of cancelling",
        "inverting the wrong way (a ÷ ? = c is a ÷ c, not c ÷ a)",
        "an answer above 1 for 1125 × ? = 90: recheck",
      ],
    },
  ],
  benchmarks: [
    "Optiver 80 in 8 (reported +1 / −2, no skip): Optiver publishes no cut-off. recent prep sites put a pass at about 55 net and 65–70+ as competitive; older candidate reports range from about 45 to 54. /trader counts a net 60 (75% of the maximum) as ready; get there with almost no errors rather than by racing.",
    "at +1 / −2, 70 attempts at 95% accuracy net about 60; the same 70 at 85% net under 40. accuracy is the score.",
    "Flow Traders 60 in 6 (+1 / −1, blanks 0): the same 6 s pace; /trader's target is a net 42 (70%), with blanks where you would otherwise guess. Flow Traders publishes no pass mark.",
    "Akuna 80 in 8 typed (older format) and All Options 80 in 8: 6 s a question on average is the pace tradermath gives; put in a best guess and move on from anything that will take more than about 8 s.",
    "Maven 50 in 5 typed: be able to do 50 in 4 minutes on a fast page, so the real page's 1–3 s of clicking per question still fits (tradermath); /trader's strong score is 40 of 50.",
    "PEAK6 oral round: about 30 questions in 4 minutes read aloud, roughly 8 s each including hearing the question (tradermath); /trader's strong score is 23 of 30.",
    "Five Rings screening call: 15–30 s per question including the reading, for things like √2000 ≈ 44.7 or 51 ÷ 123 ≈ 0.415; on its typed OA, under 30 s average on 60-second questions (tradermath).",
    "zetamath / Zetamac standard game (2 minutes, + − × ÷ on 2–100 and 2–12 × 2–100): no firm publishes a Zetamac bar. prep guides put roughly 45–55 as workable, 55–70 as competitive and 70+ as strong, and one 8-week plan climbs 30+, 50+, 65+, 75+. Maven's own prep advice recommends timed Zetamac practice. it builds raw speed but has no decimals, fractions or negative marking, so it is the base, not the test.",
  ],
  routine: [
    "week 1, 25 min a day: 10 min of zetamath standard games (note your best each day); 10 min learning by heart: squares to 30, the fraction table to 1/16, the fraction percents; 5 min of typed focus drills on decimals, for accuracy only.",
    "week 2, 30 min a day: two zetamath games to warm up; focus drills on your two weakest skills from the stats page; one shortcut a day (difference of squares, base 100, × 25, × 11, squares ending in 5) drilled until you spot it without looking for it.",
    "week 3, 30–40 min a day: one full mock of your target test daily (80 in 8, 60 in 6, 50 in 5 typed) under its real scoring; write every miss in your error log by type. for PEAK6, have someone (or a text-to-speech script) read 30 questions aloud against a 4-minute clock.",
    "week 4, 20–30 min a day: at most two mocks a day, each after a 3-minute warm-up; drill whatever the error log says still costs points. the day before, one light run and stop.",
    "test day: warm up for 5 minutes first (a zetamath game and ten fraction conversions) so the real test's first questions aren't your warm-up.",
    "after that: speed fades if you stop. a zetamath game and a mock a few times a week keep it until your interviews, where quickfire math comes back out loud.",
  ],
  resources: [
    { label: "zetamath: this site's Zetamac-style speed game, with your history", url: "https://brendanlo.dev/zetamath" },
    { label: "zetamath tricks: every shortcut for the standard game's + − × ÷, worked", url: "https://brendanlo.dev/zetamath/tricks" },
    { label: "Zetamac arithmetic game, the original 2-minute drill", url: "https://arithmetic.zetamac.com/" },
    { label: "tradermath: Optiver 80 in 8 simulator", url: "https://www.tradermath.org/online-assessments/math-test/lobby" },
    {
      label: "tradermath: Flow Traders math test (60 in 6)",
      url: "https://www.tradermath.org/mental-math/flow-traders/math-test/realistic-test-mode/lobby",
    },
    {
      label: "tradermath: Akuna math test (80 in 8, typed)",
      url: "https://www.tradermath.org/mental-math/akuna-capital/math-test/realistic-test-mode/lobby",
    },
    {
      label: "tradermath: Maven numerical test (50 in 5, typed)",
      url: "https://www.tradermath.org/mental-math/maven-securities/math-test/new-format/lobby",
    },
    { label: "tradermath: PEAK6 quick math, read aloud", url: "https://www.tradermath.org/online-assessments/quick-math-test/lobby" },
    {
      label: "Arthur Benjamin (Wikipedia), co-author with Michael Shermer of the book Secrets of Mental Math: left-to-right multiplication, squaring, estimating",
      url: "https://en.wikipedia.org/wiki/Arthur_T._Benjamin",
    },
    {
      label: "Arthur Benjamin, a performance of 'Mathemagic' (TED talk): squaring big numbers in your head",
      url: "https://www.ted.com/talks/arthur_benjamin_a_performance_of_mathemagic",
    },
  ],
};
