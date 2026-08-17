import { describe, it, expect } from "vitest";
import { buildAnalysisAutofillPatch } from "../item-analysis-policy";
import type { ConsignmentItem } from "@/types/inventory";

const blankItem: ConsignmentItem = {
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

describe("buildAnalysisAutofillPatch", () => {
  it("fills high-confidence obvious blank fields", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      name: { value: "Ribbed sweater", confidence: 0.91, source: "visual" },
      category: { value: "Knitwear", confidence: 0.96, source: "visual" },
      color: { value: "dark green", confidence: 0.92, source: "visual" },
    });
    expect(result.patch).toMatchObject({
      name: "Ribbed sweater",
      category: "knitwear",
      color: "dark green",
    });
    expect(result.appliedFields).toContain("name");
    expect(result.appliedFields).toContain("category");
    expect(result.appliedFields).toContain("color");
  });

  it("normalizes category to lowercase", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      category: { value: "COAT", confidence: 0.9, source: "visual" },
    });
    expect(result.patch.category).toBe("coat");
  });

  it("never overwrites merchant-entered values", () => {
    const item = { ...blankItem, color: "Forest green", name: "My Sweater" };
    const result = buildAnalysisAutofillPatch(item, {
      color: { value: "dark green", confidence: 0.99, source: "visual" },
      name: { value: "AI name", confidence: 0.99, source: "visual" },
    });
    expect(result.patch.color).toBeUndefined();
    expect(result.patch.name).toBeUndefined();
  });

  it("requires visible_text source and 0.90 for brand", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      brand: { value: "Prada", confidence: 0.99, source: "visual" },
    });
    expect(result.patch.brand).toBeUndefined();
  });

  it("fills brand when source is visible_text and confidence >= 0.90", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      brand: { value: "Prada", confidence: 0.92, source: "visible_text" },
    });
    expect(result.patch.brand).toBe("Prada");
  });

  it("requires visible_text and 0.90 for labelSize", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      labelSize: { value: "38", confidence: 0.89, source: "visible_text" },
    });
    expect(result.patch.labelSize).toBeUndefined();
  });

  it("fills labelSize when source is visible_text and confidence >= 0.90", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      labelSize: { value: "M", confidence: 0.95, source: "visible_text" },
    });
    expect(result.patch.labelSize).toBe("M");
  });

  it("requires 0.85 for material", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      material: { value: "wool blend", confidence: 0.84, source: "visual" },
    });
    expect(result.patch.material).toBeUndefined();
  });

  it("fills material when confidence >= 0.85", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      material: { value: "wool blend", confidence: 0.86, source: "visual" },
    });
    expect(result.patch.material).toBe("wool blend");
  });

  it("requires 0.80 for name, category, color", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {
      name: { value: "Coat", confidence: 0.79, source: "visual" },
      category: { value: "coat", confidence: 0.79, source: "visual" },
      color: { value: "red", confidence: 0.79, source: "visual" },
    });
    expect(result.patch.name).toBeUndefined();
    expect(result.patch.category).toBeUndefined();
    expect(result.patch.color).toBeUndefined();
  });

  it("returns empty patch and appliedFields for empty analysis", () => {
    const result = buildAnalysisAutofillPatch(blankItem, {});
    expect(result.patch).toEqual({});
    expect(result.appliedFields).toHaveLength(0);
  });

  it("does not mutate inputs", () => {
    const item = { ...blankItem };
    const analysis = {
      name: { value: "Coat", confidence: 0.9, source: "visual" as const },
    };
    buildAnalysisAutofillPatch(item, analysis);
    expect(item.name).toBe("");
  });
});
