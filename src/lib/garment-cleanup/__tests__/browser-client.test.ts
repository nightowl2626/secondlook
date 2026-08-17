import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import { requestGarmentCleanup } from "../browser-client";

function makeFile(name = "garment.jpg", type = "image/jpeg", sizeBytes = 128): File {
  return new File([new ArrayBuffer(sizeBytes)], name, { type });
}

describe("requestGarmentCleanup", () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it("POSTs to /api/openrouter/garment-cleanup with image FormData", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ dataUrl: "data:image/png;base64,abc" }),
    });

    await requestGarmentCleanup({ imageFile: makeFile() });

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/openrouter/garment-cleanup");
    expect(init.method).toBe("POST");
    const body = init.body as FormData;
    expect(body.get("image")).toBeInstanceOf(File);
  });

  it("returns dataUrl from successful response", async () => {
    const dataUrl = "data:image/png;base64,abc123";
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ dataUrl }),
    });

    const result = await requestGarmentCleanup({ imageFile: makeFile() });
    expect(result.dataUrl).toBe(dataUrl);
  });

  it("throws user-safe error on non-2xx", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ error: "rate limit" }),
    });

    await expect(requestGarmentCleanup({ imageFile: makeFile() })).rejects.toThrow(/cleanup|enhance|429/i);
  });

  it("throws if response is missing dataUrl", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });

    await expect(requestGarmentCleanup({ imageFile: makeFile() })).rejects.toThrow();
  });
});
