import type { ReactNode } from "react";
import type { StoryId } from "../../../_worlds/ids";
import x from "../words.module.css";

/* The real controls behind each play: what you do to the sheet with a finger
 * can be done here with a key. data-play is the name the scene's play knows
 * it by. */

type PlayWords = {
  /** the button that takes the sheet off the ribbon */
  open: string;
  /** what the first sheet is called */
  tab: string;
  /** the other sheets, where they are drawn and not screens of the app */
  sheets?: string[];
  controls: ReactNode;
};

const Range = ({ name, label }: { name: string; label: string }) => (
  <label className={x.range}>
    <span>{label}</span>
    <input type="range" min={0} max={1} step={0.01} defaultValue={0} data-play={name} />
  </label>
);

const Key = ({ name, value, children }: { name: string; value: number; children: ReactNode }) => (
  <button type="button" className={x.key} data-play={name} data-value={value}>
    {children}
  </button>
);
/** What the play has to say, for those who can't see the sheet too. */
const Says = ({ name, children }: { name: string; children?: ReactNode }) => (
  <output className={x.says} data-show={name}>
    {children}
  </output>
);
const Sum = () => (
  <>
    <label className={x.sum}>
      <span data-show="sum">376 ÷ 4 =</span>
      <input type="text" inputMode="numeric" autoComplete="off" maxLength={4} data-play="typed" />
    </label>
    <Says name="solved" />
  </>
);

export const PLAYS: Record<StoryId, PlayWords> = {
  vizweight: {
    open: "Scan the plate",
    tab: "The plate",
    controls: <Range name="scan" label="Drag the line down the plate" />,
  },
  sidewalk: {
    open: "Turn a menu into a store",
    tab: "The menu",
    sheets: ["The map"],
    controls: (
      <>
        <div className={`${x.buttons} ${x.before}`}>
          <Key name="shop" value={1}>
            Make it a store
          </Key>
        </div>
        <div className={`${x.buttons} ${x.after}`}>
          {["Pork tamal", "Rajas tamal", "Champurrado"].map((f, i) => (
            <Key key={f} name="add" value={i}>
              {f}
            </Key>
          ))}
          <Key name="send" value={1}>
            Order
          </Key>
          <Key name="shop" value={0}>
            Back to the photo
          </Key>
        </div>
        <Says name="order" />
      </>
    ),
  },
  healthar: {
    open: "Push on the chest",
    tab: "The chest",
    controls: (
      <>
        <div className={x.buttons}>
          <Key name="push" value={1}>
            Push
          </Key>
        </div>
        <Says name="pace">110 a minute is the pace. The ring keeps it.</Says>
      </>
    ),
  },
  "pickle-ai": { open: "Scrub the swing", tab: "The swing", controls: <Range name="swing" label="Drag along the swing" /> },
  resource: {
    open: "Claim a leftover part",
    tab: "The parts",
    controls: (
      <>
        <div className={x.buttons}>
          {["Hard drive", "Filament", "Stain pen", "Sticker"].map((f, i) => (
            <Key key={f} name="claim" value={i}>
              {f}
            </Key>
          ))}
        </div>
        <Says name="claimed">Tear one off, or press its name.</Says>
      </>
    ),
  },
  proteus: { open: "Tag the protein", tab: "The pocket", controls: <Range name="tag" label="Bring the tag to the pocket" /> },
  trading: { open: "Try a round", tab: "A round", controls: <Sum /> },
};
