import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// Mock server-only so it doesn't throw in test env
vi.mock("server-only", () => ({}));

describe("getOpenRouterVisionEnv", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("throws if OPENROUTER_API_KEY is missing", async () => {
    delete process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_VISION_MODEL = "google/gemini-2.5-pro";
    const { getOpenRouterVisionEnv } = await import("../env");
    expect(() => getOpenRouterVisionEnv()).toThrow(/OPENROUTER_API_KEY/);
  });

  it("throws if OPENROUTER_VISION_MODEL is missing", async () => {
    process.env.OPENROUTER_API_KEY = "or-key-abc";
    delete process.env.OPENROUTER_VISION_MODEL;
    const { getOpenRouterVisionEnv } = await import("../env");
    expect(() => getOpenRouterVisionEnv()).toThrow(/OPENROUTER_VISION_MODEL/);
  });

  it("returns config with default baseUrl when both vars set", async () => {
    process.env.OPENROUTER_API_KEY = "or-key-abc";
    process.env.OPENROUTER_VISION_MODEL = "google/gemini-2.5-pro";
    delete process.env.OPENROUTER_BASE_URL;
    const { getOpenRouterVisionEnv } = await import("../env");
    const env = getOpenRouterVisionEnv();
    expect(env.apiKey).toBe("or-key-abc");
    expect(env.model).toBe("google/gemini-2.5-pro");
    expect(env.baseUrl).toBe("https://openrouter.ai/api/v1");
  });

  it("uses OPENROUTER_BASE_URL when set", async () => {
    process.env.OPENROUTER_API_KEY = "or-key-abc";
    process.env.OPENROUTER_VISION_MODEL = "google/gemini-2.5-pro";
    process.env.OPENROUTER_BASE_URL = "https://custom.openrouter.example.com";
    const { getOpenRouterVisionEnv } = await import("../env");
    const env = getOpenRouterVisionEnv();
    expect(env.baseUrl).toBe("https://custom.openrouter.example.com");
  });
});

describe("getServerEnv", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("throws if YOUCAM_API_KEY is missing", async () => {
    delete process.env.YOUCAM_API_KEY;
    const { getServerEnv } = await import("../env");
    expect(() => getServerEnv()).toThrow(/YOUCAM_API_KEY/);
  });

  it("returns config when YOUCAM_API_KEY is set", async () => {
    process.env.YOUCAM_API_KEY = "test-key-123";
    delete process.env.YOUCAM_API_BASE_URL;
    const { getServerEnv } = await import("../env");
    const env = getServerEnv();
    expect(env.youcamApiKey).toBe("test-key-123");
    expect(env.youcamBaseUrl).toBe("https://yce-api-01.makeupar.com");
  });

  it("uses YOUCAM_API_BASE_URL when set", async () => {
    process.env.YOUCAM_API_KEY = "test-key-123";
    process.env.YOUCAM_API_BASE_URL = "https://custom.example.com";
    const { getServerEnv } = await import("../env");
    const env = getServerEnv();
    expect(env.youcamBaseUrl).toBe("https://custom.example.com");
  });
});
