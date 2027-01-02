"use client";

import type { ReactNode } from "react";
import type { Said } from "../_lib/bus";
import type { StopId } from "../_lib/look";
import { useNews, useRun } from "./Run";
import s from "./run.module.css";

/* A stop's own buttons: what a hand does to the machine, for a keyboard, a
 * screen reader, or a thumb. They say what will happen. */

const useSaid = (id: StopId): Said => useNews().said[id] ?? {};

/** wide: as wide as its longest words, when they change. */
function Do({ id, name, value, wide, children }: { id: StopId; name: string; value?: number; wide?: boolean; children: ReactNode }) {
  const { world } = useRun();
  return (
    <button type="button" className={wide ? `${s.block} ${s.even}` : s.block} onClick={() => world.current?.act(id, name, value)}>
      {children}
    </button>
  );
}
/** What just happened, in words. Its line is kept, so nothing jumps. */
const Note = ({ children }: { children: ReactNode }) => (
  <p className={s.note} role="status">
    {children}
  </p>
);

function VizWeight() {
  const n = useSaid("vizweight");
  return (
    <>
      {(["apple", "banana"] as const).map((f) => (
        <Do key={f} id="vizweight" name={f} wide>
          {n[f] === "plate" ? `Eat the ${f}` : n[f] === "eaten" ? `Put the ${f} back` : `Drop the ${f}`}
        </Do>
      ))}
    </>
  );
}

function Sidewalk() {
  const n = useSaid("sidewalk");
  return (
    <>
      {n.store ? (
        <>
          <Do id="sidewalk" name="order" value={0}>
            Order a pork tamal
          </Do>
          <Do id="sidewalk" name="map">
            {n.screen === 2 ? "Back to the store" : "See the map"}
          </Do>
        </>
      ) : (
        <Do id="sidewalk" name="photo">
          Take a photo of the menu
        </Do>
      )}
    </>
  );
}

function HealthAR() {
  const { world } = useRun();
  const rate = Number(useSaid("healthar").rate ?? 0);
  return (
    <>
      <button type="button" className={`${s.block} ${s.push}`} onPointerDown={() => world.current?.act("healthar", "press")} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && world.current?.act("healthar", "press")}>
        Push
      </button>
      <Note>{!rate ? "Push in time with the marble, 110 a minute." : rate < 100 ? `${rate} a minute. Faster.` : rate > 120 ? `${rate} a minute. Slower.` : `${rate} a minute. Keep going.`}</Note>
    </>
  );
}

function PickleAI() {
  const { last } = useSaid("pickle-ai");
  return (
    <>
      <Do id="pickle-ai" name="high">
        Hit it high
      </Do>
      <Do id="pickle-ai" name="low">
        Hit it low
      </Do>
      <Note>{last === "high" ? "Too high, and it pops up." : last === "low" ? "Lower, and it clears the net clean." : "Or pull the red paddle up and down."}</Note>
    </>
  );
}

function ReSource() {
  const { part } = useSaid("resource");
  return (
    <>
      <Do id="resource" name="part">
        Drop a part
      </Do>
      <Note>{part ? `The ${part} is on its way to somebody.` : ""}</Note>
    </>
  );
}

function Proteus() {
  const { tag } = useSaid("proteus");
  return (
    <>
      <Do id="proteus" name="tag">
        {tag ? "Take the tag off" : "Put the tag on"}
      </Do>
      <Note>{tag ? "The grip is loose." : "The grip is tight."}</Note>
    </>
  );
}

function Trading() {
  const n = useSaid("trading");
  const { world } = useRun();
  const dial = (name: "tens" | "ones", v: number) => (
    <div className={s.dial} role="group" aria-label={name}>
      <button type="button" aria-label={`One fewer ${name}`} onClick={() => world.current?.act("trading", name, v - 1)}>
        &minus;
      </button>
      <span aria-live="polite">
        {v} {name}
      </span>
      <button type="button" aria-label={`One more ${name}`} onClick={() => world.current?.act("trading", name, v + 1)}>
        +
      </button>
    </div>
  );
  return (
    <>
      <Do id="trading" name="next">
        {n.hands ? "Another sum" : "Give me a sum"}
      </Do>
      {n.hands ? (
        <>
          {dial("tens", Number(n.tens ?? 0))}
          {dial("ones", Number(n.ones ?? 0))}
        </>
      ) : null}
      <Note>{n.hands ? (n.right ? `${n.sum} is ${n.got}. Yes.` : `${n.sum}. Slide the beads to the right.`) : ""}</Note>
    </>
  );
}

function Takes() {
  return (
    <>
      <Do id="takes" name="turn" value={1}>
        Next take
      </Do>
      <Do id="takes" name="turn" value={-1}>
        Back
      </Do>
    </>
  );
}

function End() {
  const { world } = useRun();
  return (
    <button type="button" className={s.block} onClick={() => world.current?.again()}>
      Send it again
    </button>
  );
}

const HANDS: Partial<Record<StopId, () => ReactNode>> = {
  top: () => <p className={s.hint}>Scroll to set the marble off. Press a letter, or drop in more marbles.</p>,
  vizweight: VizWeight,
  sidewalk: Sidewalk,
  healthar: HealthAR,
  "pickle-ai": PickleAI,
  resource: ReSource,
  proteus: Proteus,
  trading: Trading,
  takes: Takes,
  end: End,
};

export default function Hands({ id }: { id: StopId }) {
  const H = HANDS[id];
  return H ? (
    <div className={s.hands}>
      <H />
    </div>
  ) : null;
}
