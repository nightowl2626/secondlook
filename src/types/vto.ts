// ── Rack types ────────────────────────────────────────────────────────────────

export type RackItemStatus =
  | "queued"
  | "submitting"
  | "processing"
  | "success"
  | "error";

export type RackItemState = {
  itemId: string;
  taskId?: string;
  status: RackItemStatus;
  resultUrl?: string;
  errorCode?: string;
  errorMessage?: string;
  decision?: "fitting-room" | "skip";
};

export type RackState = {
  itemIds: string[];
  byItemId: Record<string, RackItemState>;
  running: boolean;
};

// ── Shopper session types ──────────────────────────────────────────────────────

export type ShopperPhoto = {
  file: File;
  previewUrl: string;
};

export type FittingDecision = "fitting-room" | "skip";

export type ShopperSessionValue = {
  photo: ShopperPhoto | null;
  setPhoto(file: File): void;
  clearPhoto(): void;
  decisions: Record<string, FittingDecision | undefined>;
  setDecision(itemId: string, decision: FittingDecision): void;
};
