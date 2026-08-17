import { describe, it, expect } from "vitest";
import { intakeReducer, makeInitialDraft } from "../reducer";
import type { ConsignmentItem } from "@/types/inventory";
import type { IntakeDraft } from "../types";

const FIXTURE: ConsignmentItem = {
  id: "demo-wool-coat",
  qrId: "QR-001",
  brand: "Acne Studios",
  name: "Wool Coat",
  category: "coat",
  labelSize: "M",
  vtoReferenceImage: "/demo-items/wool-coat.jpg",
  vtoProvider: "youcam-clothes-v3",
  garmentCategory: "upper_body",
  vtoReadiness: "ready",
  sellingPrice: 180,
  currency: "CHF",
  status: "in-stock",
  consignorNumber: "C-001",
  consignorShare: 60,
  storeShare: 40,
};

function makeFile() {
  return new File(["x"], "coat.jpg", { type: "image/jpeg" });
}

describe("intakeReducer", () => {
  it("initial draft has no photo and step=photo", () => {
    const draft = makeInitialDraft();
    expect(draft.photo).toBeNull();
    expect(draft.step).toBe("photo");
  });

  it("cannot advance from photo step without a file", () => {
    const draft = makeInitialDraft();
    const next = intakeReducer(draft, { type: "NEXT_STEP" });
    expect(next.step).toBe("photo");
  });

  it("SET_PHOTO stores file and preview URL", () => {
    const file = makeFile();
    const next = intakeReducer(makeInitialDraft(), { type: "SET_PHOTO", file, previewUrl: "blob:x" });
    expect(next.photo).toBe(file);
    expect(next.photoPreviewUrl).toBe("blob:x");
  });

  it("replacing photo resets readiness to unchecked", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "SET_PHOTO", file: makeFile(), previewUrl: "blob:a" });
    draft = intakeReducer(draft, {
      type: "SET_READINESS",
      readiness: {
        status: "ready",
        checks: { imagePresent: true, supportedType: true, underSizeLimit: true, usableDimensions: true, categorySelected: true },
      },
    });
    expect(draft.readiness.status).toBe("ready");
    draft = intakeReducer(draft, { type: "SET_PHOTO", file: makeFile(), previewUrl: "blob:b" });
    expect(draft.readiness.status).toBe("unchecked");
  });

  it("SET_CATEGORY resets category-dependent readiness check", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, {
      type: "SET_READINESS",
      readiness: {
        status: "ready",
        checks: { imagePresent: true, supportedType: true, underSizeLimit: true, usableDimensions: true, categorySelected: true },
      },
    });
    draft = intakeReducer(draft, { type: "SET_CATEGORY", category: "lower_body" });
    expect(draft.readiness.checks.categorySelected).toBe(false);
    expect(draft.readiness.status).toBe("unchecked");
  });

  it("PATCH_ITEM merges fields without erasing unrelated fields", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "PATCH_ITEM", patch: { brand: "Prada", name: "Jacket" } });
    draft = intakeReducer(draft, { type: "PATCH_ITEM", patch: { labelSize: "S" } });
    expect(draft.item.brand).toBe("Prada");
    expect(draft.item.name).toBe("Jacket");
    expect(draft.item.labelSize).toBe("S");
  });

  it("can advance from photo to readiness when photo is set", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "SET_PHOTO", file: makeFile(), previewUrl: "blob:x" });
    draft = intakeReducer(draft, { type: "NEXT_STEP" });
    expect(draft.step).toBe("readiness");
  });

  it("cannot advance from readiness to details if not ready", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "SET_PHOTO", file: makeFile(), previewUrl: "blob:x" });
    draft = intakeReducer(draft, { type: "NEXT_STEP" });
    expect(draft.step).toBe("readiness");
    const next = intakeReducer(draft, { type: "NEXT_STEP" });
    expect(next.step).toBe("readiness");
  });

  it("can advance from readiness to details when ready", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "SET_PHOTO", file: makeFile(), previewUrl: "blob:x" });
    draft = intakeReducer(draft, { type: "NEXT_STEP" });
    draft = intakeReducer(draft, {
      type: "SET_READINESS",
      readiness: {
        status: "ready",
        checks: { imagePresent: true, supportedType: true, underSizeLimit: true, usableDimensions: true, categorySelected: true },
      },
    });
    draft = intakeReducer(draft, { type: "NEXT_STEP" });
    expect(draft.step).toBe("details");
  });

  it("cannot advance from details to tag without required fields", () => {
    const draft: IntakeDraft = {
      ...makeInitialDraft(),
      step: "details",
      photo: makeFile(),
      readiness: { status: "ready", checks: { imagePresent: true, supportedType: true, underSizeLimit: true, usableDimensions: true, categorySelected: true } },
    };
    const next = intakeReducer(draft, { type: "NEXT_STEP" });
    expect(next.step).toBe("details");
  });

  it("can advance from details to tag with required fields", () => {
    const draft: IntakeDraft = {
      ...makeInitialDraft(),
      step: "details",
      photo: makeFile(),
      readiness: { status: "ready", checks: { imagePresent: true, supportedType: true, underSizeLimit: true, usableDimensions: true, categorySelected: true } },
      item: {
        ...makeInitialDraft().item,
        id: "i1", name: "Coat", category: "outerwear", labelSize: "M",
        sellingPrice: 50, currency: "CHF", consignorNumber: "C-1",
      },
    };
    const next = intakeReducer(draft, { type: "NEXT_STEP" });
    expect(next.step).toBe("tag");
  });

  it("going backward preserves draft data", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "SET_PHOTO", file: makeFile(), previewUrl: "blob:x" });
    draft = intakeReducer(draft, { type: "NEXT_STEP" });
    draft = intakeReducer(draft, { type: "PREVIOUS_STEP" });
    expect(draft.step).toBe("photo");
    expect(draft.photo).not.toBeNull();
    expect(draft.photoPreviewUrl).toBe("blob:x");
  });

  it("RESET_FROM_FIXTURE restores fixture metadata and resets step", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "SET_PHOTO", file: makeFile(), previewUrl: "blob:x" });
    draft = intakeReducer(draft, { type: "RESET_FROM_FIXTURE", item: FIXTURE, fixtureId: FIXTURE.id });
    expect(draft.step).toBe("photo");
    expect(draft.item.brand).toBe("Acne Studios");
    expect(draft.demoFixtureId).toBe("demo-wool-coat");
    expect(draft.photo).toBeNull();
  });

  it("SET_PHOTO clears previous analysis and resets attempt to 0", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "ITEM_ANALYSIS_RETRY" });
    draft = intakeReducer(draft, { type: "ITEM_ANALYSIS_RETRY" });
    expect(draft.itemAnalysis.attempt).toBe(2);
    draft = intakeReducer(draft, { type: "SET_PHOTO", file: makeFile(), previewUrl: "blob:x" });
    expect(draft.itemAnalysis.status).toBe("idle");
    expect(draft.itemAnalysis.attempt).toBe(0);
    expect(draft.itemAnalysis.appliedFields).toHaveLength(0);
  });

  it("ITEM_ANALYSIS_SUCCEEDED fills blank fields", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, {
      type: "ITEM_ANALYSIS_SUCCEEDED",
      analysis: {
        name: { value: "Wool Coat", confidence: 0.92, source: "visual" },
        color: { value: "navy", confidence: 0.91, source: "visual" },
      },
    });
    expect(draft.item.name).toBe("Wool Coat");
    expect(draft.item.color).toBe("navy");
    expect(draft.itemAnalysis.status).toBe("success");
    expect(draft.itemAnalysis.appliedFields).toContain("name");
    expect(draft.itemAnalysis.appliedFields).toContain("color");
  });

  it("ITEM_ANALYSIS_SUCCEEDED does not overwrite merchant-entered fields", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "PATCH_ITEM", patch: { name: "My Coat" } });
    draft = intakeReducer(draft, {
      type: "ITEM_ANALYSIS_SUCCEEDED",
      analysis: {
        name: { value: "AI Coat", confidence: 0.99, source: "visual" },
      },
    });
    expect(draft.item.name).toBe("My Coat");
    expect(draft.itemAnalysis.appliedFields).not.toContain("name");
  });

  it("PATCH_ITEM removes the corresponding AI badge", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, {
      type: "ITEM_ANALYSIS_SUCCEEDED",
      analysis: {
        name: { value: "Wool Coat", confidence: 0.92, source: "visual" },
        color: { value: "navy", confidence: 0.91, source: "visual" },
      },
    });
    expect(draft.itemAnalysis.appliedFields).toContain("name");
    draft = intakeReducer(draft, { type: "PATCH_ITEM", patch: { name: "My Edit" } });
    expect(draft.itemAnalysis.appliedFields).not.toContain("name");
    expect(draft.itemAnalysis.appliedFields).toContain("color");
  });

  it("ITEM_ANALYSIS_FAILED leaves item data unchanged", () => {
    let draft = makeInitialDraft();
    draft = intakeReducer(draft, { type: "PATCH_ITEM", patch: { brand: "Prada" } });
    draft = intakeReducer(draft, {
      type: "ITEM_ANALYSIS_FAILED",
      message: "Could not detect item details from this photo.",
    });
    expect(draft.item.brand).toBe("Prada");
    expect(draft.itemAnalysis.status).toBe("error");
    expect(draft.itemAnalysis.error).toMatch(/could not detect/i);
  });

  it("ITEM_ANALYSIS_RETRY increments attempt exactly once", () => {
    let draft = makeInitialDraft();
    expect(draft.itemAnalysis.attempt).toBe(0);
    draft = intakeReducer(draft, { type: "ITEM_ANALYSIS_RETRY" });
    expect(draft.itemAnalysis.attempt).toBe(1);
    expect(draft.itemAnalysis.status).toBe("idle");
  });
});
