import type { StoryId } from "../../../_worlds/ids";

/** What the page hands the scene: addresses of pictures and the words that are
 * printed on the ribbon. */
export type Data = {
  stories: { id: StoryId; name: string; shots: { small: string; big: string; aspect: number }[] }[];
  smaller: { name: string; pic: string | null }[];
  takes: string[];
  mail: string;
};

/** A place the ribbon stops: "start", a story, "smaller-0".., "take-0".., "end". */
export type StopId = string;

/** What the scene tells the page. */
export type Tell = {
  /** The stop being shown, null while on the way between two. */
  at(id: StopId | null): void;
  /** How far along we are, counted in stops, and counted in the stretches the
   * little ribbon has. */
  along(stop: number, part: number): void;
  /** Words on the backdrop take this stop's ink from now on. */
  field(id: StopId): void;
  /** A picture was tapped. */
  want(story: StoryId, sheet: number): void;
  /** Something in a play changed by hand. */
  play(story: StoryId, name: string, value: number | string): void;
  /** A tap on a stamp or the last link. */
  follow(id: StopId): void;
};
