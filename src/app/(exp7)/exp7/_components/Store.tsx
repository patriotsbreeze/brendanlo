"use client";

import { useState } from "react";
import s from "./store.module.css";

/* What Sidewalk does, drawn, since there are no captures of it: a photo of a
 * menu becomes a store, the cart is on a map, and you order ahead. Rosa's is
 * made up, as all its vendors are. */

const MENU = [
  { name: "Pork tamal", price: 4, tint: "#e6b34d" },
  { name: "Rajas tamal", price: 4, tint: "#7dbb58" },
  { name: "Champurrado", price: 3, tint: "#8a4b2a" },
];
const STEPS = ["Menu", "Store", "Map", "Pickup"] as const;
type Step = (typeof STEPS)[number];
const START = [1, 0, 0];

export default function Store() {
  const [step, setStep] = useState<Step>("Menu");
  const [flash, setFlash] = useState(false);
  const [cart, setCart] = useState(START);
  const [cartAt, setCartAt] = useState(0);
  const total = MENU.reduce((n, m, i) => n + m.price * cart[i], 0);
  const add = (i: number, d: number) => setCart((c) => c.map((n, k) => (k === i ? Math.max(0, n + d) : n)));
  const snap = () => {
    setFlash(true);
    setTimeout(() => {
      setFlash(false);
      setStep("Store");
    }, 420);
  };

  return (
    <div className={s.wrap}>
      <div className={s.phone}>
        <div className={s.screen} data-flash={flash || undefined} data-step={step}>
          {step === "Menu" && (
            <>
              <div className={s.view}>
                <div className={s.board}>
                  <b>Rosa’s Tamales</b>
                  {MENU.map((m) => (
                    <p key={m.name}>
                      {m.name} <span>${m.price}</span>
                    </p>
                  ))}
                </div>
                <i className={s.corners} aria-hidden="true" />
              </div>
              <button type="button" className={s.shutter} onClick={snap}>
                <span className={s.ring} aria-hidden="true" />
                Photograph the menu
              </button>
            </>
          )}
          {step === "Store" && (
            <>
              <p className={s.top}>Rosa’s Tamales</p>
              <ul className={s.items}>
                {MENU.map((m, i) => (
                  <li key={m.name}>
                    <i style={{ background: m.tint }} aria-hidden="true" />
                    <span>
                      {m.name}
                      <br />
                      <b>${m.price}</b>
                    </span>
                    <span className={s.count}>
                      <button type="button" aria-label={`One less ${m.name}`} onClick={() => add(i, -1)} disabled={!cart[i]}>
                        −
                      </button>
                      <output aria-label={`${m.name} in the order`}>{cart[i]}</output>
                      <button type="button" aria-label={`One more ${m.name}`} onClick={() => add(i, 1)}>
                        +
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <button type="button" className={s.go} disabled={!total} onClick={() => setStep("Pickup")}>
                Order ahead{total ? `, $${total}` : ""}
              </button>
            </>
          )}
          {step === "Map" && (
            <>
              <p className={s.top}>Carts near you</p>
              <div className={s.map}>
                <svg viewBox="0 0 260 330" aria-hidden="true">
                  <rect width="260" height="330" fill="#cfe6c4" />
                  <g stroke="#fff8ec" strokeWidth="17">
                    <path d="M46-10 86 340M126-10 166 340M206-10 246 340" />
                    <path d="M-10 78 270 46M-10 168 270 136M-10 258 270 226" />
                  </g>
                  <path d="M92 96l34-4 9 74-34 4z" fill="#8cc684" />
                  <path d="M-10 312C80 280 150 330 270 288v50H-10z" fill="#7fd0ea" />
                </svg>
                {[
                  [24, 26, "Rosa’s Tamales, on the map"],
                  [62, 47, "Another cart"],
                  [37, 71, "Another cart"],
                ].map(([x, y, name], i) => (
                  <button key={i} type="button" className={s.pin} style={{ left: `${x}%`, top: `${y}%` }} aria-label={String(name)} aria-pressed={cartAt === i} onClick={() => setCartAt(i)}>
                    <svg viewBox="0 0 40 52" aria-hidden="true">
                      <path d="M20 51C8 34 2 27 2 19a18 18 0 0 1 36 0c0 8-6 15-18 32z" />
                      <circle cx="20" cy="19" r="7.5" />
                    </svg>
                  </button>
                ))}
              </div>
              {cartAt === 0 ? (
                <button type="button" className={s.go} onClick={() => setStep("Store")}>
                  Open Rosa’s menu
                </button>
              ) : (
                <p className={s.note}>This one has no menu yet.</p>
              )}
            </>
          )}
          {step === "Pickup" && (
            <>
              <p className={s.top}>Rosa’s Tamales</p>
              <div className={s.ticket}>
                <b>Ready to pick up</b>
                {MENU.map((m, i) =>
                  cart[i] ? (
                    <p key={m.name}>
                      {cart[i]} × {m.name} <span>${m.price * cart[i]}</span>
                    </p>
                  ) : null,
                )}
                <p>
                  Total <span>${total}</span>
                </p>
              </div>
              <button
                type="button"
                className={s.go}
                onClick={() => {
                  setCart(START);
                  setStep("Menu");
                }}
              >
                Start over
              </button>
            </>
          )}
        </div>
      </div>
      <div className={s.steps}>
        {STEPS.map((x) => (
          <button key={x} type="button" aria-pressed={x === step} onClick={() => setStep(x)}>
            {x}
          </button>
        ))}
      </div>
    </div>
  );
}
