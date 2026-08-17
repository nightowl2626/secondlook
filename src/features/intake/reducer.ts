import type { IntakeDraft, IntakeAction, IntakeStep, ItemAnalysisState } from "./types";
import { INITIAL_READINESS, BLANK_ITEM } from "./types";
import { buildAnalysisAutofillPatch } from "./item-analysis-policy";

const INITIAL_ANALYSIS: ItemAnalysisState = {
  status: "idle",
  appliedFields: [],
  attempt: 0,
};

const STEP_ORDER: IntakeStep[] = ["photo", "readiness", "details", "tag"];

function hasRequiredDetails(draft: IntakeDraft): boolean {
  const { item } = draft;
  return !!(
    item.id.trim() &&
    item.name.trim() &&
    item.category.trim() &&
    item.labelSize.trim() &&
    item.sellingPrice > 0 &&
    item.currency.trim() &&
    item.consignorNumber?.trim()
  );
}

function canAdvance(draft: IntakeDraft): boolean {
  switch (draft.step) {
    case "photo":
      return draft.photo !== null;
    case "readiness":
      return draft.readiness.status === "ready";
    case "details":
      return hasRequiredDetails(draft);
    default:
      return false;
  }
}

export function makeInitialDraft(): IntakeDraft {
  return {
    photo: null,
    step: "photo",
    readiness: { ...INITIAL_READINESS, checks: { ...INITIAL_READINESS.checks } },
    item: { ...BLANK_ITEM },
    referenceChoice: "original",
    enhancedImageUrl: undefined,
    itemAnalysis: { ...INITIAL_ANALYSIS, appliedFields: [] },
  };
}

export function intakeReducer(draft: IntakeDraft, action: IntakeAction): IntakeDraft {
  switch (action.type) {
    case "SET_PHOTO":
      return {
        ...draft,
        photo: action.file,
        photoPreviewUrl: action.previewUrl,
        readiness: { ...INITIAL_READINESS, checks: { ...INITIAL_READINESS.checks } },
        referenceChoice: "original",
        enhancedImageUrl: undefined,
        itemAnalysis: { ...INITIAL_ANALYSIS, appliedFields: [] },
      };

    case "REMOVE_PHOTO":
      return {
        ...draft,
        photo: null,
        photoPreviewUrl: undefined,
        readiness: { ...INITIAL_READINESS, checks: { ...INITIAL_READINESS.checks } },
        referenceChoice: "original",
        enhancedImageUrl: undefined,
        itemAnalysis: { ...INITIAL_ANALYSIS, appliedFields: [] },
      };

    case "SET_ENHANCED_IMAGE":
      return { ...draft, enhancedImageUrl: action.url };

    case "SET_REFERENCE_CHOICE":
      return { ...draft, referenceChoice: action.choice };

    case "CLEAR_ENHANCED_IMAGE":
      return { ...draft, enhancedImageUrl: undefined, referenceChoice: "original" };

    case "SET_CATEGORY":
      return {
        ...draft,
        item: { ...draft.item, garmentCategory: action.category },
        readiness: {
          ...draft.readiness,
          status: "unchecked",
          checks: { ...draft.readiness.checks, categorySelected: false },
        },
      };

    case "PATCH_ITEM": {
      const editedKeys = Object.keys(action.patch);
      const remainingApplied = draft.itemAnalysis.appliedFields.filter(
        (f) => !editedKeys.includes(f)
      );
      return {
        ...draft,
        item: { ...draft.item, ...action.patch },
        itemAnalysis: { ...draft.itemAnalysis, appliedFields: remainingApplied },
      };
    }

    case "SET_READINESS":
      return { ...draft, readiness: action.readiness };

    case "NEXT_STEP": {
      if (!canAdvance(draft)) return draft;
      const idx = STEP_ORDER.indexOf(draft.step);
      const next = STEP_ORDER[idx + 1];
      return next ? { ...draft, step: next } : draft;
    }

    case "PREVIOUS_STEP": {
      const idx = STEP_ORDER.indexOf(draft.step);
      const prev = STEP_ORDER[idx - 1];
      return prev ? { ...draft, step: prev } : draft;
    }

    case "RESET_FROM_FIXTURE":
      return {
        ...makeInitialDraft(),
        demoFixtureId: action.fixtureId,
        item: { ...action.item },
      };

    case "ITEM_ANALYSIS_STARTED":
      return {
        ...draft,
        itemAnalysis: {
          status: "analyzing",
          appliedFields: [],
          attempt: draft.itemAnalysis.attempt,
        },
      };

    case "ITEM_ANALYSIS_SUCCEEDED": {
      const { patch, appliedFields } = buildAnalysisAutofillPatch(draft.item, action.analysis);
      return {
        ...draft,
        item: { ...draft.item, ...patch },
        itemAnalysis: {
          status: "success",
          result: action.analysis,
          appliedFields,
          attempt: draft.itemAnalysis.attempt,
        },
      };
    }

    case "ITEM_ANALYSIS_FAILED":
      return {
        ...draft,
        itemAnalysis: {
          status: "error",
          appliedFields: [],
          error: action.message,
          attempt: draft.itemAnalysis.attempt,
        },
      };

    case "ITEM_ANALYSIS_RETRY":
      return {
        ...draft,
        itemAnalysis: {
          status: "idle",
          appliedFields: [],
          attempt: draft.itemAnalysis.attempt + 1,
        },
      };

    default:
      return draft;
  }
}
