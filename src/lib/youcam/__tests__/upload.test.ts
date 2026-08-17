import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

import { uploadClothesImage, uploadEnhanceImage, uploadYouCamFile } from "../upload";

const MAX_BYTES = 10 * 1024 * 1024;

const makeImage = (overrides: Partial<{
  name: string;
  type: string;
  size: number;
  bytes: ArrayBuffer;
}> = {}) => ({
  name: overrides.name ?? "test.jpg",
  type: overrides.type ?? "image/jpeg",
  size: overrides.size ?? 1024,
  bytes: overrides.bytes ?? new ArrayBuffer(overrides.size ?? 1024),
});

// Builds a valid Clothes V3 File API response: data.files[0]
function makeSlotResponse(fileId: string, signedUrl: string, headers: Record<string, string> = {}) {
  return {
    ok: true,
    json: async () => ({
      data: {
        files: [{
          file_id: fileId,
          requests: [{ url: signedUrl, headers: { "Content-Type": "image/jpeg", ...headers } }],
        }],
      },
    }),
  };
}

describe("uploadClothesImage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    process.env.YOUCAM_API_KEY = "test-key";
    process.env.YOUCAM_API_BASE_URL = "https://yce-api-01.makeupar.com";
  });

  it("rejects files over 10MB before making any request", async () => {
    const image = makeImage({ size: MAX_BYTES + 1 });
    await expect(uploadClothesImage(image)).rejects.toThrow(/10 MB/i);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("POSTs to /s2s/v2.0/file/cloth-v3 with Bearer auth", async () => {
    const signedUrl = "https://storage.example.com/upload?sig=abc";
    const mockFetch = vi.fn()
      .mockResolvedValueOnce(makeSlotResponse("file-123", signedUrl))
      .mockResolvedValueOnce({ ok: true });

    vi.stubGlobal("fetch", mockFetch);

    const image = makeImage();
    const fileId = await uploadClothesImage(image);

    expect(fileId).toBe("file-123");

    const [firstUrl, firstInit] = mockFetch.mock.calls[0];
    expect(firstUrl).toContain("/s2s/v2.0/file/cloth-v3");
    expect(firstInit.headers?.Authorization).toContain("Bearer");
    expect(firstInit.headers?.Authorization).toContain("test-key");
  });

  it("sends files array with content_type (not flat file_type)", async () => {
    const signedUrl = "https://storage.example.com/upload?sig=abc";
    const mockFetch = vi.fn()
      .mockResolvedValueOnce(makeSlotResponse("file-123", signedUrl))
      .mockResolvedValueOnce({ ok: true });

    vi.stubGlobal("fetch", mockFetch);

    const image = makeImage({ name: "coat.jpg", type: "image/jpeg", size: 2048 });
    await uploadClothesImage(image);

    const [, firstInit] = mockFetch.mock.calls[0];
    const body = JSON.parse(firstInit.body as string);

    // Must be a files array, not flat fields
    expect(body).toHaveProperty("files");
    expect(Array.isArray(body.files)).toBe(true);
    expect(body.files[0]).toMatchObject({
      content_type: "image/jpeg",
      file_name: "coat.jpg",
      file_size: 2048,
    });
    // Must NOT use the old flat shape
    expect(body).not.toHaveProperty("file_type");
    expect(body).not.toHaveProperty("file_name");
  });

  it("PUTs binary bytes to the signed URL without Bearer token", async () => {
    const signedUrl = "https://storage.example.com/upload?sig=abc";
    const mockFetch = vi.fn()
      .mockResolvedValueOnce(makeSlotResponse("file-456", signedUrl))
      .mockResolvedValueOnce({ ok: true });

    vi.stubGlobal("fetch", mockFetch);

    const image = makeImage();
    await uploadClothesImage(image);

    const [putUrl, putInit] = mockFetch.mock.calls[1];
    expect(putUrl).toBe(signedUrl);
    expect(putInit.method).toBe("PUT");
    expect(putInit.headers?.Authorization).toBeUndefined();
    expect(putInit.body).toBeInstanceOf(ArrayBuffer);
  });

  it("returns file_id from data.files[0]", async () => {
    const mockFetch = vi.fn()
      .mockResolvedValueOnce(makeSlotResponse("file-789", "https://storage.example.com/upload"))
      .mockResolvedValueOnce({ ok: true });

    vi.stubGlobal("fetch", mockFetch);

    const fileId = await uploadClothesImage(makeImage());
    expect(fileId).toBe("file-789");
  });

  it("throws when PUT to signed URL fails", async () => {
    const mockFetch = vi.fn()
      .mockResolvedValueOnce(makeSlotResponse("file-789", "https://storage.example.com/upload"))
      .mockResolvedValueOnce({ ok: false, status: 403 });

    vi.stubGlobal("fetch", mockFetch);

    await expect(uploadClothesImage(makeImage())).rejects.toThrow();
  });

  it("error message includes provider stage and status code", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: async () => '{"code":400,"message":"Invalid content_type"}',
    });
    vi.stubGlobal("fetch", mockFetch);

    try {
      await uploadClothesImage(makeImage());
      expect.fail("should have thrown");
    } catch (err) {
      const msg = String(err);
      expect(msg).toContain("400");
      expect(msg).toContain("file slot");
    }
  });

  it("does not include the bearer token in errors", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => "Unauthorized",
    });
    vi.stubGlobal("fetch", mockFetch);

    try {
      await uploadClothesImage(makeImage());
      expect.fail("should have thrown");
    } catch (err) {
      const msg = String(err);
      expect(msg).not.toContain("test-key");
    }
  });
});

describe("uploadEnhanceImage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    process.env.YOUCAM_API_KEY = "test-key";
    process.env.YOUCAM_API_BASE_URL = "https://yce-api-01.makeupar.com";
  });

  it("POSTs to /s2s/v2.0/file/enhance (not cloth-v3)", async () => {
    const signedUrl = "https://storage.example.com/enhance?sig=xyz";
    const mockFetch = vi.fn()
      .mockResolvedValueOnce(makeSlotResponse("enhance-file-1", signedUrl))
      .mockResolvedValueOnce({ ok: true });
    vi.stubGlobal("fetch", mockFetch);

    const fileId = await uploadEnhanceImage(makeImage());
    expect(fileId).toBe("enhance-file-1");

    const [firstUrl] = mockFetch.mock.calls[0];
    expect(firstUrl).toContain("/s2s/v2.0/file/enhance");
    expect(firstUrl).not.toContain("cloth-v3");
  });

  it("PUT behavior is identical to clothes upload (signed URL, no Bearer)", async () => {
    const signedUrl = "https://storage.example.com/enhance?sig=xyz";
    const mockFetch = vi.fn()
      .mockResolvedValueOnce(makeSlotResponse("enhance-file-2", signedUrl))
      .mockResolvedValueOnce({ ok: true });
    vi.stubGlobal("fetch", mockFetch);

    await uploadEnhanceImage(makeImage());

    const [putUrl, putInit] = mockFetch.mock.calls[1];
    expect(putUrl).toBe(signedUrl);
    expect(putInit.method).toBe("PUT");
    expect(putInit.headers?.Authorization).toBeUndefined();
  });

  it("rejects files over 10MB", async () => {
    const image = makeImage({ size: 10 * 1024 * 1024 + 1 });
    await expect(uploadEnhanceImage(image)).rejects.toThrow(/10 MB/i);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("uploadYouCamFile (generic)", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    process.env.YOUCAM_API_KEY = "test-key";
    process.env.YOUCAM_API_BASE_URL = "https://yce-api-01.makeupar.com";
  });

  it("uses the provided endpoint path", async () => {
    const signedUrl = "https://storage.example.com/upload?sig=abc";
    const mockFetch = vi.fn()
      .mockResolvedValueOnce(makeSlotResponse("gf-1", signedUrl))
      .mockResolvedValueOnce({ ok: true });
    vi.stubGlobal("fetch", mockFetch);

    await uploadYouCamFile({ endpoint: "/s2s/v2.0/file/shoes", image: makeImage() });

    const [firstUrl] = mockFetch.mock.calls[0];
    expect(firstUrl).toContain("/s2s/v2.0/file/shoes");
  });
});
