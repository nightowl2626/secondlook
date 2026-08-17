import { getDb } from "./client";
import type { LocalInventoryRecord, ConsignmentItem } from "@/types/inventory";
import { randomUUID } from "@/lib/uuid";

export type PersistedLocalItem = LocalInventoryRecord & { id: string };

export function makeLocalItemId(): string {
  return `local-${randomUUID()}`;
}

export async function saveLocalItem(record: Partial<PersistedLocalItem> & { item: LocalInventoryRecord["item"] }): Promise<string> {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = record.id ?? record.item.id ?? makeLocalItemId();
  const persisted: PersistedLocalItem = {
    ...record,
    id,
    item: { ...record.item, id },
    updatedAt: now,
    createdAt: record.createdAt ?? now,
  };
  await db.put("localItems", persisted);
  return id;
}

export async function getLocalItem(id: string): Promise<PersistedLocalItem | undefined> {
  const db = await getDb();
  return db.get("localItems", id);
}

export async function listLocalItems(): Promise<PersistedLocalItem[]> {
  const db = await getDb();
  const all = await db.getAll("localItems");
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteLocalItem(id: string): Promise<void> {
  const db = await getDb();
  await db.delete("localItems", id);
}

export async function clearLocalItems(): Promise<void> {
  const db = await getDb();
  await db.clear("localItems");
}

export function buildLocalConsignmentItem(draft: {
  name: string;
  brand: string;
  category: string;
  labelSize: string;
  sizeSystem?: string;
  color?: string;
  material?: string;
  condition?: string;
  fitNotes?: string;
  sellingPrice: number;
  currency: string;
  consignorNumber?: string;
  consignorShare?: number;
  storeShare?: number;
  garmentCategory?: ConsignmentItem["garmentCategory"];
  vtoReadiness: ConsignmentItem["vtoReadiness"];
}): ConsignmentItem {
  const id = makeLocalItemId();
  return {
    id,
    qrId: `qr-${id}`,
    brand: draft.brand || "—",
    name: draft.name || "Unnamed item",
    category: draft.category || "other",
    labelSize: draft.labelSize || "—",
    sizeSystem: draft.sizeSystem,
    color: draft.color,
    material: draft.material,
    condition: draft.condition,
    fitNotes: draft.fitNotes,
    vtoReferenceImage: "",
    vtoProvider: "youcam-clothes-v3",
    garmentCategory: draft.garmentCategory,
    vtoReadiness: draft.vtoReadiness,
    sellingPrice: draft.sellingPrice,
    currency: draft.currency || "CHF",
    consignorNumber: draft.consignorNumber,
    consignorShare: draft.consignorShare,
    storeShare: draft.storeShare,
    intakeDate: new Date().toISOString().slice(0, 10),
    status: "in-stock",
  };
}
