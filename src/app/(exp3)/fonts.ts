import { Caveat_Brush, Chango, Lilita_One, Limelight, Overpass } from "next/font/google";

/* Overpass is drawn from the letters on American road signs: every sign you
 * read here is in it. The other four are the shops' own, painted onto the
 * scene's canvases, so they are fetched only when the scene asks for them. */

export const sign = Overpass({ subsets: ["latin"], variable: "--sign" });
export const fat = Chango({ subsets: ["latin"], weight: "400", variable: "--fat", preload: false });
export const deco = Limelight({ subsets: ["latin"], weight: "400", variable: "--deco", preload: false });
export const round = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--round", preload: false });
export const hand = Caveat_Brush({ subsets: ["latin"], weight: "400", variable: "--hand", preload: false });
