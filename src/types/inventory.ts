export type VtoProvider = "youcam-clothes-v3" | "youcam-shoes";

export type ShoesVtoConfig = {
  gender: "female" | "male";
  style: "random";
};
export type VtoReadiness = "unchecked" | "checking" | "ready" | "retake";
export type InventoryStatus = "in-stock" | "reserved" | "sold" | "returned";

export type ConsignmentItem = {
  id: string;
  qrId: string;
  brand: string;
  name: string;
  category: string;
  labelSize: string;
  sizeSystem?: string;
  color?: string;
  material?: string;
  condition?: string;
  fitNotes?: string;
  measurements?: {
    chest?: string;
    waist?: string;
    hips?: string;
    length?: string;
    inseam?: string;
    other?: string;
  };
  originalImage?: string;
  vtoReferenceImage: string;
  vtoProvider: VtoProvider;
  garmentCategory?: "upper_body" | "lower_body" | "full_body";
  shoesConfig?: ShoesVtoConfig;
  vtoReadiness: VtoReadiness;
  vtoValidationMessage?: string;
  consignorNumber?: string;
  sellingPrice: number;
  currency: string;
  consignorShare?: number;
  storeShare?: number;
  intakeDate?: string;
  expiryDate?: string;
  status: InventoryStatus;
};

export type RackItemState = {
  itemId: string;
  taskId?: string;
  status: "queued" | "uploading" | "submitting" | "processing" | "success" | "error";
  resultUrl?: string;
  errorMessage?: string;
  decision?: "fitting-room" | "skip";
};

export type ShopperSession = {
  shopperImage?: string;
  selectedItemIds: string[];
  vtoByItemId: Record<string, RackItemState>;
};

// ── Local inventory (IndexedDB) ───────────────────────────────────────────────

export type LocalInventoryRecord = {
  item: ConsignmentItem;
  originalImage?: Blob;
  selectedReferenceImage?: Blob;
  createdAt: string;
  updatedAt: string;
};

export type ResolvedInventoryItem = {
  item: ConsignmentItem;
  displayImageUrl: string;
  referenceBlob?: Blob;
  isLocal: boolean;
};

// ── Shopper persistent state ──────────────────────────────────────────────────

export type ShopperMeasurements = {
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
};

export type ShopperPersistentState = {
  browsed: Array<{ itemId: string; viewedAt: string }>;
  rackItemIds: string[];
  fittingRoomItemIds: string[];
  skippedItemIds: string[];
  measurements?: ShopperMeasurements;
};
