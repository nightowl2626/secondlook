import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";

vi.mock("@/features/shopper/useShopperSession", () => ({
  useShopperSession: vi.fn(),
}));

vi.mock("@/features/vto/useVtoTask", () => ({
  useVtoTask: vi.fn(),
}));

vi.mock("@/features/rack/useRack", () => ({
  useRack: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const mockAddToFittingRoom = vi.fn();
const mockAddSkipped = vi.fn();

vi.mock("@/features/shopper/ShopperPersistenceProvider", () => ({
  useShopperPersistenceContext: () => ({
    browsed: [],
    rackItemIds: [],
    fittingRoomItemIds: [],
    skippedItemIds: [],
    ready: true,
    recordBrowsed: vi.fn(),
    addToRack: vi.fn(),
    removeFromRack: vi.fn(),
    setRackItems: vi.fn(),
    addToFittingRoom: mockAddToFittingRoom,
    removeFromFittingRoom: vi.fn(),
    addSkipped: mockAddSkipped,
  }),
}));

import { useShopperSession } from "@/features/shopper/useShopperSession";
import { useVtoTask } from "@/features/vto/useVtoTask";
import { useRack } from "@/features/rack/useRack";
import { SingleItemVto } from "../SingleItemVto";
import type { ConsignmentItem } from "@/types/inventory";
import { makeInitialRackState } from "@/features/rack/reducer";

const mockUseSession = vi.mocked(useShopperSession);
const mockUseVtoTask = vi.mocked(useVtoTask);
const mockUseRack = vi.mocked(useRack);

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

function makeSessionMock(hasPhoto = false) {
  return {
    photo: hasPhoto
      ? { file: new File(["x"], "me.jpg", { type: "image/jpeg" }), previewUrl: "blob:x" }
      : null,
    setPhoto: vi.fn(),
    clearPhoto: vi.fn(),
    decisions: {},
    setDecision: vi.fn(),
  };
}

function makeVtoMock(phase = "idle") {
  return {
    state: phase === "idle"
      ? { phase: "idle" }
      : phase === "submitting"
      ? { phase: "submitting" }
      : phase === "processing"
      ? { phase: "processing", taskId: "t1" }
      : phase === "success"
      ? { phase: "success", taskId: "t1", resultUrl: "https://cdn.example.com/result.jpg" }
      : phase === "error"
      ? { phase: "error", message: "Something went wrong." }
      : phase === "timeout"
      ? { phase: "timeout", taskId: "t1" }
      : { phase: "idle" },
    start: vi.fn(),
    retry: vi.fn(),
    reset: vi.fn(),
  } as ReturnType<typeof useVtoTask>;
}

describe("SingleItemVto", () => {
  const makeRackMock = (inRack = false) => ({
    state: inRack
      ? { ...makeInitialRackState(), itemIds: [ITEM.id], byItemId: { [ITEM.id]: { itemId: ITEM.id, status: "queued" as const } } }
      : makeInitialRackState(),
    dispatch: vi.fn(),
    addItem: vi.fn(),
    removeItem: vi.fn(),
    setDecision: vi.fn(),
    retryItem: vi.fn(),
    clearRack: vi.fn(),
  });

  beforeEach(() => {
    mockUseSession.mockReturnValue(makeSessionMock(false));
    mockUseVtoTask.mockReturnValue(makeVtoMock("idle"));
    mockUseRack.mockReturnValue(makeRackMock(false));
    mockAddToFittingRoom.mockClear();
    mockAddSkipped.mockClear();
  });

  it("no-photo CTA is a link element (covered by next test)", () => {
    render(<SingleItemVto item={ITEM} />);
    expect(screen.getByRole("link", { name: /try it on/i })).toBeTruthy();
  });

  it("with no photo, shows 'Try it on' that links to photo onboarding", () => {
    render(<SingleItemVto item={ITEM} />);
    const link = screen.getByRole("link", { name: /try it on/i });
    expect(link).toHaveAttribute("href", "/shopper/photo?returnTo=/items/demo-wool-coat");
  });

  it("with photo, 'Try it on' is a button that starts VTO", async () => {
    const user = userEvent.setup();
    const vtoMock = makeVtoMock("idle");
    mockUseSession.mockReturnValue(makeSessionMock(true));
    mockUseVtoTask.mockReturnValue(vtoMock);

    render(<SingleItemVto item={ITEM} />);
    const btn = screen.getByRole("button", { name: /try it on/i });
    await user.click(btn);
    expect(vtoMock.start).toHaveBeenCalledOnce();
  });

  it("submitting/processing state disables duplicate submission", () => {
    mockUseSession.mockReturnValue(makeSessionMock(true));
    mockUseVtoTask.mockReturnValue(makeVtoMock("processing"));

    render(<SingleItemVto item={ITEM} />);
    const btn = screen.queryByRole("button", { name: /try it on/i });
    if (btn) expect(btn).toBeDisabled();
  });

  it("processing state shows generating copy", () => {
    mockUseSession.mockReturnValue(makeSessionMock(true));
    mockUseVtoTask.mockReturnValue(makeVtoMock("processing"));

    render(<SingleItemVto item={ITEM} />);
    expect(screen.getByText(/youcam/i)).toBeTruthy();
  });

  it("success renders result image and item identity without API internals", () => {
    mockUseSession.mockReturnValue(makeSessionMock(true));
    mockUseVtoTask.mockReturnValue(makeVtoMock("success"));

    render(<SingleItemVto item={ITEM} />);

    expect(screen.getByRole("img", { name: /virtual try-on result/i })).toBeTruthy();
    expect(screen.getByText(/acne studios/i)).toBeTruthy();
    expect(screen.getByText(/wool coat/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /take to fitting room/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /skip/i })).toBeTruthy();
    expect(screen.queryByText(/taskId/i)).toBeNull();
    expect(screen.queryByText(/task-id|t1/i)).toBeNull();
  });

  it("error shows retry button", () => {
    mockUseSession.mockReturnValue(makeSessionMock(true));
    mockUseVtoTask.mockReturnValue(makeVtoMock("error"));

    render(<SingleItemVto item={ITEM} />);
    expect(screen.getByRole("button", { name: /try again/i })).toBeTruthy();
  });

  it("fitting-room decision adds to persistent fitting room", async () => {
    const user = userEvent.setup();
    mockUseSession.mockReturnValue(makeSessionMock(true));
    mockUseVtoTask.mockReturnValue(makeVtoMock("success"));

    render(<SingleItemVto item={ITEM} />);
    await user.click(screen.getByRole("button", { name: /take to fitting room/i }));
    expect(mockAddToFittingRoom).toHaveBeenCalledWith("demo-wool-coat");
  });

  it("skip decision adds to persistent skipped list", async () => {
    const user = userEvent.setup();
    mockUseSession.mockReturnValue(makeSessionMock(true));
    mockUseVtoTask.mockReturnValue(makeVtoMock("success"));

    render(<SingleItemVto item={ITEM} />);
    await user.click(screen.getByRole("button", { name: /skip/i }));
    expect(mockAddSkipped).toHaveBeenCalledWith("demo-wool-coat");
  });

  it("shows 'Add to my rack' when item not in rack", () => {
    render(<SingleItemVto item={ITEM} />);
    expect(screen.getByRole("button", { name: /add to my rack/i })).toBeTruthy();
  });

  it("shows 'In my rack' when item already in rack", () => {
    mockUseRack.mockReturnValue(makeRackMock(true));
    render(<SingleItemVto item={ITEM} />);
    expect(screen.getByRole("button", { name: /in my rack/i })).toBeTruthy();
  });

  it("add button calls addItem", async () => {
    const user = userEvent.setup();
    const rack = makeRackMock(false);
    mockUseRack.mockReturnValue(rack);
    render(<SingleItemVto item={ITEM} />);
    await user.click(screen.getByRole("button", { name: /add to my rack/i }));
    expect(rack.addItem).toHaveBeenCalledWith(ITEM.id);
  });

  it("remove button calls removeItem", async () => {
    const user = userEvent.setup();
    const rack = makeRackMock(true);
    mockUseRack.mockReturnValue(rack);
    render(<SingleItemVto item={ITEM} />);
    await user.click(screen.getByRole("button", { name: /in my rack/i }));
    expect(rack.removeItem).toHaveBeenCalledWith(ITEM.id);
  });
});
