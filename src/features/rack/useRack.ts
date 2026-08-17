"use client";

import { useContext } from "react";
import { RackContext } from "./RackProvider";
import type { RackContextValue } from "./RackProvider";

export function useRack(): RackContextValue {
  const ctx = useContext(RackContext);
  if (!ctx) throw new Error("useRack must be used inside <RackProvider>");
  return ctx;
}
