import { describe, it, expect } from "vitest";
import { validateDetails } from "../details-validation";
import { BLANK_ITEM } from "../types";

const VALID = {
  ...BLANK_ITEM,
  id: "i1", name: "Coat", category: "outerwear", labelSize: "M",
  sellingPrice: 80, currency: "CHF", consignorNumber: "C-1",
};

describe("validateDetails", () => {
  it("valid item returns no errors", () => {
    expect(validateDetails(VALID)).toHaveLength(0);
  });

  it("missing ID is an error", () => {
    expect(validateDetails({ ...VALID, id: "" })).toContain("Inventory ID is required.");
  });

  it("missing name is an error", () => {
    expect(validateDetails({ ...VALID, name: "" })).toContain("Item name is required.");
  });

  it("missing category is an error", () => {
    expect(validateDetails({ ...VALID, category: "" })).toContain("Category is required.");
  });

  it("missing label size is an error", () => {
    expect(validateDetails({ ...VALID, labelSize: "" })).toContain("Label size is required.");
  });

  it("price 0 is an error", () => {
    expect(validateDetails({ ...VALID, sellingPrice: 0 })).toContain("Selling price must be greater than 0.");
  });

  it("negative price is an error", () => {
    expect(validateDetails({ ...VALID, sellingPrice: -5 })).toContain("Selling price must be greater than 0.");
  });

  it("missing currency is an error", () => {
    expect(validateDetails({ ...VALID, currency: "" })).toContain("Currency is required.");
  });

  it("missing consignor number is an error", () => {
    expect(validateDetails({ ...VALID, consignorNumber: "" })).toContain("Consignor number is required.");
  });

  it("consignor share 60 + store share 40 = 100 is valid", () => {
    expect(validateDetails({ ...VALID, consignorShare: 60, storeShare: 40 })).toHaveLength(0);
  });
});
