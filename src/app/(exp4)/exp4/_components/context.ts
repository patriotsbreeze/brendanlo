"use client";

import { createContext, useContext } from "react";
import type { State } from "../../../_worlds/kit/useWorld";

/** What a piece of the page needs to know about the set. */
export type TvState = {
  state: State;
  reduced: boolean;
  on: number;
  pics: Record<string, string>;
  takes: { text: string; why: string[] }[];
  small: string[];
};
export const TvContext = createContext<TvState>({ state: "wait", reduced: false, on: 0, pics: {}, takes: [], small: [] });
export const useTv = () => useContext(TvContext);
