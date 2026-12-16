import { akunaCapital } from "./akuna-capital.ts";
import { allOptions } from "./all-options.ts";
import { belvedereTrading } from "./belvedere-trading.ts";
import { chicagoTradingCompany } from "./chicago-trading-company.ts";
import { citadelSecurities } from "./citadel-securities.ts";
import { daVinciTrading } from "./da-vinci-trading.ts";
import { drw } from "./drw.ts";
import { fiveRings } from "./five-rings.ts";
import { flowTraders } from "./flow-traders.ts";
import { hudsonRiverTrading } from "./hudson-river-trading.ts";
import { imcTrading } from "./imc-trading.ts";
import { janeStreet } from "./jane-street.ts";
import { jumpTrading } from "./jump-trading.ts";
import { makoTrading } from "./mako-trading.ts";
import { mavenSecurities } from "./maven-securities.ts";
import { oldMissionCapital } from "./old-mission-capital.ts";
import { optiver } from "./optiver.ts";
import { peak6 } from "./peak6.ts";
import { sig } from "./sig.ts";
import { towerResearchCapital } from "./tower-research-capital.ts";
import { virtuFinancial } from "./virtu-financial.ts";
import { wincent } from "./wincent.ts";
import { wolverineTrading } from "./wolverine-trading.ts";
import { xtxMarkets } from "./xtx-markets.ts";
import type { FirmGuide } from "./types.ts";

/* Every firm's guide, in the order the firms page lists them: the big US
 * market makers first, Chicago ones high, then the rest. */
export const FIRMS: readonly FirmGuide[] = [
  optiver,
  janeStreet,
  citadelSecurities,
  sig,
  jumpTrading,
  drw,
  hudsonRiverTrading,
  imcTrading,
  akunaCapital,
  fiveRings,
  chicagoTradingCompany,
  belvedereTrading,
  peak6,
  wolverineTrading,
  oldMissionCapital,
  towerResearchCapital,
  flowTraders,
  allOptions,
  mavenSecurities,
  makoTrading,
  daVinciTrading,
  virtuFinancial,
  xtxMarkets,
  wincent,
];

export const firmBySlug = (slug: string) => FIRMS.find((f) => f.slug === slug) ?? null;
export type { FirmGuide } from "./types.ts";
