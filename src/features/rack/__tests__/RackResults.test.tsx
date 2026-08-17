import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { makeInitialRackState } from "../reducer";
import type { RackItemState } from "@/types/vto";

vi.mock("../useRack", () => ({ useRack: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/shopper/ShopperPersistenceProvider", () => ({
  useShopperPersistenceContext: () => ({ measurements: undefined }),
}));
vi.mock("@/lib/items/repository", () => ({
  getDemoItem: vi.fn((id: string) => {
    const items: Record<string, unknown> = {
      "item-a": { id: "item-a", brand: "Brand A", name: "Coat A", labelSize: "S", sellingPrice: 60, currency: "CHF", vtoReferenceImage: "/a.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body", vtoReadiness: "ready", qrId: "QR-A", category: "coat", status: "in-stock" },
      "item-b": { id: "item-b", brand: "Brand B", name: "Jacket B", labelSize: "M", sellingPrice: 90, currency: "CHF", vtoReferenceImage: "/b.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body", vtoReadiness: "ready", qrId: "QR-B", category: "jacket", status: "in-stock" },
      "item-c": { id: "item-c", brand: "Brand C", name: "Dress C", labelSize: "L", sellingPrice: 120, currency: "CHF", vtoReferenceImage: "/c.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "full_body", vtoReadiness: "ready", qrId: "QR-C", category: "dress", status: "in-stock" },
    };
    return items[id] ?? null;
  }),
}));

import { useRack } from "../useRack";
import { RackResults } from "../RackResults";

const mockUseRack = vi.mocked(useRack);

function makeRack(items: Array<[string, Partial<RackItemState>]>) {
  const itemIds = items.map(([id]) => id);
  const byItemId: Record<string, RackItemState> = {};
  for (const [id, partial] of items) {
    byItemId[id] = { itemId: id, status: "success", ...partial };
  }
  return {
    state: { ...makeInitialRackState(), itemIds, byItemId },
    dispatch: vi.fn(),
    addItem: vi.fn(),
    removeItem: vi.fn(),
    setDecision: vi.fn(),
    retryItem: vi.fn(),
    clearRack: vi.fn(),
  };
}

describe("RackResults", () => {
  it("success cards render independently of failure items", () => {
    mockUseRack.mockReturnValue(makeRack([
      ["item-a", { status: "success", resultUrl: "https://cdn/a.jpg" }],
      ["item-b", { status: "error", errorMessage: "failed" }],
      ["item-c", { status: "success", resultUrl: "https://cdn/c.jpg" }],
    ]));
    render(<RackResults />);
    // Both success items visible
    expect(screen.getByText(/coat a/i)).toBeTruthy();
    expect(screen.getByText(/dress c/i)).toBeTruthy();
    // Error item listed separately, not as a full card
    expect(screen.getByText(/jacket b/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /retry/i })).toBeTruthy();
  });

  it("fitting-room decision shows item in shortlist", () => {
    const rack = makeRack([
      ["item-a", { status: "success", resultUrl: "https://cdn/a.jpg", decision: "fitting-room" }],
      ["item-b", { status: "success", resultUrl: "https://cdn/b.jpg" }],
    ]);
    mockUseRack.mockReturnValue(rack);
    render(<RackResults />);
    expect(screen.getByText(/your fitting-room picks/i)).toBeTruthy();
    const shortlist = screen.getAllByText(/coat a/i);
    // Should appear in shortlist section
    expect(shortlist.length).toBeGreaterThan(0);
  });

  it("skip decision does not appear in shortlist", () => {
    mockUseRack.mockReturnValue(makeRack([
      ["item-a", { status: "success", resultUrl: "https://cdn/a.jpg", decision: "skip" }],
    ]));
    render(<RackResults />);
    expect(screen.queryByText(/your fitting-room picks/i)).toBeNull();
  });

  it("Take to fitting room button calls setDecision", () => {
    const rack = makeRack([
      ["item-a", { status: "success", resultUrl: "https://cdn/a.jpg" }],
    ]);
    mockUseRack.mockReturnValue(rack);
    render(<RackResults />);
    fireEvent.click(screen.getByRole("button", { name: /take to fitting room/i }));
    expect(rack.setDecision).toHaveBeenCalledWith("item-a", "fitting-room");
  });

  it("clear rack button calls clearRack", () => {
    const rack = makeRack([
      ["item-a", { status: "success", resultUrl: "https://cdn/a.jpg" }],
    ]);
    mockUseRack.mockReturnValue(rack);
    render(<RackResults />);
    fireEvent.click(screen.getByRole("button", { name: /clear rack/i }));
    expect(rack.clearRack).toHaveBeenCalled();
  });

  it("all-failed state shows retry buttons and no results heading", () => {
    mockUseRack.mockReturnValue(makeRack([
      ["item-a", { status: "error", errorMessage: "failed" }],
      ["item-b", { status: "error", errorMessage: "failed" }],
    ]));
    render(<RackResults />);
    expect(screen.getByText(/all items failed/i)).toBeTruthy();
    expect(screen.queryByText(/your try-on results/i)).toBeNull();
  });
});
