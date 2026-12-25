"use client";

import type { DrillSpec } from "../../_lib/drills";
import { intervalEngine } from "../../_lib/engines/interval";
import type { Asks } from "../../_lib/make";
import { Runner } from "../Runner";

export default function Run(p: { spec: DrillSpec; asks: Asks }) {
  return <Runner {...p} engine={intervalEngine} />;
}
