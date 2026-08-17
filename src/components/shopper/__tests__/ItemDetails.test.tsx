import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ItemDetails } from "../ItemDetails";
import type { ConsignmentItem } from "@/types/inventory";

const FULL_ITEM: ConsignmentItem = {
  id: "test-item",
  qrId: "qr-test-item",
  brand: "Test Brand",
  name: "Test Coat",
  category: "coat",
  labelSize: "IT 42",
  color: "Camel",
  material: "Wool",
  condition: "Excellent",
  fitNotes: "Relaxed fit",
  measurements: { chest: "52 cm", length: "108 cm" },
  vtoReferenceImage: "/demo-items/wool-coat.jpg",
  vtoProvider: "youcam-clothes-v3",
  garmentCategory: "upper_body",
  vtoReadiness: "ready",
  consignorNumber: "C-9999",
  sellingPrice: 180,
  currency: "CHF",
  consignorShare: 60,
  storeShare: 40,
  intakeDate: "2026-08-15",
  status: "in-stock",
};

describe("ItemDetails — shopper privacy", () => {
  it("renders brand name", () => {
    render(<ItemDetails item={FULL_ITEM} />);
    expect(screen.getByText("Test Brand")).toBeInTheDocument();
  });

  it("renders item name", () => {
    render(<ItemDetails item={FULL_ITEM} />);
    expect(screen.getByText(/Test Coat/i)).toBeInTheDocument();
  });

  it("renders selling price", () => {
    render(<ItemDetails item={FULL_ITEM} />);
    expect(screen.getByText(/180/)).toBeInTheDocument();
  });

  it("renders labelled size", () => {
    render(<ItemDetails item={FULL_ITEM} />);
    expect(screen.getByText(/IT 42/)).toBeInTheDocument();
  });

  it("does NOT render consignor number", () => {
    render(<ItemDetails item={FULL_ITEM} />);
    expect(screen.queryByText(/C-9999/)).toBeNull();
  });

  it("does NOT render consignor share percentage", () => {
    render(<ItemDetails item={FULL_ITEM} />);
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/\b60\s*%/);
    expect(text).not.toMatch(/\b40\s*%/);
  });

  it("does NOT contain the word Consignor", () => {
    render(<ItemDetails item={FULL_ITEM} />);
    expect(screen.queryByText(/consignor/i)).toBeNull();
  });

  it("does NOT contain store share label", () => {
    render(<ItemDetails item={FULL_ITEM} />);
    expect(screen.queryByText(/store share/i)).toBeNull();
  });
});
