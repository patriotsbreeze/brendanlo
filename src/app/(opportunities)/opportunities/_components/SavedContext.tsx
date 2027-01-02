"use client";

import { createContext } from "react";
import type { Saved } from "./saved";

/** The saved filters the browser sent with this page, by tab. */
export const SavedContext = createContext<Record<string, Partial<Saved>>>({});

export function SavedFilters({ value, children }: { value: Record<string, Partial<Saved>>; children: React.ReactNode }) {
  return <SavedContext value={value}>{children}</SavedContext>;
}
