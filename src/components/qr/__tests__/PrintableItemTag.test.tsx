import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";

vi.mock("qrcode.react", () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <svg data-testid="qr-code" data-value={value} aria-label="QR code" />
  ),
}));

import { PrintableItemTag } from "../PrintableItemTag";
import type { ConsignmentItem } from "@/types/inventory";

const ITEM: ConsignmentItem = {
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
};

const PUBLIC_URL = "https://example.com/items/demo-wool-coat";

describe("PrintableItemTag", () => {
  it("renders brand and item name", () => {
    render(<PrintableItemTag item={ITEM} publicUrl={PUBLIC_URL} />);
    expect(screen.getByText(/acne studios/i)).toBeTruthy();
    expect(screen.getByText(/wool coat/i)).toBeTruthy();
  });

  it("renders labelled size", () => {
    render(<PrintableItemTag item={ITEM} publicUrl={PUBLIC_URL} />);
    expect(screen.getByText(/size\s*M/i)).toBeTruthy();
  });

  it("renders formatted price", () => {
    render(<PrintableItemTag item={ITEM} publicUrl={PUBLIC_URL} />);
    expect(screen.getByText(/180/)).toBeTruthy();
  });

  it("renders 'See it on you' CTA", () => {
    render(<PrintableItemTag item={ITEM} publicUrl={PUBLIC_URL} />);
    expect(screen.getByText(/see it on you/i)).toBeTruthy();
  });

  it("QR receives the exact public URL", () => {
    render(<PrintableItemTag item={ITEM} publicUrl={PUBLIC_URL} />);
    const qr = screen.getByTestId("qr-code");
    expect(qr).toHaveAttribute("data-value", PUBLIC_URL);
  });

});
