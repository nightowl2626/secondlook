import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { makeInitialRackState } from "../reducer";
import type { RackItemState } from "@/types/vto";

vi.mock("../useRack", () => ({ useRack: vi.fn() }));
vi.mock("@/features/shopper/useShopperSession", () => ({ useShopperSession: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/items/repository", () => ({
  getDemoItem: vi.fn((id: string) =>
    id === "item-a"
      ? { id: "item-a", brand: "Brand A", name: "Coat A", labelSize: "S", sellingPrice: 60, currency: "CHF", vtoReferenceImage: "/a.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body", vtoReadiness: "ready", qrId: "QR-A", category: "coat", status: "in-stock" }
      : id === "item-b"
      ? { id: "item-b", brand: "Brand B", name: "Jacket B", labelSize: "M", sellingPrice: 90, currency: "CHF", vtoReferenceImage: "/b.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body", vtoReadiness: "ready", qrId: "QR-B", category: "jacket", status: "in-stock" }
      : null
  ),
}));

import { useRack } from "../useRack";
import { useShopperSession } from "@/features/shopper/useShopperSession";
import { RackSelection } from "../RackSelection";

const mockUseRack = vi.mocked(useRack);
const mockUseSession = vi.mocked(useShopperSession);

function makeRack(itemIds: string[], statuses: Record<string, RackItemState["status"]> = {}) {
  const byItemId: Record<string, RackItemState> = {};
  for (const id of itemIds) {
    byItemId[id] = { itemId: id, status: statuses[id] ?? "queued" };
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

function makeSession(hasPhoto = false) {
  return {
    photo: hasPhoto ? { file: new File(["x"], "me.jpg"), previewUrl: "blob:x" } : null,
    setPhoto: vi.fn(), clearPhoto: vi.fn(), decisions: {}, setDecision: vi.fn(),
  };
}

describe("RackSelection", () => {
  it("shows empty state when rack is empty", () => {
    mockUseRack.mockReturnValue(makeRack([]));
    mockUseSession.mockReturnValue(makeSession());
    render(<RackSelection onRun={vi.fn()} />);
    expect(screen.getByText(/empty/i)).toBeTruthy();
  });

  it("shows both items in 2-item rack", () => {
    mockUseRack.mockReturnValue(makeRack(["item-a", "item-b"]));
    mockUseSession.mockReturnValue(makeSession(true));
    render(<RackSelection onRun={vi.fn()} />);
    expect(screen.getByText(/coat a/i)).toBeTruthy();
    expect(screen.getByText(/jacket b/i)).toBeTruthy();
  });

  it("remove action calls removeItem", () => {
    const rack = makeRack(["item-a"]);
    mockUseRack.mockReturnValue(rack);
    mockUseSession.mockReturnValue(makeSession(true));
    render(<RackSelection onRun={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /remove coat a/i }));
    expect(rack.removeItem).toHaveBeenCalledWith("item-a");
  });

  it("missing shopper photo shows upload-first link instead of run button", () => {
    mockUseRack.mockReturnValue(makeRack(["item-a"]));
    mockUseSession.mockReturnValue(makeSession(false));
    render(<RackSelection onRun={vi.fn()} />);
    const link = screen.getByRole("link", { name: /upload photo first/i });
    expect(link).toHaveAttribute("href", "/shopper/photo?returnTo=/shopper/rack");
  });

  it("with photo, CTA shows item count", () => {
    mockUseRack.mockReturnValue(makeRack(["item-a", "item-b"]));
    mockUseSession.mockReturnValue(makeSession(true));
    render(<RackSelection onRun={vi.fn()} />);
    expect(screen.getByRole("button", { name: /try my rack · 2 items/i })).toBeTruthy();
  });

  it("run button is disabled while running", () => {
    mockUseRack.mockReturnValue(makeRack(["item-a"]));
    mockUseSession.mockReturnValue(makeSession(true));
    render(<RackSelection onRun={vi.fn()} running />);
    expect(screen.getByRole("button", { name: /generating/i })).toBeDisabled();
  });

  it("retry button appears on error item", () => {
    const rack = makeRack(["item-a"], { "item-a": "error" });
    mockUseRack.mockReturnValue(rack);
    mockUseSession.mockReturnValue(makeSession(true));
    render(<RackSelection onRun={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(rack.retryItem).toHaveBeenCalledWith("item-a");
  });
});
