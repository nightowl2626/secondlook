import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import React from "react";

vi.mock("@/lib/vto/browser-client", () => ({
  createClothesVtoFromFiles: vi.fn(),
  getVtoStatus: vi.fn(),
}));
vi.mock("@/data/demo-person", () => ({
  CANONICAL_SHOPPER: { imagePath: "/demo/canonical-shopper.jpg", purpose: "merchant-vto-readiness-validation" },
}));

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import { createClothesVtoFromFiles, getVtoStatus } from "@/lib/vto/browser-client";
import { useYouCamGarmentValidation } from "../useYouCamGarmentValidation";

const mockCreate = vi.mocked(createClothesVtoFromFiles);
const mockGetStatus = vi.mocked(getVtoStatus);

function makeRefFile() {
  return new File(["garment"], "coat.jpg", { type: "image/jpeg" });
}

describe("useYouCamGarmentValidation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockResolvedValue({ ok: true, blob: async () => new Blob(["canonical"], { type: "image/jpeg" }) });
  });

  it("starts idle", () => {
    const { result } = renderHook(() => useYouCamGarmentValidation());
    expect(result.current.state.phase).toBe("idle");
  });

  it("fetches canonical asset once per validation call", async () => {
    mockCreate.mockResolvedValue({ taskId: "t-1" });
    mockGetStatus.mockResolvedValue({ status: "success", resultUrl: "https://cdn/result.jpg" });

    const { result } = renderHook(() => useYouCamGarmentValidation());
    await act(async () => {
      await result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" });
    });

    expect(mockFetch).toHaveBeenCalledWith("/demo/canonical-shopper.jpg");
  });

  it("success → ready state with resultUrl", async () => {
    mockCreate.mockResolvedValue({ taskId: "t-1" });
    mockGetStatus.mockResolvedValue({ status: "success", resultUrl: "https://cdn/result.jpg" });

    const { result } = renderHook(() => useYouCamGarmentValidation());
    await act(async () => {
      await result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" });
    });

    expect(result.current.state.phase).toBe("ready");
    if (result.current.state.phase === "ready") {
      expect(result.current.state.resultUrl).toBe("https://cdn/result.jpg");
    }
  });

  it("error_invalid_ref → retake state", async () => {
    mockCreate.mockResolvedValue({ taskId: "t-1" });
    mockGetStatus.mockResolvedValue({ status: "error", code: "error_invalid_ref", message: "bad ref" });

    const { result } = renderHook(() => useYouCamGarmentValidation());
    await act(async () => {
      await result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" });
    });

    expect(result.current.state.phase).toBe("retake");
  });

  it("error_pose (canonical source issue) → unavailable, not retake", async () => {
    mockCreate.mockResolvedValue({ taskId: "t-1" });
    mockGetStatus.mockResolvedValue({ status: "error", code: "error_pose", message: "pose error" });

    const { result } = renderHook(() => useYouCamGarmentValidation());
    await act(async () => {
      await result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" });
    });

    expect(result.current.state.phase).toBe("unavailable");
  });

  it("createTask throws → unavailable", async () => {
    mockCreate.mockRejectedValue(new Error("network error"));

    const { result } = renderHook(() => useYouCamGarmentValidation());
    await act(async () => {
      await result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" });
    });

    expect(result.current.state.phase).toBe("unavailable");
  });

  it("canonical fetch failure → unavailable", async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 404 });

    const { result } = renderHook(() => useYouCamGarmentValidation());
    await act(async () => {
      await result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" });
    });

    expect(result.current.state.phase).toBe("unavailable");
  });

  it("reset returns to idle", async () => {
    mockCreate.mockResolvedValue({ taskId: "t-1" });
    mockGetStatus.mockResolvedValue({ status: "success", resultUrl: "https://cdn/result.jpg" });

    const { result } = renderHook(() => useYouCamGarmentValidation());
    await act(async () => {
      await result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" });
    });
    expect(result.current.state.phase).toBe("ready");

    act(() => { result.current.reset(); });
    expect(result.current.state.phase).toBe("idle");
  });

  it("duplicate validate call is ignored while active", async () => {
    // Slow canonical fetch so the first validate is still active when the second fires
    let resolveCanonical: () => void;
    mockFetch.mockImplementationOnce(
      () => new Promise<{ ok: boolean; blob: () => Promise<Blob> }>((r) => {
        resolveCanonical = () => r({ ok: true, blob: async () => new Blob(["c"], { type: "image/jpeg" }) });
      })
    );
    mockCreate.mockResolvedValue({ taskId: "t-1" });
    mockGetStatus.mockResolvedValue({ status: "success", resultUrl: "https://cdn/r.jpg" });

    const { result } = renderHook(() => useYouCamGarmentValidation());

    // Start first call without awaiting — it is blocked on the slow canonical fetch
    act(() => { void result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" }); });

    // Second call comes in while first is still submitting — should return immediately
    await act(async () => {
      await result.current.validate({ referenceFile: makeRefFile(), garmentCategory: "upper_body" });
    });

    // Only one validate ever reached createTask
    expect(mockCreate).toHaveBeenCalledTimes(0); // still blocked on canonical fetch

    // Unblock the first call
    await act(async () => { resolveCanonical(); });
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });
});
