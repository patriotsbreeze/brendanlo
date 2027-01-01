import { healthar } from "./healthar";
import { pickle } from "./pickle";
import { proteus } from "./proteus";
import { quiz } from "./quiz";
import { resource } from "./resource";
import { sidewalk } from "./sidewalk";
import { surf } from "./surf";
import { takes } from "./takes";
import type { Ctx, Show } from "./types";
import { vizweight } from "./vizweight";

/** The show for a channel. auto: it runs itself, for the set in the room. */
export function makeShow(ch: number, c: Ctx, o: { auto: boolean; item?: number }): Show {
  switch (ch) {
    case 1:
      return vizweight(c, o.auto);
    case 2:
      return sidewalk(c, o.auto);
    case 3:
      return healthar(c, o.auto);
    case 4:
      return pickle(c, o.auto);
    case 5:
      return resource(c, o.auto);
    case 6:
      return proteus(c, o.auto);
    case 7:
      return quiz(c, o.auto);
    case 8:
      return surf(c, o.auto, o.item ?? 0);
    default:
      return takes(c, o.auto);
  }
}
