import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

import { createClothesTask, getClothesTask } from "../clothes";

describe("createClothesTask", () => {
  beforeEach(() => {
    process.env.YOUCAM_API_KEY = "test-key";
    process.env.YOUCAM_API_BASE_URL = "https://yce-api-01.makeupar.com";
  });

  it("POSTs to /s2s/v2.0/task/cloth-v3 with correct payload", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { task_id: "task-abc" } }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await createClothesTask({
      srcFileId: "src-file-1",
      refFileId: "ref-file-1",
      garmentCategory: "upper_body",
    });

    expect(result.taskId).toBe("task-abc");

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toContain("/s2s/v2.0/task/cloth-v3");
    expect(init.method).toBe("POST");

    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({
      src_file_id: "src-file-1",
      ref_file_id: "ref-file-1",
      garment_category: "upper_body",
    });
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: async () => "Bad Request",
    }));

    await expect(
      createClothesTask({ srcFileId: "s", refFileId: "r", garmentCategory: "full_body" })
    ).rejects.toThrow();
  });
});

describe("getClothesTask", () => {
  beforeEach(() => {
    process.env.YOUCAM_API_KEY = "test-key";
    process.env.YOUCAM_API_BASE_URL = "https://yce-api-01.makeupar.com";
  });

  it("GETs /s2s/v2.0/task/cloth-v3/{taskId} and normalizes", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          task_status: "success",
          results: { url: "https://example.test/vto.jpg" },
        },
      }),
    }));

    const result = await getClothesTask("task-xyz");
    expect(result).toEqual({ status: "success", resultUrl: "https://example.test/vto.jpg" });
  });

  it("encodes the task ID in the URL", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { task_status: "running" } }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await getClothesTask("task/with/slashes");
    const [url] = mockFetch.mock.calls[0];
    expect(url).not.toContain("task/with/slashes");
    expect(url).toContain(encodeURIComponent("task/with/slashes"));
  });
});
