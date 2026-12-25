"use client";

import type { DrillSpec } from "../../_lib/drills";
import { probabilityEngine } from "../../_lib/engines/probability";
import type { Asks } from "../../_lib/make";
import { Runner } from "../Runner";

export default function Run(p: { spec: DrillSpec; asks: Asks }) {
  return <Runner {...p} engine={probabilityEngine} />;
}
