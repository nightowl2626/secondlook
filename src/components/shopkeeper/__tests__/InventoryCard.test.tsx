import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { InventoryCard } from "../InventoryCard";
import type { ConsignmentItem } from "@/types/inventory";

const DEMO_ITEM: ConsignmentItem = {
  id: "test-coat",
  qrId: "qr-test-coat",
  brand: "Test Brand",
  name: "Test Coat",
  category: "coat",
  labelSize: "M",
  vtoReferenceImage: "/demo-items/wool-coat.jpg",
  vtoProvider: "youcam-clothes-v3",
  garmentCategory: "upper_body",
  vtoReadiness: "ready",
  consignorNumber: "C-9999",
  sellingPrice: 200,
  currency: "CHF",
  consignorShare: 60,
  storeShare: 40,
  status: "in-stock",
};

describe("InventoryCard", () => {
  it("renders brand and item name", () => {
    render(<InventoryCard item={DEMO_ITEM} />);
    expect(screen.getByText("Test Brand")).toBeInTheDocument();
    expect(screen.getByText(/Test Coat/i)).toBeInTheDocument();
  });

  it("renders consignor number (merchant field)", () => {
    render(<InventoryCard item={DEMO_ITEM} />);
    expect(screen.getByText(/C-9999/)).toBeInTheDocument();
  });

  it("renders size", () => {
    render(<InventoryCard item={DEMO_ITEM} />);
    expect(screen.getByText(/M/)).toBeInTheDocument();
  });

  it("renders price", () => {
    render(<InventoryCard item={DEMO_ITEM} />);
    expect(screen.getByText(/200/)).toBeInTheDocument();
  });

  it("renders inventory status", () => {
    render(<InventoryCard item={DEMO_ITEM} />);
    expect(screen.getByText("In stock")).toBeInTheDocument();
  });
});
