import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import { FitEstimateCard } from "../FitEstimateCard";
import type { ConsignmentItem } from "@/types/inventory";

function makeItem(overrides: Partial<ConsignmentItem> = {}): ConsignmentItem {
  return {
    id: "test",
    qrId: "qr-test",
    brand: "Brand",
    name: "Garment",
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

describe("FitEstimateCard", () => {
  it("likely-good shows 'Your fit estimate' heading and comfortable copy", () => {
    // chest flat 46 → 92 circ; shopper 88; ease 4 → comfortable
    const item = makeItem({ measurements: { chest: "46 cm" } });
    render(<FitEstimateCard item={item} measurements={{ chestCm: 88 }} />);
    expect(screen.getByText(/your fit estimate/i)).toBeTruthy();
    expect(screen.getByText(/comfortable fit/i)).toBeTruthy();
  });

  it("close-fit uses 'likely'/'estimate' language and does not say 'perfect fit'", () => {
    // chest flat 44 → 88 circ; shopper 88; ease 0 → close
    const item = makeItem({ measurements: { chest: "44 cm" } });
    render(<FitEstimateCard item={item} measurements={{ chestCm: 88 }} />);
    expect(screen.queryByText(/perfect fit/i)).toBeNull();
    expect(screen.getByText(/measurements suggest a close fit/i)).toBeTruthy();
  });

  it("likely-tight identifies the cautionary dimension", () => {
    // waist flat 36 → 72 circ; shopper 76; ease -4 → likely-too-small
    const item = makeItem({ measurements: { waist: "36 cm" } });
    render(<FitEstimateCard item={item} measurements={{ waistCm: 76 }} />);
    expect(screen.getByText(/waist/i)).toBeTruthy();
    expect(screen.getByText(/may be snug/i)).toBeTruthy();
  });

  it("missing shopper measurements renders a non-blocking prompt", () => {
    const item = makeItem({ measurements: { chest: "44 cm" } });
    render(<FitEstimateCard item={item} measurements={undefined} />);
    expect(screen.getByText(/add measurements/i)).toBeTruthy();
  });

  it("missing garment measurements renders a helpful message", () => {
    const item = makeItem({ measurements: undefined });
    render(<FitEstimateCard item={item} measurements={{ chestCm: 88 }} />);
    expect(screen.getByText(/not enough garment measurements/i)).toBeTruthy();
  });

  it("shoes do not render body-fit claims", () => {
    const item = makeItem({ vtoProvider: "youcam-shoes" });
    const { container } = render(<FitEstimateCard item={item} measurements={{ chestCm: 88 }} />);
    expect(container.firstChild).toBeNull();
  });

  it("disclaimer is always present when an estimate is shown", () => {
    const item = makeItem({ measurements: { chest: "46 cm" } });
    render(<FitEstimateCard item={item} measurements={{ chestCm: 88 }} />);
    expect(screen.getByText(/physically try on to confirm/i)).toBeTruthy();
  });

  it("attribution credits both YouCam and SecondLook", () => {
    const item = makeItem({ measurements: { chest: "46 cm" } });
    render(<FitEstimateCard item={item} measurements={{ chestCm: 88 }} />);
    expect(screen.getByText(/visual try-on powered by YouCam/i)).toBeTruthy();
    expect(screen.getByText(/fit estimate by SecondLook/i)).toBeTruthy();
  });
});
