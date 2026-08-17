import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

import { cleanupGarmentImage } from "../garment-cleanup";

const FAKE_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function makeImageInput(overrides: Partial<{ name: string; type: string; size: number; bytes: ArrayBuffer }> = {}) {
  return {
    name: overrides.name ?? "garment.jpg",
    type: overrides.type ?? "image/jpeg",
    size: overrides.size ?? 2048,
    bytes: overrides.bytes ?? new ArrayBuffer(2048),
  };
}

describe("cleanupGarmentImage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    process.env.OPENROUTER_API_KEY = "or-test-key";
    process.env.OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
    process.env.OPENROUTER_NANOBANANA_MODEL = "test/nano-banana";
  });

  it("POSTs JSON to {base}/chat/completions", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: [{ type: "image_url", image_url: { url: `data:image/png;base64,${FAKE_B64}` } }] } }],
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await cleanupGarmentImage({ imageFile: makeImageInput() });

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("sends Bearer auth header with API key", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: [{ type: "image_url", image_url: { url: `data:image/png;base64,${FAKE_B64}` } }] } }],
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await cleanupGarmentImage({ imageFile: makeImageInput() });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer or-test-key");
  });

  it("sends model from OPENROUTER_NANOBANANA_MODEL env var", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: [{ type: "image_url", image_url: { url: `data:image/png;base64,${FAKE_B64}` } }] } }],
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await cleanupGarmentImage({ imageFile: makeImageInput() });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe("test/nano-banana");
  });

  it("sends image as base64 data URL in message content", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: [{ type: "image_url", image_url: { url: `data:image/png;base64,${FAKE_B64}` } }] } }],
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const bytes = new Uint8Array([1, 2, 3]).buffer;
    await cleanupGarmentImage({ imageFile: { ...makeImageInput(), bytes, type: "image/jpeg" } });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    const userContent = body.messages[0].content;
    const imgPart = userContent.find((p: { type: string }) => p.type === "image_url");
    expect(imgPart).toBeDefined();
    expect(imgPart.image_url.url).toMatch(/^data:image\/jpeg;base64,/);
  });

  it("includes the fidelity-preserving cleanup prompt", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: [{ type: "image_url", image_url: { url: `data:image/png;base64,${FAKE_B64}` } }] } }],
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await cleanupGarmentImage({ imageFile: makeImageInput() });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    const userContent = body.messages[0].content;
    const textPart = userContent.find((p: { type: string }) => p.type === "text");
    const promptText: string = textPart.text;
    expect(promptText).toMatch(/garment/i);
    expect(promptText).toMatch(/faithful|preserve|exact/i);
    expect(promptText).toMatch(/color|colour/i);
    expect(promptText).toContain("Preserve the source image orientation");
    expect(promptText).toContain("Do not rotate the garment");
  });

  it("returns data URL from message.images (OpenRouter image-gen extension)", async () => {
    const dataUrl = `data:image/png;base64,${FAKE_B64}`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: null, images: [{ type: "image_url", image_url: { url: dataUrl } }] } }],
      }),
    }));

    const result = await cleanupGarmentImage({ imageFile: makeImageInput() });
    expect(result.dataUrl).toBe(dataUrl);
  });

  it("returns data URL from image_url content part", async () => {
    const dataUrl = `data:image/png;base64,${FAKE_B64}`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: [{ type: "image_url", image_url: { url: dataUrl } }] } }],
      }),
    }));

    const result = await cleanupGarmentImage({ imageFile: makeImageInput() });
    expect(result.dataUrl).toBe(dataUrl);
  });

  it("returns data URL when content is a string containing a data URL", async () => {
    const dataUrl = `data:image/png;base64,${FAKE_B64}`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: dataUrl } }],
      }),
    }));

    const result = await cleanupGarmentImage({ imageFile: makeImageInput() });
    expect(result.dataUrl).toMatch(/^data:image\//);
  });

  it("throws controlled error on non-2xx HTTP response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 429,
      text: async () => "Rate limit exceeded",
    }));

    await expect(cleanupGarmentImage({ imageFile: makeImageInput() })).rejects.toThrow(/cleanup|429/i);
  });

  it("throws controlled error when response has no image data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "Here is a description but no image." } }] }),
    }));

    await expect(cleanupGarmentImage({ imageFile: makeImageInput() })).rejects.toThrow(/image/i);
  });

  it("does not include API key in thrown errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => "Unauthorized: or-test-key invalid",
    }));

    try {
      await cleanupGarmentImage({ imageFile: makeImageInput() });
      expect.fail("should have thrown");
    } catch (err) {
      expect(String(err)).not.toContain("or-test-key");
    }
  });
});
