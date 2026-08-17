import { describe, it, expect, beforeEach, vi } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";

beforeEach(() => {
  vi.resetModules();
  (globalThis as Record<string, unknown>).indexedDB = new IDBFactory();
});

import type { ConsignmentItem } from "@/types/inventory";
import { DEMO_ITEMS } from "@/data/items";

async function getRepo() {
  return import("../repository");
}
async function getStore() {
  return import("@/lib/db/inventory-store");
}

const LOCAL_ITEM: ConsignmentItem = {
  id: "local-repo-test",
  qrId: "qr-local-repo-test",
  brand: "Local Brand",
  name: "Local Coat",
  category: "coat",
  labelSize: "S",
  vtoReferenceImage: "",
  vtoProvider: "youcam-clothes-v3",
  garmentCategory: "upper_body",
  vtoReadiness: "unchecked",
  sellingPrice: 30,
  currency: "CHF",
  status: "in-stock",
};

describe("inventory repository", () => {
  it("listAllItems returns seeded items when no local items exist", async () => {
    const { listAllItems } = await getRepo();
    const items = await listAllItems();
    expect(items.length).toBeGreaterThanOrEqual(DEMO_ITEMS.length);
    const ids = items.map((r) => r.item.id);
    for (const seed of DEMO_ITEMS) {
      expect(ids).toContain(seed.id);
    }
  });

  it("listAllItems merges local items before seeded items", async () => {
    const { saveLocalItem } = await getStore();
    await saveLocalItem({
      id: LOCAL_ITEM.id,
      item: LOCAL_ITEM,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const { listAllItems } = await getRepo();
    const items = await listAllItems();
    const localEntry = items.find((r) => r.item.id === LOCAL_ITEM.id);
    expect(localEntry).toBeTruthy();
    expect(localEntry!.isLocal).toBe(true);
    const firstId = items[0].item.id;
    expect(firstId).toBe(LOCAL_ITEM.id);
  });

  it("getItemById resolves seeded item", async () => {
    const { getItemById } = await getRepo();
    const item = await getItemById(DEMO_ITEMS[0].id);
    expect(item).toBeTruthy();
    expect(item!.isLocal).toBe(false);
    expect(item!.item.id).toBe(DEMO_ITEMS[0].id);
  });

  it("getItemById resolves local item from IndexedDB", async () => {
    // Blob round-trip through fake-indexeddb/Node structured clone is unsupported.
    // Save without blob; verify the metadata resolves correctly.
    const { saveLocalItem } = await getStore();
    await saveLocalItem({
      id: LOCAL_ITEM.id,
      item: LOCAL_ITEM,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const { getItemById } = await getRepo();
    const resolved = await getItemById(LOCAL_ITEM.id);
    expect(resolved).toBeTruthy();
    expect(resolved!.isLocal).toBe(true);
    expect(resolved!.item.name).toBe(LOCAL_ITEM.name);
  });

  it("getItemById returns null for unknown local id", async () => {
    const { getItemById } = await getRepo();
    const result = await getItemById("local-nonexistent");
    expect(result).toBeNull();
  });

  it("clearing local items preserves seeded items", async () => {
    const { saveLocalItem } = await getStore();
    await saveLocalItem({
      id: LOCAL_ITEM.id,
      item: LOCAL_ITEM,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const { clearLocalItems } = await getStore();
    await clearLocalItems();
    const { listAllItems } = await getRepo();
    const items = await listAllItems();
    const localEntry = items.find((r) => r.item.id === LOCAL_ITEM.id);
    expect(localEntry).toBeUndefined();
    const seedCount = items.filter((r) => !r.isLocal).length;
    expect(seedCount).toBe(DEMO_ITEMS.length);
  });
});
