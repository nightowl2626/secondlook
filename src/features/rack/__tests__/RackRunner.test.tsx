import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { makeInitialRackState } from "../reducer";
import type { RackItemState } from "@/types/vto";

vi.mock("../useRack", () => ({ useRack: vi.fn() }));
vi.mock("@/features/shopper/useShopperSession", () => ({ useShopperSession: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/vto/browser-client", () => ({
  createClothesVto: vi.fn(),
  getVtoStatus: vi.fn(),
}));
vi.mock("@/lib/items/repository", () => ({
  getDemoItem: vi.fn((id: string) =>
    id === "item-a"
      ? { id: "item-a", brand: "B", name: "Item A", labelSize: "M", sellingPrice: 50, currency: "CHF", vtoReferenceImage: "/a.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body", vtoReadiness: "ready", qrId: "QR-A", category: "coat", status: "in-stock" }
      : null
  ),
}));

import { useRack } from "../useRack";
import { useShopperSession } from "@/features/shopper/useShopperSession";
import { RackRunner } from "../RackRunner";

const mockUseRack = vi.mocked(useRack);
const mockUseSession = vi.mocked(useShopperSession);

function makeRack(itemIds: string[], running = false, statuses: Record<string, RackItemState["status"]> = {}) {
  const byItemId: Record<string, RackItemState> = {};
  for (const id of itemIds) {
    byItemId[id] = { itemId: id, status: statuses[id] ?? "queued" };
  }
  return {
    state: { ...makeInitialRackState(), itemIds, byItemId, running },
    dispatch: vi.fn(),
    addItem: vi.fn(),
    removeItem: vi.fn(),
    setDecision: vi.fn(),
    retryItem: vi.fn(),
    clearRack: vi.fn(),
  };
}

describe("RackRunner", () => {
  it("shows empty rack when no items", () => {
    mockUseRack.mockReturnValue(makeRack([]));
    mockUseSession.mockReturnValue({ photo: null, setPhoto: vi.fn(), clearPhoto: vi.fn(), decisions: {}, setDecision: vi.fn() });
    render(<RackRunner />);
    expect(screen.getByText(/empty/i)).toBeTruthy();
  });

  it("shows upload-photo link when photo absent and items present", () => {
    mockUseRack.mockReturnValue(makeRack(["item-a"]));
    mockUseSession.mockReturnValue({ photo: null, setPhoto: vi.fn(), clearPhoto: vi.fn(), decisions: {}, setDecision: vi.fn() });
    render(<RackRunner />);
    expect(screen.getByRole("link", { name: /upload photo/i })).toBeTruthy();
  });

  it("run button is present with photo", () => {
    mockUseRack.mockReturnValue(makeRack(["item-a"]));
    mockUseSession.mockReturnValue({ photo: { file: new File(["x"], "me.jpg"), previewUrl: "blob:x" }, setPhoto: vi.fn(), clearPhoto: vi.fn(), decisions: {}, setDecision: vi.fn() });
    render(<RackRunner />);
    expect(screen.getByRole("button", { name: /try my rack/i })).toBeTruthy();
  });

  it("run button is disabled while running", () => {
    mockUseRack.mockReturnValue(makeRack(["item-a"], true));
    mockUseSession.mockReturnValue({ photo: { file: new File(["x"], "me.jpg"), previewUrl: "blob:x" }, setPhoto: vi.fn(), clearPhoto: vi.fn(), decisions: {}, setDecision: vi.fn() });
    render(<RackRunner />);
    expect(screen.getByRole("button", { name: /generating/i })).toBeDisabled();
  });

  it("clicking run dispatches START_RUN", async () => {
    const { createClothesVto } = await import("@/lib/vto/browser-client");
    const { getVtoStatus } = await import("@/lib/vto/browser-client");
    vi.mocked(createClothesVto).mockResolvedValue({ taskId: "t-1" });
    vi.mocked(getVtoStatus).mockResolvedValue({ status: "success", resultUrl: "https://cdn/result.jpg" });

    const rack = makeRack(["item-a"]);
    mockUseRack.mockReturnValue(rack);
    mockUseSession.mockReturnValue({ photo: { file: new File(["x"], "me.jpg"), previewUrl: "blob:x" }, setPhoto: vi.fn(), clearPhoto: vi.fn(), decisions: {}, setDecision: vi.fn() });
    render(<RackRunner />);
    fireEvent.click(screen.getByRole("button", { name: /try my rack/i }));
    expect(rack.dispatch).toHaveBeenCalledWith({ type: "START_RUN" });
  });
});
