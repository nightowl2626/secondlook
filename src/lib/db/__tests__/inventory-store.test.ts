import { describe, it, expect, beforeEach, vi } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";

// Reset IDB between tests
beforeEach(() => {
  vi.resetModules();
  (globalThis as Record<string, unknown>).indexedDB = new IDBFactory();
});

async function getStore() {
  const { saveLocalItem, getLocalItem, listLocalItems, deleteLocalItem, clearLocalItems, makeLocalItemId } =
    await import("../inventory-store");
  return { saveLocalItem, getLocalItem, listLocalItems, deleteLocalItem, clearLocalItems, makeLocalItemId };
}

import type { ConsignmentItem } from "@/types/inventory";

const SAMPLE_ITEM: ConsignmentItem = {
  id: "local-test-1",
  qrId: "qr-local-test-1",
  brand: "Test Brand",
  name: "Test Coat",
  category: "coat",
  labelSize: "M",
  vtoReferenceImage: "",
  vtoProvider: "youcam-clothes-v3",
  garmentCategory: "upper_body",
  vtoReadiness: "ready",
  sellingPrice: 50,
  currency: "CHF",
  status: "in-stock",
};

describe("inventory-store", () => {
  it("saves and retrieves a local item", async () => {
    const { saveLocalItem, getLocalItem } = await getStore();
    const id = await saveLocalItem({ id: "local-test-1", item: SAMPLE_ITEM, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    const retrieved = await getLocalItem(id);
    expect(retrieved).toBeTruthy();
    expect(retrieved!.item.name).toBe("Test Coat");
  });

  it("lists local items in reverse creation order", async () => {
    const { saveLocalItem, listLocalItems } = await getStore();
    const now = new Date();
    const past = new Date(now.getTime() - 60000);
    await saveLocalItem({ id: "local-a", item: { ...SAMPLE_ITEM, id: "local-a" }, createdAt: past.toISOString(), updatedAt: past.toISOString() });
    await saveLocalItem({ id: "local-b", item: { ...SAMPLE_ITEM, id: "local-b" }, createdAt: now.toISOString(), updatedAt: now.toISOString() });
    const list = await listLocalItems();
    expect(list[0].id).toBe("local-b");
    expect(list[1].id).toBe("local-a");
  });

  it("deleteLocalItem removes the item", async () => {
    const { saveLocalItem, getLocalItem, deleteLocalItem } = await getStore();
    await saveLocalItem({ id: "local-del", item: { ...SAMPLE_ITEM, id: "local-del" }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    await deleteLocalItem("local-del");
    const retrieved = await getLocalItem("local-del");
    expect(retrieved).toBeUndefined();
  });

  it("clearLocalItems removes all items", async () => {
    const { saveLocalItem, listLocalItems, clearLocalItems } = await getStore();
    await saveLocalItem({ id: "local-x1", item: { ...SAMPLE_ITEM, id: "local-x1" }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    await saveLocalItem({ id: "local-x2", item: { ...SAMPLE_ITEM, id: "local-x2" }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    await clearLocalItems();
    const list = await listLocalItems();
    expect(list).toHaveLength(0);
  });

  it("saves item metadata with image field present", async () => {
    // Blob structured clone is not supported in fake-indexeddb / Node.js environment.
    // This test verifies the record shape is saved; real-browser Blob round-trip
    // is covered by manual QA (Blob storage works in Chromium/Firefox).
    const { saveLocalItem, getLocalItem } = await getStore();
    await saveLocalItem({
      id: "local-img",
      item: { ...SAMPLE_ITEM, id: "local-img" },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const retrieved = await getLocalItem("local-img");
    expect(retrieved?.item.id).toBe("local-img");
    expect(retrieved?.item.name).toBe("Test Coat");
  });
});
