import { describe, it, expect } from "vitest";
import { parseCm, estimateFit } from "../estimate-fit";
import type { ConsignmentItem } from "@/types/inventory";

// ── parseCm ───────────────────────────────────────────────────────────────────

describe("parseCm", () => {
  it("parses value with ' cm' suffix", () => {
    expect(parseCm("52 cm")).toBe(52);
  });

  it("parses bare number string", () => {
    expect(parseCm("52")).toBe(52);
  });

  it("parses decimal with comma separator", () => {
    expect(parseCm("36,5 cm")).toBe(36.5);
  });

  it("returns undefined for empty string", () => {
    expect(parseCm("")).toBeUndefined();
  });

  it("returns undefined for non-numeric string", () => {
    expect(parseCm("unknown")).toBeUndefined();
  });

  it("returns undefined for undefined input", () => {
    expect(parseCm(undefined)).toBeUndefined();
  });
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeItem(overrides: Partial<ConsignmentItem> = {}): ConsignmentItem {
  return {
    id: "test-item",
    qrId: "qr-test",
    brand: "Brand",
    name: "Item",
    category: "dress",
    labelSize: "M",
    vtoReferenceImage: "",
    vtoProvider: "youcam-clothes-v3",
    vtoReadiness: "ready",
    sellingPrice: 100,
    currency: "CHF",
    status: "in-stock",
    ...overrides,
  };
}

// ── Flat width doubling ───────────────────────────────────────────────────────

describe("estimateFit — flat width doubling", () => {
  it("doubles the stored flat chest width to get circumference", () => {
    const item = makeItem({ measurements: { chest: "52 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].garmentCircumferenceCm).toBe(104);
  });
});

// ── Normal garment thresholds ─────────────────────────────────────────────────

describe("estimateFit — normal garment thresholds", () => {
  it("ease < 0 => likely-too-small (dress chest flat 44, shopper 90)", () => {
    const item = makeItem({ category: "dress", measurements: { chest: "44 cm" } });
    const result = estimateFit(item, { chestCm: 90 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("likely-too-small");
  });

  it("ease 0 => close (dress chest flat 44, shopper chest 88)", () => {
    const item = makeItem({ category: "dress", measurements: { chest: "44 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("close");
  });

  it("ease 3 => close (dress chest flat 44, shopper chest 85)", () => {
    const item = makeItem({ category: "dress", measurements: { chest: "44 cm" } });
    const result = estimateFit(item, { chestCm: 85 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("close");
  });

  it("ease 4 => comfortable (dress chest flat 46, shopper chest 88)", () => {
    const item = makeItem({ category: "dress", measurements: { chest: "46 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("comfortable");
  });

  it("ease 12 => comfortable (dress chest flat 50, shopper chest 88)", () => {
    const item = makeItem({ category: "dress", measurements: { chest: "50 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("comfortable");
  });

  it("ease > 12 => relaxed (dress chest flat 52, shopper chest 88)", () => {
    const item = makeItem({ category: "dress", measurements: { chest: "52 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("relaxed");
  });

  it("dress waist flat 36, shopper 76 → ease -4 → likely-too-small", () => {
    const item = makeItem({ category: "dress", measurements: { waist: "36 cm" } });
    const result = estimateFit(item, { waistCm: 76 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("likely-too-small");
  });
});

// ── Outerwear thresholds ──────────────────────────────────────────────────────

describe("estimateFit — outerwear thresholds", () => {
  it("coat chest flat 52, shopper 88 → ease 16 → comfortable (outerwear)", () => {
    const item = makeItem({ category: "coat", measurements: { chest: "52 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("comfortable");
  });

  it("jacket ease 7 → close (outerwear: 0-8 is close)", () => {
    // chest 47.5 flat → 95 circ; shopper 88; ease 7
    const item = makeItem({ category: "jacket", measurements: { chest: "47.5 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("close");
  });

  it("outerwear ease > 20 → relaxed", () => {
    // chest 60 flat → 120 circ; shopper 88; ease 32
    const item = makeItem({ category: "coat", measurements: { chest: "60 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.dimensions[0].rating).toBe("relaxed");
  });
});

// ── Overall rating ────────────────────────────────────────────────────────────

describe("estimateFit — overall rating", () => {
  it("any likely-too-small dimension → overall likely-tight", () => {
    // silk dress: chest 44 flat → 88 circ; ease 0 → close
    //             waist 36 flat → 72 circ; shopper 76; ease -4 → likely-too-small
    //             hips  50 flat → 100 circ; shopper 96; ease 4 → comfortable
    const item = makeItem({
      category: "dress",
      measurements: { chest: "44 cm", waist: "36 cm", hips: "50 cm" },
    });
    const result = estimateFit(item, { chestCm: 88, waistCm: 76, hipsCm: 96 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.overall).toBe("likely-tight");
  });

  it("no tight but some close → overall close-fit", () => {
    const item = makeItem({ measurements: { chest: "44 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.overall).toBe("close-fit");
  });

  it("all comfortable → likely-good", () => {
    const item = makeItem({ measurements: { chest: "46 cm", waist: "41 cm" } });
    const result = estimateFit(item, { chestCm: 88, waistCm: 78 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.overall).toBe("likely-good");
  });

  it("all relaxed → relaxed", () => {
    const item = makeItem({ measurements: { chest: "60 cm" } });
    const result = estimateFit(item, { chestCm: 88 });
    if (result.kind !== "available") throw new Error("expected available");
    expect(result.overall).toBe("relaxed");
  });
});

// ── Insufficient data ─────────────────────────────────────────────────────────

describe("estimateFit — insufficient data", () => {
  it("returns insufficient-data when shopper has no measurements", () => {
    const item = makeItem({ measurements: { chest: "52 cm" } });
    expect(estimateFit(item, undefined)).toEqual({ kind: "insufficient-data" });
  });

  it("returns insufficient-data when shopper measurements are all undefined", () => {
    const item = makeItem({ measurements: { chest: "52 cm" } });
    expect(estimateFit(item, {})).toEqual({ kind: "insufficient-data" });
  });

  it("returns insufficient-data when garment has no matching measurements", () => {
    const item = makeItem({ measurements: { length: "100 cm" } });
    expect(estimateFit(item, { chestCm: 88 })).toEqual({ kind: "insufficient-data" });
  });

  it("returns insufficient-data when garment has no measurements at all", () => {
    const item = makeItem({ measurements: undefined });
    expect(estimateFit(item, { chestCm: 88 })).toEqual({ kind: "insufficient-data" });
  });
});

// ── Shoes ─────────────────────────────────────────────────────────────────────

describe("estimateFit — shoes", () => {
  it("returns unsupported for youcam-shoes items", () => {
    const item = makeItem({ vtoProvider: "youcam-shoes" });
    const result = estimateFit(item, { chestCm: 88 });
    expect(result).toEqual({ kind: "unsupported", reason: "shoes" });
  });
});
