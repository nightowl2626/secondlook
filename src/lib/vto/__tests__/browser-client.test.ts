import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import { createClothesVto, createClothesVtoFromFiles, getVtoStatus } from "../browser-client";

function makeRefBlob() {
  return new Blob(["fake-img"], { type: "image/jpeg" });
}

describe("createClothesVto", () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it("GETs the fixture reference image and POSTs FormData to the API route", async () => {
    const refBlob = makeRefBlob();
    mockFetch
      .mockResolvedValueOnce({ ok: true, blob: async () => refBlob }) // GET ref image
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ taskId: "abc-123" }),
      }); // POST task

    const shopperFile = new File(["shopper"], "me.jpg", { type: "image/jpeg" });

    const result = await createClothesVto({
      shopperFile,
      referenceImagePath: "/demo-items/wool-coat.jpg",
      garmentCategory: "upper_body",
    });

    expect(result).toEqual({ taskId: "abc-123" });

    // First call: GET the reference image
    const [firstUrl] = mockFetch.mock.calls[0] as [string];
    expect(firstUrl).toBe("/demo-items/wool-coat.jpg");

    // Second call: POST to the task route
    const [secondUrl, secondInit] = mockFetch.mock.calls[1] as [string, RequestInit];
    expect(secondUrl).toBe("/api/youcam/clothes/tasks");
    expect(secondInit.method).toBe("POST");

    const body = secondInit.body as FormData;
    expect(body.get("garmentCategory")).toBe("upper_body");
    expect(body.get("srcFile")).toBeInstanceOf(File);
    expect(body.get("refFile")).toBeInstanceOf(Blob);
  });

  it("returns only taskId from response", async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, blob: async () => makeRefBlob() })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ taskId: "xyz", extraField: "should be ignored" }),
      });

    const result = await createClothesVto({
      shopperFile: new File(["x"], "x.jpg", { type: "image/jpeg" }),
      referenceImagePath: "/ref.jpg",
      garmentCategory: "lower_body",
    });

    expect(result).toEqual({ taskId: "xyz" });
    expect(Object.keys(result)).toHaveLength(1);
  });

  it("throws a user-safe error for non-2xx reference image fetch", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 404 });

    await expect(
      createClothesVto({
        shopperFile: new File(["x"], "x.jpg", { type: "image/jpeg" }),
        referenceImagePath: "/missing.jpg",
        garmentCategory: "upper_body",
      })
    ).rejects.toThrow(/reference image/i);
  });

  it("throws a user-safe error for non-2xx task POST", async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, blob: async () => makeRefBlob() })
      .mockResolvedValueOnce({ ok: false, status: 500 });

    await expect(
      createClothesVto({
        shopperFile: new File(["x"], "x.jpg", { type: "image/jpeg" }),
        referenceImagePath: "/ref.jpg",
        garmentCategory: "full_body",
      })
    ).rejects.toThrow(/try-on request/i);
  });
});

describe("createClothesVtoFromFiles", () => {
  beforeEach(() => { mockFetch.mockClear(); });

  it("POSTs FormData directly without fetching a reference URL", async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ taskId: "direct-123" }) });

    const srcFile = new File(["src"], "src.jpg", { type: "image/jpeg" });
    const refFile = new File(["ref"], "ref.jpg", { type: "image/jpeg" });

    const result = await createClothesVtoFromFiles({
      sourceFile: srcFile,
      referenceFile: refFile,
      garmentCategory: "upper_body",
    });

    expect(result).toEqual({ taskId: "direct-123" });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/youcam/clothes/tasks");
    expect(init.method).toBe("POST");
    const body = init.body as FormData;
    expect(body.get("srcFile")).toBeInstanceOf(File);
    expect(body.get("refFile")).toBeInstanceOf(File);
    expect(body.get("garmentCategory")).toBe("upper_body");
  });

  it("throws on non-2xx task POST", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
    const f = new File(["x"], "x.jpg");
    await expect(createClothesVtoFromFiles({ sourceFile: f, referenceFile: f, garmentCategory: "full_body" })).rejects.toThrow(/try-on request/i);
  });
});

describe("getVtoStatus", () => {
  beforeEach(() => {
    mockFetch.mockClear();
  });

  it("fetches from the task status route with URL-encoded taskId", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "processing" }),
    });

    await getVtoStatus("task/with spaces+special");

    const [url] = mockFetch.mock.calls[0] as [string];
    expect(url).toBe(
      `/api/youcam/clothes/tasks/${encodeURIComponent("task/with spaces+special")}`
    );
  });

  it("returns the normalized status response", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "success", resultUrl: "https://cdn.example.com/result.jpg" }),
    });

    const result = await getVtoStatus("task-id");
    expect(result).toEqual({ status: "success", resultUrl: "https://cdn.example.com/result.jpg" });
  });

  it("throws on non-2xx response", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 404 });
    await expect(getVtoStatus("bad-id")).rejects.toThrow(/status/i);
  });
});
