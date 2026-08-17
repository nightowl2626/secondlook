import { getDb } from "./client";
import type { ShopperMeasurements, ShopperPersistentState } from "@/types/inventory";

const BROWSED_CAP = 20;

const DEFAULT_STATE: ShopperPersistentState = {
  browsed: [],
  rackItemIds: [],
  fittingRoomItemIds: [],
  skippedItemIds: [],
  measurements: undefined,
};

export async function getShopperState(): Promise<ShopperPersistentState> {
  const db = await getDb();
  const record = await db.get("shopperState", "singleton");
  if (!record) return { ...DEFAULT_STATE };
  const { id: _id, ...stored } = record;
  return { ...DEFAULT_STATE, ...stored };
}

export async function setShopperState(state: ShopperPersistentState): Promise<void> {
  const db = await getDb();
  await db.put("shopperState", { ...state, id: "singleton" });
}

export async function recordBrowsed(itemId: string): Promise<void> {
  const state = await getShopperState();
  const now = new Date().toISOString();
  const filtered = state.browsed.filter((b) => b.itemId !== itemId);
  const updated = [{ itemId, viewedAt: now }, ...filtered].slice(0, BROWSED_CAP);
  await setShopperState({ ...state, browsed: updated });
}

export async function addToRack(itemId: string): Promise<void> {
  const state = await getShopperState();
  if (state.rackItemIds.includes(itemId)) return;
  await setShopperState({ ...state, rackItemIds: [...state.rackItemIds, itemId] });
}

export async function removeFromRack(itemId: string): Promise<void> {
  const state = await getShopperState();
  await setShopperState({ ...state, rackItemIds: state.rackItemIds.filter((id) => id !== itemId) });
}

export async function setRackItems(itemIds: string[]): Promise<void> {
  const state = await getShopperState();
  await setShopperState({ ...state, rackItemIds: itemIds });
}

export async function addToFittingRoom(itemId: string): Promise<void> {
  const state = await getShopperState();
  if (state.fittingRoomItemIds.includes(itemId)) return;
  await setShopperState({ ...state, fittingRoomItemIds: [...state.fittingRoomItemIds, itemId] });
}

export async function removeFromFittingRoom(itemId: string): Promise<void> {
  const state = await getShopperState();
  await setShopperState({
    ...state,
    fittingRoomItemIds: state.fittingRoomItemIds.filter((id) => id !== itemId),
  });
}

export async function addSkipped(itemId: string): Promise<void> {
  const state = await getShopperState();
  if (state.skippedItemIds.includes(itemId)) return;
  await setShopperState({
    ...state,
    skippedItemIds: [...state.skippedItemIds, itemId],
    rackItemIds: state.rackItemIds.filter((id) => id !== itemId),
  });
}

export async function setShopperMeasurements(
  measurements: ShopperMeasurements | undefined
): Promise<void> {
  const state = await getShopperState();
  await setShopperState({ ...state, measurements });
}

export async function clearShopperState(): Promise<void> {
  await setShopperState({ ...DEFAULT_STATE });
}
