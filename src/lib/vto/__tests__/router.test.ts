import { describe, it, expect } from "vitest";
import { getVtoProvider, getVtoRoute } from "../router";
import type { ConsignmentItem } from "@/types/inventory";

function makeItem(overrides: Partial<ConsignmentItem>): ConsignmentItem {
  return {
    id: "test",
    qrId: "qr-test",
    brand: "Brand",
    name: "Item",
    category: "coat",
    labelSize: "M",
    vtoReferenceImage: "/ref.jpg",
    vtoProvider: "youcam-clothes-v3",
    garmentCategory: "upper_body",
    vtoReadiness: "unchecked",
    sellingPrice: 0,
    currency: "CHF",
    status: "in-stock",
    ...overrides,
  };
}

describe("getVtoProvider", () => {
  it("coat → youcam-clothes-v3", () => {
    expect(getVtoProvider(makeItem({ category: "coat", vtoProvider: "youcam-clothes-v3" }))).toBe("youcam-clothes-v3");
  });

  it("dress → youcam-clothes-v3", () => {
    expect(getVtoProvider(makeItem({ category: "dress", vtoProvider: "youcam-clothes-v3" }))).toBe("youcam-clothes-v3");
  });

  it("shoe → youcam-shoes", () => {
    expect(
      getVtoProvider(
        makeItem({
          category: "shoes",
          vtoProvider: "youcam-shoes",
          garmentCategory: undefined,
          shoesConfig: { gender: "female", style: "random" },
        })
      )
    ).toBe("youcam-shoes");
  });

  it("throws on unsupported provider value", () => {
    expect(() =>
      getVtoProvider(makeItem({ vtoProvider: "unknown-provider" as never }))
    ).toThrow(/provider/i);
  });

  it("throws when youcam-shoes item is missing shoesConfig", () => {
    expect(() =>
      getVtoProvider(
        makeItem({ category: "shoes", vtoProvider: "youcam-shoes", garmentCategory: undefined, shoesConfig: undefined })
      )
    ).toThrow(/shoesConfig/i);
  });

  it("throws when youcam-clothes-v3 item is missing garmentCategory", () => {
    expect(() =>
      getVtoProvider(makeItem({ vtoProvider: "youcam-clothes-v3", garmentCategory: undefined }))
    ).toThrow(/garmentCategory/i);
  });
});

describe("getVtoRoute", () => {
  it("clothes item returns provider + garmentCategory", () => {
    const route = getVtoRoute(makeItem({ vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body" }));
    expect(route.provider).toBe("youcam-clothes-v3");
    if (route.provider === "youcam-clothes-v3") {
      expect(route.garmentCategory).toBe("upper_body");
    }
  });

  it("shoes item returns provider + gender + style", () => {
    const route = getVtoRoute(
      makeItem({
        category: "shoes",
        vtoProvider: "youcam-shoes",
        garmentCategory: undefined,
        shoesConfig: { gender: "male", style: "random" },
      })
    );
    expect(route.provider).toBe("youcam-shoes");
    if (route.provider === "youcam-shoes") {
      expect(route.gender).toBe("male");
      expect(route.style).toBe("random");
    }
  });
});
