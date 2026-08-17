import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

import { createShoesTask, getShoesTask } from "../shoes";

describe("createShoesTask", () => {
  beforeEach(() => {
    process.env.YOUCAM_API_KEY = "test-key";
    process.env.YOUCAM_API_BASE_URL = "https://yce-api-01.makeupar.com";
  });

  it("POSTs to /s2s/v2.0/task/shoes with correct payload", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { task_id: "shoes-task-abc" } }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const result = await createShoesTask({
      srcFileId: "src-1",
      refFileId: "ref-1",
      gender: "female",
      style: "random",
    });

    expect(result.taskId).toBe("shoes-task-abc");
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/s2s/v2.0/task/shoes");
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({
      src_file_id: "src-1",
      ref_file_id: "ref-1",
      gender: "female",
      style: "random",
    });
  });

  it("sends Bearer auth header", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { task_id: "t" } }),
    }));

    await createShoesTask({ srcFileId: "s", refFileId: "r", gender: "male", style: "random" });

    const [, init] = (vi.mocked(fetch) as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer test-key");
  });

  it("throws on non-ok response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({ ok: false, status: 400 }));
    await expect(
      createShoesTask({ srcFileId: "s", refFileId: "r", gender: "female", style: "random" })
    ).rejects.toThrow(/shoes/i);
  });
});

describe("getShoesTask", () => {
  beforeEach(() => {
    process.env.YOUCAM_API_KEY = "test-key";
    process.env.YOUCAM_API_BASE_URL = "https://yce-api-01.makeupar.com";
  });

  it("GETs /s2s/v2.0/task/shoes/{taskId} with URL encoding", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { task_status: "running" } }),
    }));

    await getShoesTask("task/with spaces");
    const [url] = (vi.mocked(fetch) as ReturnType<typeof vi.fn>).mock.calls[0] as [string];
    expect(url).toContain(encodeURIComponent("task/with spaces"));
  });

  it("normalizes success response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: { task_status: "success", results: { url: "https://cdn/shoe-result.jpg" } },
      }),
    }));

    const result = await getShoesTask("t-1");
    expect(result.status).toBe("success");
    if (result.status === "success") expect(result.resultUrl).toBe("https://cdn/shoe-result.jpg");
  });

  it("normalizes error response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: { task_status: "error", error: "error_invalid_ref", error_message: "bad ref image" },
      }),
    }));

    const result = await getShoesTask("t-2");
    expect(result.status).toBe("error");
  });

  it("normalizes running as processing", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { task_status: "running" } }),
    }));

    const result = await getShoesTask("t-3");
    expect(result.status).toBe("processing");
  });

  it("returns error status on non-ok HTTP", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({ ok: false, status: 500 }));
    const result = await getShoesTask("t-4");
    expect(result.status).toBe("error");
  });
});
