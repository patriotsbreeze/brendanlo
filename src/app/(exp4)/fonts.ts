import { Dela_Gothic_One, Zen_Kaku_Gothic_New } from "next/font/google";

/* Both are Japanese fonts, cut into a hundred files by character. Preloading
 * fetches dozens of those, so it's off: the page's own CSS picks the one with
 * the Latin letters. The opening card needs neither, its name is drawn. */
export const big = Dela_Gothic_One({ weight: "400", subsets: ["latin"], variable: "--big", preload: false });
export const text = Zen_Kaku_Gothic_New({ weight: ["400", "700"], subsets: ["latin"], variable: "--text", preload: false });
