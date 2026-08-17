import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/youcam/upload", () => ({
  uploadClothesImage: vi.fn(),
}));
vi.mock("@/lib/youcam/clothes", () => ({
  createClothesTask: vi.fn(),
  getClothesTask: vi.fn(),
}));

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import { uploadClothesImage } from "@/lib/youcam/upload";
import { createClothesTask, getClothesTask } from "@/lib/youcam/clothes";
import { POST } from "../route";
import { GET } from "../[taskId]/route";

const mockUpload = vi.mocked(uploadClothesImage);
const mockCreate = vi.mocked(createClothesTask);
const mockGet = vi.mocked(getClothesTask);

function makeFormData(fields: Record<string, string | File>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === "string") {
      fd.append(key, value);
    } else {
      fd.append(key, value, value.name);
    }
  }
  return fd;
}

function makeRequest(fields: Record<string, string | File>): Request {
  const fd = makeFormData(fields);
  // Wrap in a Request-like object so formData() returns the FormData directly,
  // bypassing jsdom's body parsing which doesn't preserve File instances.
  return {
    formData: async () => fd,
  } as unknown as Request;
}

function makeFile(name = "test.jpg", size = 1024): File {
  const bytes = new Uint8Array(size);
  return new File([bytes], name, { type: "image/jpeg" });
}

describe("POST /api/youcam/clothes/tasks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.YOUCAM_API_KEY = "test-key";
    // Default: any fetch call (for refUrl download) returns a valid response
    mockFetch.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(1024),
    });
  });

  it("returns 400 if srcFile is missing", async () => {
    const req = makeRequest({
      refFile: makeFile("ref.jpg"),
      garmentCategory: "upper_body",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBeTruthy();
  });

  it("returns 400 if refFile is missing", async () => {
    const req = makeRequest({
      srcFile: makeFile("src.jpg"),
      garmentCategory: "upper_body",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 if garmentCategory is invalid", async () => {
    const req = makeRequest({
      srcFile: makeFile("src.jpg"),
      refFile: makeFile("ref.jpg"),
      garmentCategory: "invalid_category",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns taskId on success", async () => {
    mockUpload
      .mockResolvedValueOnce("src-file-id")
      .mockResolvedValueOnce("ref-file-id");
    mockCreate.mockResolvedValueOnce({ taskId: "task-123" });

    const req = makeRequest({
      srcFile: makeFile("src.jpg"),
      refFile: makeFile("ref.jpg"),
      garmentCategory: "upper_body",
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.taskId).toBe("task-123");
  });

  it("returns 500 on adapter exception without exposing API key", async () => {
    mockUpload.mockRejectedValueOnce(new Error("upload failed with key: test-key"));

    const req = makeRequest({
      srcFile: makeFile("src.jpg"),
      refFile: makeFile("ref.jpg"),
      garmentCategory: "upper_body",
    });
    const res = await POST(req);
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toContain("test-key");
  });

  it("accepts refUrl string instead of refFile", async () => {
    mockUpload
      .mockResolvedValueOnce("src-file-id")
      .mockResolvedValueOnce("ref-from-url-id");
    mockCreate.mockResolvedValueOnce({ taskId: "task-url-ref" });

    const req = makeRequest({
      srcFile: makeFile("src.jpg"),
      refUrl: "https://cdn.example.com/enhanced.jpg",
      garmentCategory: "upper_body",
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.taskId).toBe("task-url-ref");
  });

  it("returns 400 when both refFile and refUrl are absent", async () => {
    const req = makeRequest({
      srcFile: makeFile("src.jpg"),
      garmentCategory: "upper_body",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/ref/i);
  });
});

describe("GET /api/youcam/clothes/tasks/:taskId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.YOUCAM_API_KEY = "test-key";
  });

  it("returns normalized success response", async () => {
    mockGet.mockResolvedValueOnce({
      status: "success",
      resultUrl: "https://example.test/vto.jpg",
    });

    const req = new Request("http://localhost/api/youcam/clothes/tasks/task-123");
    const res = await GET(req, { params: Promise.resolve({ taskId: "task-123" }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("success");
    expect(json.resultUrl).toBe("https://example.test/vto.jpg");
  });

  it("returns normalized error response", async () => {
    mockGet.mockResolvedValueOnce({
      status: "error",
      message: "Task failed",
    });

    const req = new Request("http://localhost/api/youcam/clothes/tasks/task-123");
    const res = await GET(req, { params: Promise.resolve({ taskId: "task-123" }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("error");
  });
});
