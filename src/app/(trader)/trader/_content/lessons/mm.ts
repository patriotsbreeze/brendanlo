import type { Lesson } from "./types.ts";

/* Market making: "make me a market" at superdays and in trader interviews.
 * Firm notes from tradermath.org (sig, imc, optiver, citadel securities, ctc,
 * akuna, peak6, drw, maven, mako, belvedere), checked against jane street's
 * probability and markets guide and avellaneda and stoikov (2008). */

export const mmLesson: Lesson = {
  area: "mm",
  title: "market making",
  why:
    "make me a market is a core part of the trader superday at sig, jane street, imc, optiver, akuna, citadel securities, ctc, drw, peak6, maven and mako. the interviewer names a contract (the sum of some dice, a card draw, an option on a die, a fermi number), you give a bid and an offer, they buy, sell or pass, and you quote again, often with no paper. what they score is not the final number. they check that your centre comes from expected value, that your width is honest, that you move after a fill (and by the right amount), that you know your position and p&l at every moment, and that you keep talking calmly while you do it. citadel's live exercise is marked on quoting and position management. imc asks you to recall and justify every quote you gave. tradermath's ctc notes warn that freezing when it is time to trade can sink an otherwise strong day. maven often turns a brainteaser's answer into the thing you then make a market in. every one of these is the same four moves: a fair value, a width, an update, a skew.",
  tactics: [
    {
      title: "fair value first, out loud, then the quote",
      body:
        "before any price, say what the contract is worth and why in one sentence. then quote around that number, bid first, with a size: '6.5 at 7.5, 10 up'. sums are n × the mean of one, a revealed part counts as itself and every hidden part counts as its mean. a quick fair value with a sensible width now beats a perfect one in 30 seconds, because the interviewer is scoring how you trade, not how you add.",
      example: "sum of three dice: 3 × 3.5 = 10.5, so '10 at 11, 10 up'",
    },
    {
      title: "every fill is information: ask what they know",
      body:
        "when someone lifts your offer, ask 'given that they chose to buy there, what is it worth now?' if they might know more than you, the honest answer is above your offer, so move the whole market past the trade price, not just your offer. if they cannot know anything (the dice have not been rolled), a fill tells you nothing about value and only changes your inventory. never get picked off twice: on a second lift in a row, jump instead of creeping.",
      example: "hidden die, you are 3 at 4, the buyer has seen it half the time: after a lift fair is 4.5, so requote about 4 at 5",
    },
    {
      title: "skew for inventory, widen for information",
      body:
        "these are two different moves. holding a position does not change what the thing is worth, it changes what it is worth to you: lean both quotes against your position (long, quote lower; short, quote higher) and keep the width. widen only when you have become less sure of the value. say your position, average price and p&l after every trade without being asked.",
      example: "two dice, 6.5 at 7.5, lifted 3 times by a random buyer: fair is still 7, you are short 3, so quote 7 at 8",
    },
    {
      title: "width comes from two things, and payoff swing alone is not one",
      body:
        "the first part is adverse selection: how unsure you are of the value, times how likely the other side knows more. the second is risk: how far the outcome can swing against the position you might end up holding. a contract whose value nobody can know better than you (unrolled dice) needs only the risk part, so it can be tight, and it gets tighter as dice are revealed. an open-ended fermi number, or a hidden card the interviewer has seen, needs both.",
      example: "two dice: 6.5 at 7.5 is normal. a hidden die the interviewer has seen and trades on half the time: 2.5 at 4.5 is the tightest that breaks even",
    },
    {
      title: "recentre after every reveal: known + mean × hidden",
      body:
        "in reveal games (sum of 5 or 6 dice thrown one at a time, cards turned over) recompute fair value the instant something is shown, then requote around it and narrow a little, since less is left to chance. with cards, remember the deck is drawn without replacement: a high card shown makes the rest slightly lower on average.",
      example: "5 dice, fair 17.5; first die shows 6: 6 + 4 × 3.5 = 20, so '19.5 at 20.5'",
    },
    {
      title: "price the mean, not the most likely outcome",
      body:
        "for skewed payoffs (options on a die, doubling payoffs, 'pays only above a threshold') the fair value is the average of the payoffs, which can be far from the middle outcome. list the payoffs and average them. imc likes exactly this follow-up: 'now price the version that only pays the excess above some level'.",
      example: "pays 2^die: (2 + 4 + 8 + 16 + 32 + 64) / 6 = 21, not the median 12",
    },
    {
      title: "a pass is information too",
      body:
        "if the other side looks at your market and does nothing, the value is probably inside it, from their point of view. if they trade on both sides in turn, the flow is random: keep your centre and you are earning the spread. if every trade is on one side, the flow is telling you your centre is wrong.",
    },
    {
      title: "take the free money",
      body:
        "in group games and simulators other people's quotes go stale. when a bid is above your fair value, sell to it; when an offer is below, buy it. in a card game like figgie, cards you can see and cards others are buying are evidence about the hidden deck. freezing is a common way to fail a trading game, and a small trade with edge is better than none.",
    },
    {
      title: "keep a ledger in your head",
      body:
        "after every trade update three numbers: net position, cash, and fair value. p&l at any moment is cash + position × fair. practise saying it in one breath: 'short 2 at an average of 7.75, fair 7, up 1.5'. citadel's live exercise asks for your position after every trade and peak6 has you track position and p&l yourself; getting it wrong reads as losing track of risk.",
      example: "sold 7.5, sold 8, bought 7: short 1, cash +8.5; dice land on 9, p&l 8.5 − 9 = −0.5",
    },
    {
      title: "talk in a fixed script",
      body:
        "the same three sentences every time keep you calm and let the interviewer follow: 'fair is X because Y. B at A, N up. after that trade, long (or short) K, so moving to ...'. when they trade, ask why if the game allows it (imc rewards that), and when they change a rule, restate the contract before you quote.",
    },
  ],
  skills: [
    {
      skill: "mm.width",
      idea:
        "centre on expected value, then make the market as tight as you can while still being glad of a trade on either side: put your offer where you would think the value is after being lifted, and your bid where you would think it is after being hit.",
      method: [
        "restate the contract: what pays, when it settles, any choice in it (a reroll, a stop) and who makes that choice.",
        "compute the expected value. sums by linearity (n × mean of one); maxima and minima by adding P(max ≥ k); skewed payoffs by averaging the payoffs.",
        "ask what you do not know about the value (nothing for unrolled dice, a lot for a fermi number) and how likely the other side knows more.",
        "set the offer at the value you would believe if lifted there, and the bid the same way from below. with nobody informed this is just fair ± a little for risk.",
        "if the interviewer caps the width, the centre is now the whole game: spend your seconds on it.",
        "say it in the standard form, bid first: '6.5 at 7.5, 10 up'.",
      ],
      examples: [
        {
          q: "make a market on the sum of two dice.",
          a: "6.5 at 7.5",
          how: "fair is 2 × 3.5 = 7. no one can know a roll that has not happened, so there is no picking-off risk, only the swing of the outcome: a 1-wide market around 7 is the kind of answer optiver and sig interviewers expect.",
        },
        {
          q: "make a market on the maximum of three dice.",
          a: "4.75 at 5.25 (fair about 4.96)",
          how: "E[max] = sum over k of P(max ≥ k) = 6 − (0 + 1 + 8 + 27 + 64 + 125)/216 = 6 − 225/216 ≈ 4.96. worth knowing cold: max of two dice is 161/36 ≈ 4.47.",
        },
        {
          q: "make a market on a contract paying max(die − 3, 0).",
          a: "0.8 at 1.2",
          how: "payoffs for 1 to 6 are 0, 0, 0, 1, 2, 3, so fair is 6/6 = 1. it is a call option on a die with strike 3; belvedere's group game uses one like it.",
        },
        {
          q: "the interviewer has rolled one die and looked at it. half the time they trade on what they saw; otherwise they buy, sell or pass with equal chance. what is the tightest market that does not lose?",
          a: "2.5 at 4.5",
          how: "at an offer of 4.5 they buy for sure on a 5 or 6 when informed, and a third of the time at random. bayes weights the faces 1:1:1:1:4:4, so given a lift the value is 54/12 = 4.5, exactly your offer: break-even. any tighter (an offer of 4) and the value given a lift is still 4.5, a loss. if they were informed only a quarter of the time, 3 at 4 would break even.",
        },
      ],
      traps: [
        "quoting the most likely outcome rather than the mean on skewed payoffs",
        "a market so wide it is not a market (1 at 13 on two dice): you get asked to tighten and marked down",
        "saying the offer first or inverting the two numbers: always bid, then offer",
        "making a known-value contract wide just because the outcome swings a lot",
        "spending 30 seconds on a perfect fair value instead of quoting a good one now",
      ],
    },
    {
      skill: "mm.update",
      idea:
        "a trade against you is evidence. reprice at what you would believe given that someone chose to trade at your price, and if they might know more, move the whole market past the trade, not just the side that got hit.",
      method: [
        "public news (a die shown, a card turned): recompute fair as known + expected value of what is still hidden, recentre, and narrow a little.",
        "private news (a fill): ask who could be on the other side, random, informed, or the interviewer forcing a scenario, and update with bayes.",
        "first fill on one side from someone who may know: move your centre about half to a full width that way.",
        "second fill on the same side: jump past the last trade price and widen until flow comes from both sides.",
        "fills alternating between bid and offer: the flow is random, keep the centre and collect the spread.",
        "a pass: the value is probably inside your market; you can tighten.",
        "ask 'why are you trading?' when the game allows it; the answer is information and imc rewards asking.",
      ],
      examples: [
        {
          q: "two dice, you are 6.5 at 7.5. you are told one die is a 5.",
          a: "8 at 9 (fair 8.5)",
          how: "5 + 3.5 = 8.5. recentre on it; the width can stay or shrink, since one die is left to chance instead of two.",
        },
        {
          q: "sum of three cards from a full deck (ace 1 to king 13). the first card is turned: a king.",
          a: "about 26 at 27.5 (fair about 26.8)",
          how: "before: 3 × 7 = 21. the other 51 cards sum to 364 − 13 = 351, an average of 6.88, so fair is 13 + 2 × 6.88 ≈ 26.8. not 13 + 14 = 27: without replacement a king gone makes the rest slightly lower.",
        },
        {
          q: "a hidden die; you are 3 at 4; half the time the buyer has seen the die and trades on it; otherwise they buy, sell or pass with equal chance. you are lifted at 4.",
          a: "fair 4.5, requote about 4 at 5",
          how: "P(lift | face) is 1/2 + 1/6 = 2/3 on a 5 or 6 and 1/6 otherwise, a 4 to 1 ratio. posterior weights 1, 1, 1, 1, 4, 4 give a mean of (10 + 20 + 24)/12 = 4.5. one lift moved fair value past your own offer.",
        },
        {
          q: "an open-ended number: you quoted 300 at 340, got lifted, moved to 320 at 360, and got lifted again.",
          a: "jump to about 370 at 430; you are short 2",
          how: "two lifts in a row from someone who may know is strong evidence your centre was low. creeping up by half a width each time lets them pick you off a third time. move past the last trade (360), widen while the flow is one-sided, and state your position.",
        },
      ],
      traps: [
        "moving only your offer after a lift: that changes your width, not your view",
        "overreacting to one fill from someone you know trades at random",
        "forgetting that cards are drawn without replacement",
        "anchoring on your first guess after three fills on the same side",
        "staying wide after most of the dice are revealed, when little is left to chance",
      ],
    },
    {
      skill: "mm.risk",
      idea:
        "fair value is what the thing is worth; your reservation price is fair value minus a penalty for every unit you hold. quote around the reservation price, so both prices lean against your position and the next trade is more likely to flatten you. in the standard model (avellaneda and stoikov) the lean is position × risk aversion × variance × time left.",
      method: [
        "after every trade, update net position, average price and cash, and say them.",
        "lean the centre by a fixed step per unit held, against the position: long means lower both quotes, short means raise both.",
        "keep the width about the same when you are leaning for inventory; widen only for information.",
        "lean more when the outcome can still swing a lot (early in a reveal game) and less as it settles (late in the game, or after most cards are shown).",
        "near your limit, quote only the side that reduces risk, or make the other side very wide.",
        "hedge when there is a related product or another player to trade with: offloading risk at fair is better than holding it.",
        "at settlement: p&l = cash + position × final value. before it, mark at fair.",
      ],
      examples: [
        {
          q: "two dice, you are 6.5 at 7.5 and a random customer lifts you three times. where now?",
          a: "7 at 8 (short 3, fair still 7)",
          how: "they cannot know an unrolled die, so fair stays 7. but short 3 you lose 3 for every pip above 7. leaning up makes buyers pay more and invites sellers who flatten you.",
        },
        {
          q: "you sold at 7.5, sold at 8 and bought at 7 on the sum of two dice. what is your position and p&l if the dice land on 9?",
          a: "short 1, p&l −0.5",
          how: "cash is 7.5 + 8 − 7 = +8.5 and you owe one unit worth 9: 8.5 − 9 = −0.5. marked at fair (7) before the roll you were up 1.5, which is the edge you earned; the roll took 2 of it back.",
        },
        {
          q: "sum of six dice revealed one at a time. two dice show 1 and 2 and you are long 4. what do you quote?",
          a: "about 16 at 17 rather than 16.5 at 17.5",
          how: "fair is 3 + 4 × 3.5 = 17. long 4 with four dice to come (sd about 3.4) is real risk, so lean down half a point: selling becomes easier and buying harder. after two more dice the same position needs less lean.",
        },
      ],
      traps: [
        "widening both sides when the problem is inventory, not information",
        "not knowing your position when asked; citadel asks after every trade and peak6 expects you to track it yourself",
        "adding to a losing position because 'fair says so' while every fill keeps saying otherwise",
        "leaning as hard on the last die as on the first, when the remaining risk is far smaller",
      ],
    },
  ],
  benchmarks: [
    "two dice, three dice, a card: first quote in under 3 seconds, 1 wide or tighter around the mean (6.5 at 7.5 on two dice is the kind of quote optiver and sig interviewers expect, per tradermath's firm notes).",
    "reveal games: the new centre (known + 3.5 per hidden die, or the right card average) within 2 seconds of each reveal, with no paper; peak6, drw and maven often run these games without it.",
    "position, average price and p&l marked to fair, stated within 5 seconds at any moment; citadel's live exercise asks for your position after every trade.",
    "know cold: one die has mean 3.5 and sd 1.71, n dice have sd 1.71 × √n, max of two dice ≈ 4.47, max of three ≈ 4.96, a card (ace 1 to king 13) averages 7 with sd 3.74, heads in 100 flips 50 ± 5.",
    "calibration (our rule of thumb): over 20 fermi markets the true value should land inside your quote about half the time. much less means you are too tight, almost always means you are too wide.",
    "after two same-side fills from someone who may know, your new centre is past the last trade price, every time.",
    "jane street's own guide says you will not be marked down for failing to multiply two-digit numbers in your head in a few seconds, and that it would rather you take a moment and reach a better answer; what it cares about is how you think the problem through. so the speed targets above are for fluency, not for show.",
  ],
  routine: [
    "week 1, 20 minutes a day: expected values cold. 10 minutes quoting stated contracts aloud on a 3-second timer (sums, maxima, max(die − 3, 0), 2^die, card draws), then 10 minutes on the market-making drills here.",
    "week 2, 25 minutes a day: reveal games with a partner or the drills. roll 5 or 6 dice one at a time, recentre after each, let the partner trade at random, and say position and p&l after every trade. no paper.",
    "week 3, 30 minutes on 4 days: adverse selection. the partner secretly looks at the die or card half the time and trades on it; work out from the flow when they know. add 10 fermi markets a day and log whether the truth landed inside your quote. play figgie two or three times.",
    "week 4: a mock superday. three 20-minute games back to back with no paper and the rules changed halfway through one of them, then debrief each: which fills cost you, did you move far enough, did you ever lose track of your position.",
    "the day before: ten quick markets to warm up, then stop.",
  ],
  resources: [
    { label: "jane street, probability and markets (pdf): making markets and adverse selection, from the firm", url: "https://www.janestreet.com/static/pdfs/trading-interview.pdf" },
    { label: "figgie: jane street's card game for practising trading with other people", url: "https://www.figgie.com/how-to-play.html" },
    { label: "avellaneda and stoikov (2008), high-frequency trading in a limit order book: the maths of inventory skew", url: "https://www.math.nyu.edu/~avellane/HighFrequencyTrading.pdf" },
    { label: "larry harris, trading and exchanges: dealers, spreads and informed traders", url: "https://www.amazon.com/dp/0195144708" },
    { label: "sheldon natenberg, option volatility and pricing: the options market maker's book", url: "https://www.amazon.com/dp/0071818774" },
    { label: "xinfeng zhou, a practical guide to quantitative finance interviews (the green book)", url: "https://www.amazon.com/dp/1438236662" },
    { label: "timothy crack, heard on the street", url: "https://www.amazon.com/dp/0994103867" },
    { label: "frederick mosteller, fifty challenging problems in probability: games to turn into markets", url: "https://www.amazon.com/dp/0486653552" },
    { label: "adverse selection (wikipedia)", url: "https://en.wikipedia.org/wiki/Adverse_selection" },
    { label: "winner's curse (wikipedia): why the auction games at sig and five rings punish naive bids", url: "https://en.wikipedia.org/wiki/Winner%27s_curse" },
    { label: "kelly criterion (wikipedia): sizing a bet with edge", url: "https://en.wikipedia.org/wiki/Kelly_criterion" },
  ],
};
