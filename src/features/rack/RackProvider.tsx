"use client";

import React, { createContext, useReducer, useCallback, useContext, useEffect } from "react";
import { rackReducer, makeInitialRackState } from "./reducer";
import type { RackState } from "@/types/vto";
import type { RackAction } from "./reducer";
import { ShopperPersistenceContext } from "@/features/shopper/ShopperPersistenceProvider";

export type RackContextValue = {
  state: RackState;
  dispatch: React.Dispatch<RackAction>;
  addItem(itemId: string): void;
  removeItem(itemId: string): void;
  setDecision(itemId: string, decision: "fitting-room" | "skip"): void;
  retryItem(itemId: string): void;
  clearRack(): void;
};

export const RackContext = createContext<RackContextValue | null>(null);

export function RackProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(rackReducer, undefined, makeInitialRackState);
  const persistence = useContext(ShopperPersistenceContext);

  // Hydrate rack from persistent state on mount
  useEffect(() => {
    if (!persistence?.ready) return;
    const { rackItemIds } = persistence;
    for (const id of rackItemIds) {
      if (!state.byItemId[id]) {
        dispatch({ type: "ADD_ITEM", itemId: id });
      }
    }
  // Only run once after persistence is ready
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistence?.ready]);

  const addItem = useCallback((itemId: string) => {
    dispatch({ type: "ADD_ITEM", itemId });
    persistence?.addToRack(itemId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistence]);

  const removeItem = useCallback((itemId: string) => {
    dispatch({ type: "REMOVE_ITEM", itemId });
    persistence?.removeFromRack(itemId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistence]);

  const setDecision = useCallback(
    (itemId: string, decision: "fitting-room" | "skip") =>
      dispatch({ type: "SET_DECISION", itemId, decision }),
    []
  );
  const retryItem = useCallback((itemId: string) => dispatch({ type: "RETRY_ITEM", itemId }), []);
  const clearRack = useCallback(() => {
    dispatch({ type: "CLEAR_RACK" });
    persistence?.setRackItems([]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistence]);

  return (
    <RackContext.Provider value={{ state, dispatch, addItem, removeItem, setDecision, retryItem, clearRack }}>
      {children}
    </RackContext.Provider>
  );
}
