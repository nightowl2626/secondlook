import type { ConsignmentItem } from "@/types/inventory";
import type { ItemAnalysis, ItemAnalysisField } from "@/lib/openrouter/item-analysis";

export type { ItemAnalysis, ItemAnalysisField };

export type IntakeStep = "photo" | "readiness" | "details" | "tag";

export type ItemAnalysisState = {
  status: "idle" | "analyzing" | "success" | "error";
  result?: ItemAnalysis;
  appliedFields: ItemAnalysisField[];
  error?: string;
  attempt: number;
};

export type LocalReadiness = {
  status: "unchecked" | "checking" | "ready" | "retake";
  checks: {
    imagePresent: boolean;
    supportedType: boolean;
    underSizeLimit: boolean;
    usableDimensions: boolean;
    categorySelected: boolean;
  };
  message?: string;
};

export type IntakeDraft = {
  demoFixtureId?: string;
  photo: File | null;
  photoPreviewUrl?: string;
  step: IntakeStep;
  readiness: LocalReadiness;
  item: ConsignmentItem;
  referenceChoice: "original" | "enhanced";
  enhancedImageUrl?: string;
  itemAnalysis: ItemAnalysisState;
};

export const INITIAL_READINESS: LocalReadiness = {
  status: "unchecked",
  checks: {
    imagePresent: false,
    supportedType: false,
    underSizeLimit: false,
    usableDimensions: false,
    categorySelected: false,
  },
};

export const BLANK_ITEM: ConsignmentItem = {
  id: "",
  qrId: "",
  brand: "",
  name: "",
  category: "",
  labelSize: "",
  vtoReferenceImage: "",
  vtoProvider: "youcam-clothes-v3",
  vtoReadiness: "unchecked",
  sellingPrice: 0,
  currency: "CHF",
  status: "in-stock",
};

export type IntakeAction =
  | { type: "SET_PHOTO"; file: File; previewUrl: string }
  | { type: "REMOVE_PHOTO" }
  | { type: "SET_CATEGORY"; category: "upper_body" | "lower_body" | "full_body" }
  | { type: "PATCH_ITEM"; patch: Partial<ConsignmentItem> }
  | { type: "SET_READINESS"; readiness: LocalReadiness }
  | { type: "SET_ENHANCED_IMAGE"; url: string }
  | { type: "SET_REFERENCE_CHOICE"; choice: "original" | "enhanced" }
  | { type: "CLEAR_ENHANCED_IMAGE" }
  | { type: "NEXT_STEP" }
  | { type: "PREVIOUS_STEP" }
  | { type: "RESET_FROM_FIXTURE"; item: ConsignmentItem; fixtureId: string }
  | { type: "ITEM_ANALYSIS_STARTED" }
  | { type: "ITEM_ANALYSIS_SUCCEEDED"; analysis: ItemAnalysis }
  | { type: "ITEM_ANALYSIS_FAILED"; message: string }
  | { type: "ITEM_ANALYSIS_RETRY" };
