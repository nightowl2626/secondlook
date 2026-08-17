import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/youcam/shoes", () => ({
  createShoesTask: vi.fn(),
  getShoesTask: vi.fn(),
}));
vi.mock("@/lib/youcam/upload", () => ({
  uploadYouCamFile: vi.fn(),
}));

import { createShoesTask, getShoesTask } from "@/lib/youcam/shoes";
import { uploadYouCamFile } from "@/lib/youcam/upload";
import { POST } from "../route";
import { GET } from "../[taskId]/route";

const mockCreate = vi.mocked(createShoesTask);
const mockGet = vi.mocked(getShoesTask);
const mockUpload = vi.mocked(uploadYouCamFile);

function makeFile(name = "shoe.jpg", size = 512): File {
  return new File([new Uint8Array(size)], name, { type: "image/jpeg" });
}

function makeRequest(fields: Record<string, string | File>): Request {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value instanceof File) {
      fd.append(key, value, value.name);
    } else {
      fd.append(key, value);
    }
  }
  return { formData: async () => fd } as unknown as Request;
}

describe("POST /api/youcam/shoes/tasks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.YOUCAM_API_KEY = "test-key";
    mockUpload.mockResolvedValue("file-id-xyz");
    mockCreate.mockResolvedValue({ taskId: "task-shoes-1" });
  });

  it("returns 400 when srcFile missing", async () => {
    const res = await POST(makeRequest({ refFile: makeFile(), gender: "female", style: "random" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/srcFile/i);
  });

  it("returns 400 when refFile missing", async () => {
    const res = await POST(makeRequest({ srcFile: makeFile(), gender: "female", style: "random" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/refFile/i);
  });

  it("returns 400 for invalid gender", async () => {
    const res = await POST(makeRequest({ srcFile: makeFile(), refFile: makeFile(), gender: "unknown", style: "random" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/gender/i);
  });

  it("returns 400 for invalid style", async () => {
    const res = await POST(makeRequest({ srcFile: makeFile(), refFile: makeFile(), gender: "female", style: "creative" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/style/i);
  });

  it("uploads both files and returns taskId on success", async () => {
    mockUpload.mockResolvedValueOnce("src-id").mockResolvedValueOnce("ref-id");
    mockCreate.mockResolvedValueOnce({ taskId: "shoes-task-ok" });

    const res = await POST(makeRequest({ srcFile: makeFile("src.jpg"), refFile: makeFile("ref.jpg"), gender: "female", style: "random" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.taskId).toBe("shoes-task-ok");
    expect(mockUpload).toHaveBeenCalledTimes(2);
  });

  it("returns 500 on adapter error without leaking API key", async () => {
    mockUpload.mockRejectedValueOnce(new Error("test-key leaked error"));
    process.env.YOUCAM_API_KEY = "test-key";

    const res = await POST(makeRequest({ srcFile: makeFile(), refFile: makeFile(), gender: "female", style: "random" }));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).not.toContain("test-key");
  });
});

describe("GET /api/youcam/shoes/tasks/[taskId]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.YOUCAM_API_KEY = "test-key";
  });

  it("returns normalized status", async () => {
    mockGet.mockResolvedValueOnce({ status: "processing" });
    const req = {} as Request;
    const res = await GET(req, { params: Promise.resolve({ taskId: "t-1" }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("processing");
  });

  it("passes URL-decoded taskId to adapter", async () => {
    mockGet.mockResolvedValueOnce({ status: "processing" });
    const req = {} as Request;
    await GET(req, { params: Promise.resolve({ taskId: "task%2Fwith%2Fslashes" }) });
    expect(mockGet).toHaveBeenCalledWith("task%2Fwith%2Fslashes");
  });
});
