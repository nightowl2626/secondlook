import { describe, it, expect, beforeEach, vi } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";

beforeEach(() => {
  vi.resetModules();
  (globalThis as Record<string, unknown>).indexedDB = new IDBFactory();
});

async function getStore() {
  const mod = await import("../shopper-store");
  return mod;
}

describe("shopper-store", () => {
  it("returns default state when nothing is stored", async () => {
    const { getShopperState } = await getStore();
    const state = await getShopperState();
    expect(state.browsed).toEqual([]);
    expect(state.rackItemIds).toEqual([]);
    expect(state.fittingRoomItemIds).toEqual([]);
    expect(state.skippedItemIds).toEqual([]);
  });

  it("recordBrowsed adds item to top of browsed list", async () => {
    const { recordBrowsed, getShopperState } = await getStore();
    await recordBrowsed("item-a");
    await recordBrowsed("item-b");
    const state = await getShopperState();
    expect(state.browsed[0].itemId).toBe("item-b");
    expect(state.browsed[1].itemId).toBe("item-a");
  });

  it("recordBrowsed deduplicates and updates timestamp on repeat view", async () => {
    const { recordBrowsed, getShopperState } = await getStore();
    await recordBrowsed("item-a");
    await recordBrowsed("item-b");
    await recordBrowsed("item-a");
    const state = await getShopperState();
    const aEntries = state.browsed.filter((b) => b.itemId === "item-a");
    expect(aEntries).toHaveLength(1);
    expect(state.browsed[0].itemId).toBe("item-a");
  });

  it("addToRack and removeFromRack work", async () => {
    const { addToRack, removeFromRack, getShopperState } = await getStore();
    await addToRack("item-a");
    await addToRack("item-b");
    let state = await getShopperState();
    expect(state.rackItemIds).toContain("item-a");
    expect(state.rackItemIds).toContain("item-b");
    await removeFromRack("item-a");
    state = await getShopperState();
    expect(state.rackItemIds).not.toContain("item-a");
    expect(state.rackItemIds).toContain("item-b");
  });

  it("addToFittingRoom persists fitting room list", async () => {
    const { addToFittingRoom, getShopperState } = await getStore();
    await addToFittingRoom("item-x");
    const state = await getShopperState();
    expect(state.fittingRoomItemIds).toContain("item-x");
  });

  it("addSkipped removes from rack and adds to skipped", async () => {
    const { addToRack, addSkipped, getShopperState } = await getStore();
    await addToRack("item-z");
    await addSkipped("item-z");
    const state = await getShopperState();
    expect(state.skippedItemIds).toContain("item-z");
    expect(state.rackItemIds).not.toContain("item-z");
  });

  it("clearShopperState resets all lists", async () => {
    const { addToRack, addToFittingRoom, recordBrowsed, clearShopperState, getShopperState } = await getStore();
    await addToRack("item-a");
    await addToFittingRoom("item-b");
    await recordBrowsed("item-c");
    await clearShopperState();
    const state = await getShopperState();
    expect(state.rackItemIds).toHaveLength(0);
    expect(state.fittingRoomItemIds).toHaveLength(0);
    expect(state.browsed).toHaveLength(0);
  });

  it("returns undefined measurements for an old shopper record without measurements", async () => {
    const { setShopperState, getShopperState } = await getStore();
    await setShopperState({
      browsed: [],
      rackItemIds: [],
      fittingRoomItemIds: [],
      skippedItemIds: [],
    });
    const state = await getShopperState();
    expect(state.measurements).toBeUndefined();
  });

  it("persists shopper measurements", async () => {
    const { setShopperState, getShopperState } = await getStore();
    await setShopperState({
      browsed: [],
      rackItemIds: [],
      fittingRoomItemIds: [],
      skippedItemIds: [],
      measurements: { chestCm: 88, waistCm: 70, hipsCm: 96 },
    });
    const state = await getShopperState();
    expect(state.measurements).toEqual({ chestCm: 88, waistCm: 70, hipsCm: 96 });
  });

  it("setShopperMeasurements updates measurements only", async () => {
    const { addToRack, setShopperMeasurements, getShopperState } = await getStore();
    await addToRack("item-a");
    await setShopperMeasurements({ chestCm: 90 });
    const state = await getShopperState();
    expect(state.measurements).toEqual({ chestCm: 90 });
    expect(state.rackItemIds).toContain("item-a");
  });

  it("clearShopperState removes measurements", async () => {
    const { setShopperMeasurements, clearShopperState, getShopperState } = await getStore();
    await setShopperMeasurements({ chestCm: 88, waistCm: 70, hipsCm: 96 });
    await clearShopperState();
    const state = await getShopperState();
    expect(state.measurements).toBeUndefined();
  });
});
