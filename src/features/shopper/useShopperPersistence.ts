"use client";

import { useCallback, useEffect, useState } from "react";
import type { ShopperMeasurements, ShopperPersistentState } from "@/types/inventory";

const DEFAULT: ShopperPersistentState = {
  browsed: [],
  rackItemIds: [],
  fittingRoomItemIds: [],
  skippedItemIds: [],
  measurements: undefined,
};

export type ShopperPersistenceActions = {
  recordBrowsed(itemId: string): void;
  addToRack(itemId: string): void;
  removeFromRack(itemId: string): void;
  setRackItems(ids: string[]): void;
  addToFittingRoom(itemId: string): void;
  removeFromFittingRoom(itemId: string): void;
  addSkipped(itemId: string): void;
  setMeasurements(measurements: ShopperMeasurements | undefined): void;
};

async function persistState(state: ShopperPersistentState) {
  try {
    const { setShopperState } = await import("@/lib/db/shopper-store");
    await setShopperState(state);
  } catch { /* ignore persistence failure */ }
}

export function useShopperPersistence(): ShopperPersistentState & ShopperPersistenceActions & { ready: boolean } {
  const [state, setState] = useState<ShopperPersistentState>(DEFAULT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { getShopperState } = await import("@/lib/db/shopper-store");
        const persisted = await getShopperState();
        if (!cancelled) {
          setState(persisted);
          setReady(true);
        }
      } catch {
        if (!cancelled) setReady(true);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  function update(updater: (s: ShopperPersistentState) => ShopperPersistentState) {
    setState((prev) => {
      const next = updater(prev);
      void persistState(next);
      return next;
    });
  }

  const recordBrowsed = useCallback((itemId: string) => {
    update((s) => {
      const now = new Date().toISOString();
      const filtered = s.browsed.filter((b) => b.itemId !== itemId);
      return { ...s, browsed: [{ itemId, viewedAt: now }, ...filtered].slice(0, 20) };
    });
  }, []);

  const addToRack = useCallback((itemId: string) => {
    update((s) => {
      if (s.rackItemIds.includes(itemId)) return s;
      return { ...s, rackItemIds: [...s.rackItemIds, itemId] };
    });
  }, []);

  const removeFromRack = useCallback((itemId: string) => {
    update((s) => ({ ...s, rackItemIds: s.rackItemIds.filter((id) => id !== itemId) }));
  }, []);

  const setRackItems = useCallback((ids: string[]) => {
    update((s) => ({ ...s, rackItemIds: ids }));
  }, []);

  const addToFittingRoom = useCallback((itemId: string) => {
    update((s) => {
      if (s.fittingRoomItemIds.includes(itemId)) return s;
      return { ...s, fittingRoomItemIds: [...s.fittingRoomItemIds, itemId] };
    });
  }, []);

  const removeFromFittingRoom = useCallback((itemId: string) => {
    update((s) => ({
      ...s,
      fittingRoomItemIds: s.fittingRoomItemIds.filter((id) => id !== itemId),
    }));
  }, []);

  const addSkipped = useCallback((itemId: string) => {
    update((s) => {
      if (s.skippedItemIds.includes(itemId)) return s;
      return {
        ...s,
        skippedItemIds: [...s.skippedItemIds, itemId],
        rackItemIds: s.rackItemIds.filter((id) => id !== itemId),
      };
    });
  }, []);

  const setMeasurements = useCallback((measurements: ShopperMeasurements | undefined) => {
    update((s) => ({ ...s, measurements }));
  }, []);

  return {
    ...state,
    ready,
    recordBrowsed,
    addToRack,
    removeFromRack,
    setRackItems,
    addToFittingRoom,
    removeFromFittingRoom,
    addSkipped,
    setMeasurements,
  };
}
