"use client";

import { createContext, useContext } from "react";
import type { Said, StopId } from "./talk";

/* What a sign needs to know about the street behind it. */

export type StreetNow = {
  /** The scene is up: buttons do something. */
  live: boolean;
  here: StopId;
  said: Partial<Record<StopId, Said>>;
  act(stop: StopId, what: string, arg?: number): void;
  show(stop: StopId, shot: number): void;
};
export const StreetContext = createContext<StreetNow>({ live: false, here: "start", said: {}, act() {}, show() {} });
export const useStreet = () => useContext(StreetContext);
