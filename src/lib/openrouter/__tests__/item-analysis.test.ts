import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({
  getOpenRouterVisionEnv: vi.fn(() => ({
    apiKey: "or-test-key",
    baseUrl: "https://openrouter.test/api/v1",
    model: "test/vision-model",
  })),
}));

const mockFetch = vi.fn();
global.fetch = mockFetch;

import { analyzeGarmentImage } from "../item-analysis";

const imageFile = {
  name: "garment.jpg",
  type: "image/jpeg",
  size: 64,
  bytes: new ArrayBuffer(64),
};

const VALID_ANALYSIS = {
  name: { value: "Ribbed crew-neck sweater", confidence: 0.94, source: "visual" },
  category: { value: "knitwear", confidence: 0.97, source: "visual" },
  color: { value: "dark green", confidence: 0.95, source: "visual" },
  material: { value: "wool blend", confidence: 0.72, source: "visual" },
  brand: null,
  labelSize: null,
};

function makeOkResponse(content: string) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{ message: { content } }],
    }),
    text: async () => content,
  };
}

describe("analyzeGarmentImage", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetAllMocks();
    process.env = { ...originalEnv, OPENROUTER_API_KEY: "or-test-key" };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("parses a valid JSON analysis response", async () => {
    mockFetch.mockResolvedValueOnce(makeOkResponse(JSON.stringify(VALID_ANALYSIS)));
    const result = await analyzeGarmentImage({ imageFile });
    expect(result.category?.value).toBe("knitwear");
    expect(result.color?.confidence).toBe(0.95);
    expect(result.brand).toBeUndefined();
  });

  it("accepts one surrounding JSON markdown fence", async () => {
    const fenced = "```json\n" + JSON.stringify(VALID_ANALYSIS) + "\n```";
    mockFetch.mockResolvedValueOnce(makeOkResponse(fenced));
    const result = await analyzeGarmentImage({ imageFile });
    expect(result.name?.value).toBe("Ribbed crew-neck sweater");
  });

  it("accepts plain code fence without language tag", async () => {
    const fenced = "```\n" + JSON.stringify(VALID_ANALYSIS) + "\n```";
    mockFetch.mockResolvedValueOnce(makeOkResponse(fenced));
    const result = await analyzeGarmentImage({ imageFile });
    expect(result.category?.value).toBe("knitwear");
  });

  it("rejects malformed provider JSON", async () => {
    mockFetch.mockResolvedValueOnce(makeOkResponse("this is not json at all"));
    await expect(analyzeGarmentImage({ imageFile })).rejects.toThrow(
      "Item analysis response was not valid JSON"
    );
  });

  it("drops malformed suggestions instead of trusting them", async () => {
    const badData = {
      ...VALID_ANALYSIS,
      brand: { value: 42, confidence: "high", source: "visual" },
      labelSize: { value: "", confidence: 0.9, source: "visible_text" },
    };
    mockFetch.mockResolvedValueOnce(makeOkResponse(JSON.stringify(badData)));
    const result = await analyzeGarmentImage({ imageFile });
    expect(result.brand).toBeUndefined();
    expect(result.labelSize).toBeUndefined();
  });

  it("drops suggestion with confidence out of range", async () => {
    const badData = {
      ...VALID_ANALYSIS,
      color: { value: "red", confidence: 1.5, source: "visual" },
    };
    mockFetch.mockResolvedValueOnce(makeOkResponse(JSON.stringify(badData)));
    const result = await analyzeGarmentImage({ imageFile });
    expect(result.color).toBeUndefined();
  });

  it("drops suggestion with invalid source", async () => {
    const badData = {
      ...VALID_ANALYSIS,
      name: { value: "Sweater", confidence: 0.9, source: "unknown" },
    };
    mockFetch.mockResolvedValueOnce(makeOkResponse(JSON.stringify(badData)));
    const result = await analyzeGarmentImage({ imageFile });
    expect(result.name).toBeUndefined();
  });

  it("redacts the API key from provider errors", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => "Unauthorized: or-test-key is invalid",
    });
    await expect(analyzeGarmentImage({ imageFile })).rejects.not.toThrow("or-test-key");
  });

  it("sends the source image as image_url data URL", async () => {
    mockFetch.mockResolvedValueOnce(makeOkResponse(JSON.stringify(VALID_ANALYSIS)));
    await analyzeGarmentImage({ imageFile });
    const [url, opts] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/chat/completions");
    const body = JSON.parse(opts.body as string);
    const content = body.messages[0].content;
    const imagePart = content.find((p: { type: string }) => p.type === "image_url");
    expect(imagePart.image_url.url).toMatch(/^data:image\/jpeg;base64,/);
  });

  it("uses temperature 0", async () => {
    mockFetch.mockResolvedValueOnce(makeOkResponse(JSON.stringify(VALID_ANALYSIS)));
    await analyzeGarmentImage({ imageFile });
    const [, opts] = mockFetch.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(opts.body as string);
    expect(body.temperature).toBe(0);
  });
});
