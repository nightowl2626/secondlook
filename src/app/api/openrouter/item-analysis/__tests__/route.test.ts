import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/openrouter/item-analysis", () => ({
  analyzeGarmentImage: vi.fn(),
}));

import { POST } from "../route";
import { analyzeGarmentImage } from "@/lib/openrouter/item-analysis";

const mockAnalyze = vi.mocked(analyzeGarmentImage);

const VALID_ANALYSIS = {
  name: { value: "Ribbed sweater", confidence: 0.94, source: "visual" as const },
  color: { value: "dark green", confidence: 0.95, source: "visual" as const },
};

function makeFile(overrides: { type?: string; size?: number } = {}): File {
  const type = overrides.type ?? "image/jpeg";
  const size = overrides.size ?? 1024;
  const buf = new ArrayBuffer(size);
  return new File([buf], "garment.jpg", { type });
}

function makeFormData(overrides: { image?: File | null } = {}): FormData {
  const fd = new FormData();
  const f =
    overrides.image !== undefined
      ? overrides.image
      : makeFile();
  if (f !== null) fd.append("image", f);
  return fd;
}

function makeRequest(fd: FormData): Request {
  return { formData: async () => fd } as unknown as Request;
}

describe("POST /api/openrouter/item-analysis", () => {
  beforeEach(() => {
    mockAnalyze.mockClear();
    process.env.OPENROUTER_API_KEY = "or-test-key";
  });

  it("returns 400 when image field is missing", async () => {
    const res = await POST(makeRequest(makeFormData({ image: null })));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/image/i);
    expect(mockAnalyze).not.toHaveBeenCalled();
  });

  it("returns 400 when file exceeds 10 MB", async () => {
    const bigFile = makeFile({ size: 10 * 1024 * 1024 + 1 });
    const res = await POST(makeRequest(makeFormData({ image: bigFile })));
    expect(res.status).toBe(400);
    expect(mockAnalyze).not.toHaveBeenCalled();
  });

  it("returns 400 for unsupported MIME type", async () => {
    const res = await POST(makeRequest(makeFormData({ image: makeFile({ type: "image/gif" }) })));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/mime|type|format/i);
    expect(mockAnalyze).not.toHaveBeenCalled();
  });

  it("accepts JPEG, PNG, HEIC, HEIF", async () => {
    const types = ["image/jpeg", "image/png", "image/heic", "image/heif"];
    for (const type of types) {
      mockAnalyze.mockResolvedValueOnce(VALID_ANALYSIS);
      const res = await POST(makeRequest(makeFormData({ image: makeFile({ type }) })));
      expect(res.status).toBe(200);
    }
  });

  it("calls analyzeGarmentImage and returns analysis on success", async () => {
    mockAnalyze.mockResolvedValueOnce(VALID_ANALYSIS);
    const res = await POST(makeRequest(makeFormData()));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.analysis).toEqual(VALID_ANALYSIS);
    expect(mockAnalyze).toHaveBeenCalledOnce();
  });

  it("returns 500 with safe message and never leaks API key on provider error", async () => {
    mockAnalyze.mockRejectedValueOnce(new Error("request failed: or-test-key is invalid"));
    const res = await POST(makeRequest(makeFormData()));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Could not detect item details from this photo.");
    expect(body.error).not.toContain("or-test-key");
  });
});
