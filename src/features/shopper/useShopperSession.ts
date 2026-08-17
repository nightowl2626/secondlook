"use client";

import { useContext } from "react";
import { ShopperSessionContext } from "./ShopperSessionProvider";

export function useShopperSession() {
  const ctx = useContext(ShopperSessionContext);
  if (!ctx) throw new Error("useShopperSession must be used inside ShopperSessionProvider");
  return ctx;
}
