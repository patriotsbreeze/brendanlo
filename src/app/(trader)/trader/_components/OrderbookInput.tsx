"use client";

import { useState } from "react";
import type { Given, OrderbookQ } from "../_lib/questions";

/* An orderbook puzzle: a card for each product or bundle, with "sell" at its
 * bid and "buy" at its ask. Each tap trades one more unit; the badge beside a
 * side takes one back. Underneath, the cash so far and where each fruit
 * stands, then "submit arbitrage". A wrong submit keeps the same question (the
 * runner says so), so the picks stay until the question changes. */

type Picks = { q: OrderbookQ; buy: number[]; sell: number[] };
type Side = "buy" | "sell";

const fresh = (q: OrderbookQ): Picks => ({ q, buy: q.cards.map(() => 0), sell: q.cards.map(() => 0) });

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

export function OrderbookInput({ q, onAnswer, locked }: { q: OrderbookQ; onAnswer: (g: Given) => void; locked: boolean }) {
  const [state, setState] = useState<Picks>(() => fresh(q));
  const picks = state.q === q ? state : fresh(q);
  const max = q.maxUnits;

  const change = (side: Side, i: number, by: 1 | -1) =>
    setState((s) => {
      const cur = s.q === q ? s : fresh(q);
      const list = [...cur[side]];
      list[i] = Math.min(max, Math.max(0, list[i] + by));
      return { ...cur, [side]: list };
    });

  const fruits = [...new Set(q.cards.flatMap((c) => Object.keys(c.holds)))];
  const net = fruits.map((f) => q.cards.reduce((sum, c, i) => sum + (picks.buy[i] - picks.sell[i]) * (c.holds[f] ?? 0), 0));
  const cash = q.cards.reduce((sum, c, i) => sum + picks.sell[i] * c.bid - picks.buy[i] * c.ask, 0);
  const any = picks.buy.some((n) => n > 0) || picks.sell.some((n) => n > 0);

  return (
    <div className="ob">
      <ul className="obCards">
        {q.cards.map((c, i) => {
          const bundle = Object.keys(c.holds).length > 1 || Object.values(c.holds).some((n) => n > 1);
          return (
            <li key={i} className="obCard">
              <p className="obName">{c.name}</p>
              <p className="obKind">{bundle ? "bundle" : "product"}</p>
              <div className="obSides">
                <Trade side="sell" name={c.name} price={c.bid} n={picks.sell[i]} max={max} locked={locked} onChange={(by) => change("sell", i, by)} />
                <Trade side="buy" name={c.name} price={c.ask} n={picks.buy[i]} max={max} locked={locked} onChange={(by) => change("buy", i, by)} />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="obTally" aria-live="polite">
        <p className="obCash">
          cash <b>{signed(cash)}</b>
        </p>
        <ul className="obNet" aria-label="position in each fruit">
          {fruits.map((f, j) => (
            <li key={f} className={net[j] < 0 ? "short" : undefined}>
              {f} <b>{signed(net[j])}</b>
              {/* Its room is kept, or the line would wrap, and the submit button move,
                  as trades go in. */}
              <span className={net[j] < 0 ? undefined : "obNotShort"} aria-hidden={net[j] >= 0}>
                {" short"}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="obActions">
        <button
          type="button"
          className="button"
          disabled={locked || !any}
          onClick={() => onAnswer({ kind: "orderbook", buy: [...picks.buy], sell: [...picks.sell] })}
        >
          submit arbitrage
        </button>
        <button type="button" className="link" disabled={locked || !any} onClick={() => setState(fresh(q))}>
          clear
        </button>
      </div>
    </div>
  );
}

function Trade({
  side,
  name,
  price,
  n,
  max,
  locked,
  onChange,
}: {
  side: Side;
  name: string;
  price: number;
  n: number;
  max: number;
  locked: boolean;
  onChange: (by: 1 | -1) => void;
}) {
  const done = side === "buy" ? "bought" : "sold";
  return (
    <div className={`obSide ${side}`}>
      <button
        type="button"
        className={`obTrade ${side}`}
        disabled={locked || n >= max}
        aria-label={`${side} one ${name} at ${price}${n > 0 ? `, ${n} ${done}` : ""}`}
        onClick={() => onChange(1)}
      >
        {side} <b>{price}</b>
      </button>
      <button
        type="button"
        className={`obCount ${side}`}
        disabled={locked || n === 0}
        aria-hidden={n === 0}
        tabIndex={n === 0 ? -1 : undefined}
        aria-label={`take back one ${name}, ${n} ${done}`}
        title="take one back"
        onClick={() => onChange(-1)}
      >
        {n}
      </button>
    </div>
  );
}
