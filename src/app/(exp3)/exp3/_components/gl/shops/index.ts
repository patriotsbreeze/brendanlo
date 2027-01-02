import type { Make } from "../shop";
import { end } from "./end";
import { healthar } from "./healthar";
import { pickle } from "./pickle";
import { posters } from "./posters";
import { proteus } from "./proteus";
import { resource } from "./resource";
import { sidewalk } from "./sidewalk";
import { takes } from "./takes";
import { trading } from "./trading";
import { vizweight } from "./vizweight";

/** In the order you walk past them, with the lamp switch of each. */
export const SHOPS: { make: Make; lamp: number }[] = [
  { make: vizweight, lamp: 2 },
  { make: sidewalk, lamp: 3 },
  { make: healthar, lamp: 4 },
  { make: pickle, lamp: 5 },
  { make: resource, lamp: 6 },
  { make: proteus, lamp: 7 },
  { make: trading, lamp: 8 },
  { make: posters, lamp: 9 },
  { make: takes, lamp: 10 },
  { make: end, lamp: 13 },
];
