import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/vto/browser-client", () => ({
  createClothesVto: vi.fn(),
  getVtoStatus: vi.fn(),
}));
vi.mock("@/lib/vto/shoes-browser-client", () => ({
  createShoesVto: vi.fn(),
  getShoesVtoStatus: vi.fn(),
}));

import { createClothesVto, getVtoStatus } from "@/lib/vto/browser-client";
import { createShoesVto, getShoesVtoStatus } from "@/lib/vto/shoes-browser-client";
import { createVtoForItem, getVtoStatusForProvider } from "../create-vto-for-item";
import type { ConsignmentItem } from "@/types/inventory";

const mockCreateClothes = vi.mocked(createClothesVto);
const mockCreateShoes = vi.mocked(createShoesVto);
const mockGetClothes = vi.mocked(getVtoStatus);
const mockGetShoes = vi.mocked(getShoesVtoStatus);

const SHOPPER = new File(["x"], "me.jpg", { type: "image/jpeg" });

function makeClothesItem(overrides: Partial<ConsignmentItem> = {}): ConsignmentItem {
  return {
    id: "coat-1", qrId: "qr-1", brand: "B", name: "Coat", category: "coat",
    labelSize: "M", vtoReferenceImage: "/coat.jpg", vtoProvider: "youcam-clothes-v3",
    garmentCategory: "upper_body", vtoReadiness: "ready",
    sellingPrice: 50, currency: "CHF", status: "in-stock",
    ...overrides,
  };
}

function makeShoesItem(overrides: Partial<ConsignmentItem> = {}): ConsignmentItem {
  return {
    id: "shoe-1", qrId: "qr-2", brand: "B", name: "Loafers", category: "shoes",
    labelSize: "EU 38", vtoReferenceImage: "/loafers.jpg", vtoProvider: "youcam-shoes",
    shoesConfig: { gender: "female", style: "random" },
    vtoReadiness: "unchecked",
    sellingPrice: 120, currency: "CHF", status: "in-stock",
    ...overrides,
  };
}

describe("createVtoForItem", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("clothes item → calls createClothesVto only", async () => {
    mockCreateClothes.mockResolvedValueOnce({ taskId: "clothes-task" });
    const result = await createVtoForItem({ item: makeClothesItem(), shopperFile: SHOPPER });
    expect(result.taskId).toBe("clothes-task");
    expect(result.provider).toBe("youcam-clothes-v3");
    expect(mockCreateShoes).not.toHaveBeenCalled();
  });

  it("shoes item → calls createShoesVto only", async () => {
    mockCreateShoes.mockResolvedValueOnce({ taskId: "shoes-task" });
    const result = await createVtoForItem({ item: makeShoesItem(), shopperFile: SHOPPER });
    expect(result.taskId).toBe("shoes-task");
    expect(result.provider).toBe("youcam-shoes");
    expect(mockCreateClothes).not.toHaveBeenCalled();
  });

  it("shoes call passes gender + style from shoesConfig", async () => {
    mockCreateShoes.mockResolvedValueOnce({ taskId: "s" });
    await createVtoForItem({ item: makeShoesItem({ shoesConfig: { gender: "male", style: "random" } }), shopperFile: SHOPPER });
    expect(mockCreateShoes).toHaveBeenCalledWith(
      expect.objectContaining({ gender: "male", style: "random" })
    );
  });

  it("throws cleanly on unsupported provider", async () => {
    const badItem = makeClothesItem({ vtoProvider: "unknown-provider" as never, garmentCategory: undefined });
    await expect(createVtoForItem({ item: badItem, shopperFile: SHOPPER })).rejects.toThrow(/provider/i);
  });
});

describe("getVtoStatusForProvider", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("routes clothes taskId to getVtoStatus", async () => {
    mockGetClothes.mockResolvedValueOnce({ status: "processing" });
    await getVtoStatusForProvider({ provider: "youcam-clothes-v3", taskId: "t-1" });
    expect(mockGetClothes).toHaveBeenCalledWith("t-1");
    expect(mockGetShoes).not.toHaveBeenCalled();
  });

  it("routes shoes taskId to getShoesVtoStatus", async () => {
    mockGetShoes.mockResolvedValueOnce({ status: "processing" });
    await getVtoStatusForProvider({ provider: "youcam-shoes", taskId: "t-2" });
    expect(mockGetShoes).toHaveBeenCalledWith("t-2");
    expect(mockGetClothes).not.toHaveBeenCalled();
  });
});
