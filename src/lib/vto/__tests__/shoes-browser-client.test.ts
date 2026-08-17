import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import { createShoesVto, getShoesVtoStatus } from "../shoes-browser-client";

function makeFile(name = "shopper.jpg"): File {
  return new File([new ArrayBuffer(128)], name, { type: "image/jpeg" });
}

describe("createShoesVto", () => {
  beforeEach(() => { mockFetch.mockClear(); });

  it("fetches reference image then POSTs FormData to /api/youcam/shoes/tasks", async () => {
    const refBlob = new Blob(["img"], { type: "image/jpeg" });
    mockFetch
      .mockResolvedValueOnce({ ok: true, blob: async () => refBlob })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ taskId: "shoes-task-1" }) });

    const result = await createShoesVto({
      shopperFile: makeFile(),
      referenceImagePath: "/demo-items/loafers.jpg",
      gender: "female",
      style: "random",
    });

    expect(result).toEqual({ taskId: "shoes-task-1" });
    const [firstUrl] = mockFetch.mock.calls[0] as [string];
    expect(firstUrl).toBe("/demo-items/loafers.jpg");
    const [secondUrl, secondInit] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect(secondUrl).toBe("/api/youcam/shoes/tasks");
    expect(secondInit.method).toBe("POST");
    const body = secondInit.body as FormData;
    expect(body.get("srcFile")).toBeInstanceOf(File);
    expect(body.get("refFile")).toBeInstanceOf(Blob);
    expect(body.get("gender")).toBe("female");
    expect(body.get("style")).toBe("random");
  });

  it("throws on non-2xx reference image fetch", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 404 });
    await expect(
      createShoesVto({ shopperFile: makeFile(), referenceImagePath: "/missing.jpg", gender: "female", style: "random" })
    ).rejects.toThrow(/reference image/i);
  });

  it("throws on non-2xx task POST", async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, blob: async () => new Blob(["x"]) })
      .mockResolvedValueOnce({ ok: false, status: 500 });
    await expect(
      createShoesVto({ shopperFile: makeFile(), referenceImagePath: "/ref.jpg", gender: "male", style: "random" })
    ).rejects.toThrow(/shoes.*request/i);
  });
});

describe("getShoesVtoStatus", () => {
  beforeEach(() => { mockFetch.mockClear(); });

  it("GETs from shoes task status route with URL-encoded taskId", async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ status: "processing" }) });

    await getShoesVtoStatus("shoes/task+special");
    const [url] = mockFetch.mock.calls[0] as [string];
    expect(url).toBe(`/api/youcam/shoes/tasks/${encodeURIComponent("shoes/task+special")}`);
  });

  it("returns normalized status", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "success", resultUrl: "https://cdn/shoe.jpg" }),
    });
    const result = await getShoesVtoStatus("t-1");
    expect(result).toEqual({ status: "success", resultUrl: "https://cdn/shoe.jpg" });
  });

  it("throws on non-2xx", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 404 });
    await expect(getShoesVtoStatus("bad")).rejects.toThrow(/status/i);
  });
});
