"use client";

import React, { createContext, useContext } from "react";
import { useShopperPersistence, type ShopperPersistenceActions } from "./useShopperPersistence";
import type { ShopperPersistentState } from "@/types/inventory";

type ShopperPersistenceValue = ShopperPersistentState & ShopperPersistenceActions & { ready: boolean };

export const ShopperPersistenceContext = createContext<ShopperPersistenceValue | null>(null);

export function ShopperPersistenceProvider({ children }: { children: React.ReactNode }) {
  const value = useShopperPersistence();
  return (
    <ShopperPersistenceContext.Provider value={value}>
      {children}
    </ShopperPersistenceContext.Provider>
  );
}

export function useShopperPersistenceContext(): ShopperPersistenceValue {
  const ctx = useContext(ShopperPersistenceContext);
  if (!ctx) throw new Error("useShopperPersistenceContext must be inside ShopperPersistenceProvider");
  return ctx;
}
