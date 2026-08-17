import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/garment-cleanup/browser-client", () => ({
  requestGarmentCleanup: vi.fn(),
}));

import { useGarmentCleanup } from "../useGarmentCleanup";
import { requestGarmentCleanup } from "@/lib/garment-cleanup/browser-client";

const mockCleanup = vi.mocked(requestGarmentCleanup);

function makeFile(name = "garment.jpg") {
  return new File([new ArrayBuffer(128)], name, { type: "image/jpeg" });
}

describe("useGarmentCleanup", () => {
  beforeEach(() => {
    mockCleanup.mockClear();
  });

  it("starts idle", () => {
    const { result } = renderHook(() => useGarmentCleanup());
    expect(result.current.status).toBe("idle");
    expect(result.current.dataUrl).toBeUndefined();
    expect(result.current.error).toBeUndefined();
  });

  it("transitions idle → submitting → success with dataUrl", async () => {
    const dataUrl = "data:image/png;base64,abc";
    mockCleanup.mockResolvedValueOnce({ dataUrl });

    const { result } = renderHook(() => useGarmentCleanup());

    await act(async () => {
      await result.current.cleanup(makeFile());
    });

    expect(result.current.status).toBe("success");
    expect(result.current.dataUrl).toBe(dataUrl);
  });

  it("transitions to error on failure", async () => {
    mockCleanup.mockRejectedValueOnce(new Error("rate limit"));

    const { result } = renderHook(() => useGarmentCleanup());

    await act(async () => {
      await result.current.cleanup(makeFile()).catch(() => undefined);
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toMatch(/rate limit/i);
  });

  it("reset returns to idle and clears dataUrl", async () => {
    mockCleanup.mockResolvedValueOnce({ dataUrl: "data:image/png;base64,abc" });

    const { result } = renderHook(() => useGarmentCleanup());
    await act(async () => { await result.current.cleanup(makeFile()); });
    expect(result.current.status).toBe("success");

    act(() => { result.current.reset(); });
    expect(result.current.status).toBe("idle");
    expect(result.current.dataUrl).toBeUndefined();
  });

  it("does not allow concurrent cleanup calls", async () => {
    let resolve: (v: { dataUrl: string }) => void = () => {};
    mockCleanup.mockImplementationOnce(() => new Promise((res) => { resolve = res; }));

    const { result } = renderHook(() => useGarmentCleanup());

    // Start first call (stays submitting)
    act(() => { void result.current.cleanup(makeFile()); });
    expect(result.current.status).toBe("submitting");

    // Second call should be ignored
    act(() => { void result.current.cleanup(makeFile()); });
    expect(mockCleanup).toHaveBeenCalledTimes(1);

    // Finish first
    await act(async () => { resolve({ dataUrl: "data:image/png;base64,ok" }); });
    expect(result.current.status).toBe("success");
  });
});
