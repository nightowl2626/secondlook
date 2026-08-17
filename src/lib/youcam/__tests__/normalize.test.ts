import { describe, it, expect } from "vitest";
import { normalizeYouCamTaskResponse } from "../normalize";

describe("normalizeYouCamTaskResponse", () => {
  it("maps running status to processing", () => {
    const raw = { data: { task_status: "running" } };
    expect(normalizeYouCamTaskResponse(raw)).toEqual({ status: "processing" });
  });

  it("maps pending status to processing", () => {
    const raw = { data: { task_status: "pending" } };
    expect(normalizeYouCamTaskResponse(raw)).toEqual({ status: "processing" });
  });

  it("maps success with result URL", () => {
    const raw = {
      data: {
        task_status: "success",
        results: { url: "https://example.test/result.jpg" },
      },
    };
    expect(normalizeYouCamTaskResponse(raw)).toEqual({
      status: "success",
      resultUrl: "https://example.test/result.jpg",
    });
  });

  it("maps success without result URL to error", () => {
    const raw = { data: { task_status: "success", results: {} } };
    const result = normalizeYouCamTaskResponse(raw);
    expect(result.status).toBe("error");
  });

  it("maps error with code and message", () => {
    const raw = {
      data: {
        task_status: "error",
        error: "exceed_max_filesize",
        error_message: "too large",
      },
    };
    expect(normalizeYouCamTaskResponse(raw)).toEqual({
      status: "error",
      code: "exceed_max_filesize",
      message: "too large",
    });
  });

  it("handles unknown task_status as processing", () => {
    const raw = { data: { task_status: "queued" } };
    expect(normalizeYouCamTaskResponse(raw)).toEqual({ status: "processing" });
  });

  it("handles null input without throwing", () => {
    const result = normalizeYouCamTaskResponse(null);
    expect(result.status).toBe("error");
  });

  it("handles missing data without throwing", () => {
    const result = normalizeYouCamTaskResponse({});
    expect(result.status).toBe("error");
  });
});
