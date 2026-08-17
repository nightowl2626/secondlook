import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/openrouter/garment-cleanup", () => ({
  cleanupGarmentImage: vi.fn(),
}));

import { POST } from "../route";
import { cleanupGarmentImage } from "@/lib/openrouter/garment-cleanup";

const mockCleanup = vi.mocked(cleanupGarmentImage);

function makeFormData(overrides: {
  image?: File | null;
} = {}): FormData {
  const fd = new FormData();
  const imageFile =
    overrides.image !== undefined
      ? overrides.image
      : new File([new ArrayBuffer(64)], "garment.jpg", { type: "image/jpeg" });
  if (imageFile !== null) {
    fd.append("image", imageFile);
  }
  return fd;
}

function makeRequest(fd: FormData): Request {
  return { formData: async () => fd } as unknown as Request;
}

describe("POST /api/openrouter/garment-cleanup", () => {
  beforeEach(() => {
    mockCleanup.mockClear();
  });

  it("returns 400 when image field missing", async () => {
    const fd = makeFormData({ image: null });
    const res = await POST(makeRequest(fd));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/image/i);
  });

  it("calls cleanupGarmentImage with correct file metadata", async () => {
    const dataUrl = "data:image/png;base64,abc123";
    mockCleanup.mockResolvedValueOnce({ dataUrl });

    const imageFile = new File([new ArrayBuffer(128)], "test.jpg", { type: "image/jpeg" });
    const fd = makeFormData({ image: imageFile });
    const res = await POST(makeRequest(fd));

    expect(res.status).toBe(200);
    expect(mockCleanup).toHaveBeenCalledOnce();
    const call = mockCleanup.mock.calls[0][0];
    expect(call.imageFile.name).toBe("test.jpg");
    expect(call.imageFile.type).toBe("image/jpeg");
    expect(call.imageFile.size).toBeGreaterThan(0);
  });

  it("returns dataUrl on success", async () => {
    const dataUrl = "data:image/png;base64,abc123";
    mockCleanup.mockResolvedValueOnce({ dataUrl });

    const fd = makeFormData();
    const res = await POST(makeRequest(fd));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.dataUrl).toBe(dataUrl);
  });

  it("returns 500 on cleanup error without leaking API key", async () => {
    mockCleanup.mockRejectedValueOnce(new Error("request failed (429): or-real-key invalid"));
    process.env.OPENROUTER_API_KEY = "or-real-key";

    const fd = makeFormData();
    const res = await POST(makeRequest(fd));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).not.toContain("or-real-key");
  });
});
