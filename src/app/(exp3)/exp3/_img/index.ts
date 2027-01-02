import type { StaticImageData } from "next/image";
import type { StopId } from "../_components/talk";
import end from "./end.webp";
import healthar from "./healthar.webp";
import pickle from "./pickle-ai.webp";
import posters from "./posters.webp";
import proteus from "./proteus.webp";
import resource from "./resource.webp";
import sidewalk from "./sidewalk.webp";
import takes from "./takes.webp";
import trading from "./trading.webp";
import vizweight from "./vizweight.webp";

/** Pictures of the street itself, for the page when it can't be drawn live. */
export const STILLS: Partial<Record<StopId, StaticImageData>> = { vizweight, sidewalk, healthar, "pickle-ai": pickle, resource, proteus, trading, posters, takes, end };
