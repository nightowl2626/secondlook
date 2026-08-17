import type { ConsignmentItem, ResolvedInventoryItem } from "@/types/inventory";
import { DEMO_ITEMS } from "@/data/items";

// ── Server-safe synchronous helpers (seeded items only) ──────────────────────

export function listDemoItems(): readonly ConsignmentItem[] {
  return DEMO_ITEMS;
}

export function getDemoItem(id: string): ConsignmentItem | null {
  return DEMO_ITEMS.find((item) => item.id === id) ?? null;
}

// ── Browser-side async helpers (seeded + local) ───────────────────────────────

export function resolveSeededItem(item: ConsignmentItem): ResolvedInventoryItem {
  return {
    item,
    displayImageUrl: item.vtoReferenceImage,
    isLocal: false,
  };
}

export async function listAllItems(): Promise<ResolvedInventoryItem[]> {
  const { listLocalItems } = await import("@/lib/db/inventory-store");
  const localRecords = await listLocalItems();

  const localResolved: ResolvedInventoryItem[] = localRecords.map((record) => {
    let displayImageUrl = "";
    if (record.selectedReferenceImage) {
      displayImageUrl = URL.createObjectURL(record.selectedReferenceImage);
    } else if (record.originalImage) {
      displayImageUrl = URL.createObjectURL(record.originalImage);
    }
    return {
      item: record.item,
      displayImageUrl,
      referenceBlob: record.selectedReferenceImage ?? record.originalImage,
      isLocal: true,
    };
  });

  const seededResolved = DEMO_ITEMS.map(resolveSeededItem);
  return [...localResolved, ...seededResolved];
}

export async function getItemById(id: string): Promise<ResolvedInventoryItem | null> {
  if (!id.startsWith("local-")) {
    const seed = getDemoItem(id);
    return seed ? resolveSeededItem(seed) : null;
  }

  const { getLocalItem } = await import("@/lib/db/inventory-store");
  const record = await getLocalItem(id);
  if (!record) return null;

  let displayImageUrl = "";
  if (record.selectedReferenceImage) {
    displayImageUrl = URL.createObjectURL(record.selectedReferenceImage);
  } else if (record.originalImage) {
    displayImageUrl = URL.createObjectURL(record.originalImage);
  }
  return {
    item: record.item,
    displayImageUrl,
    referenceBlob: record.selectedReferenceImage ?? record.originalImage,
    isLocal: true,
  };
}
