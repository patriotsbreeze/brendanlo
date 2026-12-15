import type { Lesson } from "./types.ts";

/* Arbitrage puzzles: Optiver's Orderbooks stage, and the same reasoning as
 * interviewers ask it (put-call parity, boxes, ETF against basket, currency
 * loops). The rules for what counts as an arbitrage here are checkArbitrage()
 * in _lib/questions.ts. In our own words. */

export const arbLesson: Lesson = {
  area: "arb",
  title: "arbitrage puzzles",
  why:
    "arbitrage puzzles test one habit: price a package from its parts, on the side you can actually trade, and notice when a quote sits outside that range. Optiver's Orderbooks stage gives 20 puzzles in 8 minutes (24 seconds each): cards for single products and for bundles, each with a bid you can sell at and an ask you can buy at, and you submit any set of trades that covers everything you sell and comes out ahead. interviews ask the same thing in other clothes: candidates report put-call parity and synthetics at CTC, Old Mission and Belvedere (and prep guides for Akuna, IMC and Mako list it), ETF against its basket at Flow Traders and Old Mission, and a pack of apples against single apples at Optiver. learn the scan once and every version is quick.",
  tactics: [
    {
      title: "price every bundle at both sides of its parts",
      body: "for each bundle write two numbers: the build cost (each part's ask, times how many are in the bundle) and the break value (each part's bid, times how many). a bundle bid above its build cost means buy the parts and sell the bundle; a bundle ask below its break value means buy the bundle and sell the parts. if the bundle's bid is at or below the build cost and its ask at or above the break value, there is nothing direct there: move on.",
      example: "plums 6/7, figs 12/14, crate (3 plums + 1 fig) 36/38: build = 3 × 7 + 14 = 35, under the 36 bid → buy 3 plums and a fig for 35, sell the crate for 36, +1",
    },
    {
      title: "scan in a fixed order, cheapest checks first",
      body: "at 24 seconds a puzzle there is no time to stare. (1) duplicates and crossed quotes: the same thing on two cards, one bid above the other's ask. (2) each bundle against its parts, as above. (3) bundles against each other: if one holds everything another does plus a little more, their difference is a product you can quote synthetically. (4) only then, longer chains. most puzzles break at step 1 or 2.",
      example: "two cards each hold 1 pear, one quoted 9/10 and the other 11/12 → buy at 10, sell at 11, +1, found in 2 seconds",
    },
    {
      title: "any profit is full marks: trade one unit and submit",
      body: "on this site the check is pass or fail: everything you sell is covered by what you buy, and the cash comes out positive. a bigger or cleverer arbitrage earns nothing extra, so take the first one you find, at one unit of the bundle, and submit. Optiver doesn't publish its scoring, but reports describe the task as finding the simplest arbitrage, so the same habit fits. if nothing shows in about 20 seconds, skip; on Optiver's test a wrong submission costs only time and a skip scores 0, so the clock is the only thing that can hurt you.",
      example: "8 minutes ÷ 20 puzzles = 24 s each; a 10-second find buys time for the hard ones",
    },
    {
      title: "sell only what you will hold; leftovers are fine",
      body: "you may finish with extra units (they score nothing but cost nothing), but you may never finish short. selling a bundle means you bought every part in it; selling a part means you bought it or a bundle that holds it. before submitting, run down each product: bought (alone or inside bundles) minus sold must be 0 or more.",
      example: "buy 1 crate (3 plums + fig), sell 3 plums: covered, with a fig left over. sell 4 plums: short a plum, rejected whatever the cash says",
    },
    {
      title: "make a missing product synthetically",
      body: "when no bundle is off against its own parts, subtract cards. if bundle B holds everything in bundle A plus one X, then buying B and selling A gives you an X: it costs B's ask − A's bid, and the reverse brings in B's bid − A's ask. compare those with X's own quote exactly as you would a bundle against its parts. that is the whole of multi-leg arbitrage, and of option parity too.",
      example: "B = 2X + Y at 33/34, A = X + Y at 25/26, X at 9.5/10.5: a synthetic X costs 34 − 25 = 9, under X's 9.5 bid → buy B, sell A, sell X, +0.5",
    },
    {
      title: "in interviews, it is put-call parity",
      body: "a call minus a put at the same strike and expiry is a forward: C − P = S − K × discount (with zero rates, C − P = S − K). if C − P is too big the call is rich: sell the call, buy the put, buy the stock (a conversion). if too small, do the reverse (a reversal). say the trades, the cash today, the cash at expiry and why it can't lose. parity is exact only for European options; with American ones, early exercise turns it into a pair of bounds.",
      example: "S = 50, K = 45, zero rates, call 8, put 2: C − P = 6 but S − K = 5 → sell call, buy put, buy stock for 50 + 2 − 8 = 44; at expiry the package is worth exactly 45 → +1",
    },
    {
      title: "compare bids with asks, never mids",
      body: "every trade happens at a quote: you buy at the ask and sell at the bid. a bundle that looks cheap against the parts' mid prices is not an arbitrage unless it is cheap against their bids. in real markets add fees and the cost of creating or redeeming (an ETF can sit a little off its basket because that band is what the arbitrage costs), so in an interview say where the trade stops paying.",
      example: "apples 9/11, bag of 2 apples 18.5/19.5: against the mids (2 × 10 = 20) the bag looks 1 cheap, but buying it costs 19.5 and breaking it fetches only 2 × 9 = 18 → no arbitrage",
    },
    {
      title: "say the trade in four lines",
      body: "in interviews: (1) what is mispriced against what, (2) each trade with its side and price, (3) the cash today, (4) why the payoff later is fixed whatever happens. options desks follow up with 'what if rates are 5%?' or 'what if they are American?', so have the discounting and early-exercise caveats ready.",
    },
  ],
  skills: [
    {
      skill: "arb.bundle",
      idea: "a bundle is worth its parts: it is an arbitrage only when its bid is above what the parts cost to buy, or its ask is below what the parts fetch when sold.",
      method: [
        "write the bundle's contents with counts: 2 pears + 1 plum costs 2 pear asks, not 1.",
        "build cost = Σ count × part ask; break value = Σ count × part bid.",
        "bundle bid > build cost → buy the parts, sell the bundle; profit = bid − build.",
        "bundle ask < break value → buy the bundle, sell the parts; profit = break − ask.",
        "neither → no direct trade; move to the next card in under 3 seconds.",
        "enter one unit and check coverage: every part you sell is inside something you bought.",
      ],
      examples: [
        {
          q: "plums 6/7, figs 12/14, crate of 3 plums + 1 fig 36/38",
          a: "buy 3 plums and 1 fig, sell 1 crate: +1",
          how: "build = 21 + 14 = 35, under the crate's 36 bid. break = 18 + 12 = 30, nowhere near its 38 ask, so only one direction works.",
        },
        {
          q: "lemons 10/11, limes 20/21, mixed bag (1 lemon + 1 lime) 28/29.5",
          a: "buy the bag, sell a lemon and a lime: +0.5",
          how: "break value = 10 + 20 = 30, above the bag's 29.5 ask. the fruit you sell comes out of the bag, so you are covered.",
        },
        {
          q: "apples 9/11, bag of 2 apples 19/21",
          a: "no arbitrage",
          how: "build = 22 is above the bag's 19 bid and break = 18 is below its 21 ask. the bag sits inside its parts' range, which is what most cards look like; see it and move on.",
        },
        {
          q: "stock 50, a 45-strike European call at 8 and put at 2, zero rates",
          a: "sell the call, buy the put, buy the stock: +1",
          how: "stock + put − call pays exactly 45 at expiry whatever happens, so it is a 'bundle' worth the strike. it costs 50 + 2 − 8 = 44 today. with a rate r, compare with 45 × e^(−rT) instead of 45.",
        },
      ],
      traps: [
        "using mids: a bundle can look off against the mids and still sit inside the bid-ask range",
        "forgetting the counts: 3 plums cost 3 asks",
        "trading the wrong side: you sell at the bid and buy at the ask, never the reverse",
        "selling parts you never bought: a bundle you sold is not a source of parts",
        "parity with rates: the strike is paid later, so discount it; American options break the equality",
      ],
    },
    {
      skill: "arb.chain",
      idea: "when no card is mispriced against its own parts, build a missing product from other cards (bundle minus bundle, bundle minus part, a loop of exchange rates) and price that synthetic like a bundle.",
      method: [
        "look for two bundles whose contents differ by one product or by another card: B − A = X.",
        "the synthetic's ask (to get long X) = ask of the card you buy − bid of the card you sell = B ask − A bid; its bid = B bid − A ask.",
        "arbitrage when X's real bid > the synthetic ask (buy B, sell A, sell X), or the synthetic bid > X's real ask (buy X and A, sell B).",
        "for exchange-rate loops, multiply the rates around the loop with the units written in; if one round trip returns more than you started with after spreads, that is the trade.",
        "for options, the standard chains are parity and the box (a call spread plus a put spread at the same strikes pays the strike gap for sure); price each leg on the side you trade.",
        "after the trade, tick every product: bought minus sold must be 0 or more.",
      ],
      examples: [
        {
          q: "B = 2X + Y at 33/34, A = X + Y at 25/26, X at 9.5/10.5",
          a: "buy B, sell A, sell X: +0.5",
          how: "B − A = X, so buying B and selling A is an X that costs 34 − 25 = 9, under X's 9.5 bid. holdings: 2X + Y − (X + Y) − X = 0; cash 25 + 9.5 − 34 = 0.5.",
        },
        {
          q: "EUR/USD 1.10, USD/JPY 150, EUR/JPY 168 (all tradable both ways)",
          a: "sell euros for yen at 168, yen for dollars, dollars for euros: about +1.8%",
          how: "the implied EUR/JPY is 1.10 × 150 = 165, so 168 is rich. 1 EUR → 168 JPY → 1.12 USD → 1.018 EUR.",
        },
        {
          q: "zero rates; a box (long 90 call, short 100 call, long 100 put, short 90 put) is offered at 9.60",
          a: "buy it: +0.40",
          how: "whatever the stock does, the call spread and the put spread together pay 100 − 90 = 10 at expiry. a box below the discounted strike gap is free money; above it, sell the box.",
        },
        {
          q: "two bookmakers: one pays 2.10 on team A, the other 2.10 on team B (decimal odds)",
          a: "back both, 0.476 on each: about +5%",
          how: "the implied chances add to 1/2.10 + 1/2.10 = 0.952, under 1. stakes of 0.476 each (0.952 in all) pay 1 whichever team wins.",
        },
      ],
      traps: [
        "getting a synthetic's sides backwards: the leg you buy is at its ask, the leg you sell at its bid",
        "hunting for chains before checking each bundle against its parts",
        "dividing where you should multiply in a currency loop: write the units next to every rate",
        "ending short a product somewhere in a long chain",
      ],
    },
  ],
  benchmarks: [
    "Optiver Orderbooks: 20 puzzles in 8 minutes, 24 s each; a skip scores 0 and a wrong submission costs only time (tradermath; its free sample is 6 puzzles in 3 minutes). this site's ready line is 15 of 20 (0.75).",
    "a plain bundle-against-parts arbitrage found and entered in under 10 seconds; a two-bundle synthetic in under 25.",
    "focus drills: 11 of 12 on bundles before moving on to multi-leg, then 11 of 12 on multi-leg (this site's focus target is 0.85, and 10 of 12 is only 0.83).",
    "interviews: given a call, a put, the stock, the strike and a rate, say which side is rich and the full trade in under 30 seconds, then handle 'what if they are American?' without stalling.",
  ],
  routine: [
    "days 1–3, 10 min a day: bundle focus drills. write the build and break numbers next to each bundle before deciding; speed comes later.",
    "days 4–7, 15 min a day: bundle drills without writing, aiming under 10 s each; then 5 put-call parity problems you make up (pick S, K, a rate and a mispriced call, and find the trade).",
    "week 2, 15 min a day: multi-leg focus drills. for each, name the synthetic before trading (B − A = X).",
    "week 3, 20 min a day: one Optiver Orderbooks simulator, then redo every skipped puzzle untimed and note which scan step would have found it.",
    "week 4, 20 min a day: two simulators back to back; twice in the week, explain three arbitrages out loud (a bundle, parity, a box) as you would in an interview.",
  ],
  resources: [
    { label: "tradermath: Optiver practice (Orderbooks and the rest of the online assessment)", url: "https://www.tradermath.org/practice/firms/optiver" },
    { label: "put-call parity (Wikipedia): the formula and the no-arbitrage argument", url: "https://en.wikipedia.org/wiki/Put%E2%80%93call_parity" },
    { label: "box spread (Wikipedia): four options that pay the strike gap for sure", url: "https://en.wikipedia.org/wiki/Box_spread" },
    { label: "triangular arbitrage (Wikipedia): the currency-loop version of a chain", url: "https://en.wikipedia.org/wiki/Triangular_arbitrage" },
    { label: "Xinfeng Zhou, A Practical Guide to Quantitative Finance Interviews (the Green Book): its finance chapter covers parity and option bounds", url: "https://openlibrary.org/works/OL16985487W/A_practical_guide_to_quantitative_finance_interviews" },
    { label: "Sheldon Natenberg, Option Volatility and Pricing: synthetics, conversions and boxes as traders use them", url: "https://openlibrary.org/works/OL4774036W/Option_volatility_pricing" },
  ],
};
