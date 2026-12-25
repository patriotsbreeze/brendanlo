"use client";

import type { DrillSpec } from "../../_lib/drills";
import { memoryEngine } from "../../_lib/engines/memory";
import type { Asks } from "../../_lib/make";
import { Runner } from "../Runner";

export default function Run(p: { spec: DrillSpec; asks: Asks }) {
  return <Runner {...p} engine={memoryEngine} />;
}
