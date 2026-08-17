import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFetch = vi.fn();
global.fetch = mockFetch;

import { analyzeItemPhoto } from "../item-analysis-client";

const VALID_ANALYSIS = {
  name: { value: "Ribbed sweater", confidence: 0.94, source: "visual" },
  color: { value: "dark green", confidence: 0.95, source: "visual" },
};

const file = new File([new ArrayBuffer(64)], "garment.jpg", { type: "image/jpeg" });

describe("analyzeItemPhoto", () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it("posts the File under image to the correct route", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ analysis: VALID_ANALYSIS }),
    });
    await analyzeItemPhoto(file);
    const [url, opts] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/openrouter/item-analysis");
    expect(opts.method).toBe("POST");
    const body = opts.body as FormData;
    expect(body.get("image")).toBeInstanceOf(File);
  });

  it("returns parsed analysis on success", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ analysis: VALID_ANALYSIS }),
    });
    const result = await analyzeItemPhoto(file);
    expect(result.color?.value).toBe("dark green");
    expect(result.name?.confidence).toBe(0.94);
  });

  it("passes AbortSignal to fetch", async () => {
    const controller = new AbortController();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ analysis: VALID_ANALYSIS }),
    });
    await analyzeItemPhoto(file, controller.signal);
    const [, opts] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(opts.signal).toBe(controller.signal);
  });

  it("throws the safe server error message on 500", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: "Could not detect item details from this photo." }),
    });
    await expect(analyzeItemPhoto(file)).rejects.toThrow(
      "Could not detect item details from this photo."
    );
  });

  it("throws a fallback message when server error body is missing", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({}),
    });
    await expect(analyzeItemPhoto(file)).rejects.toThrow(
      "Could not detect item details from this photo."
    );
  });
});
