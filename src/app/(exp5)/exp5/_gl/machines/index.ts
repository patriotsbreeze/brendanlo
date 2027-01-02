import type { StopId } from "../../_lib/look";
import type { Build } from "../bench";
import { abacus } from "./abacus";
import { cart } from "./cart";
import { chest } from "./chest";
import { court } from "./court";
import { drawers } from "./drawers";
import { letters } from "./letters";
import { lift } from "./lift";
import { protein } from "./protein";
import { scale } from "./scale";
import { sign } from "./sign";
import { tower } from "./tower";

export const machines: Record<StopId, Build> = {
  top: letters,
  vizweight: scale,
  sidewalk: cart,
  healthar: chest,
  "pickle-ai": court,
  resource: tower,
  proteus: protein,
  trading: abacus,
  smaller: drawers,
  takes: sign,
  end: lift,
};
