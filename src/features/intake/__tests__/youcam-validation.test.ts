import { describe, it, expect } from "vitest";
import { classifyValidationStatus } from "../youcam-validation";

describe("classifyValidationStatus", () => {
  it("success → ready with resultUrl", () => {
    const out = classifyValidationStatus({ status: "success", resultUrl: "https://cdn/result.jpg" });
    expect(out.status).toBe("ready");
    if (out.status === "ready") expect(out.resultUrl).toBe("https://cdn/result.jpg");
  });

  it("processing → processing passthrough", () => {
    expect(classifyValidationStatus({ status: "processing" }).status).toBe("processing");
  });

  // Reference/input retake codes
  it("error_invalid_ref → retake", () => {
    const out = classifyValidationStatus({ status: "error", code: "error_invalid_ref", message: "x" });
    expect(out.status).toBe("retake");
    if (out.status === "retake") expect(out.message).toMatch(/garment/i);
  });

  it("error_apply_region_mismatch → retake", () => {
    const out = classifyValidationStatus({ status: "error", code: "error_apply_region_mismatch", message: "x" });
    expect(out.status).toBe("retake");
    if (out.status === "retake") expect(out.message).toMatch(/category/i);
  });

  it("error_below_min_image_size → retake", () => {
    const out = classifyValidationStatus({ status: "error", code: "error_below_min_image_size", message: "x" });
    expect(out.status).toBe("retake");
    if (out.status === "retake") expect(out.message).toMatch(/larger/i);
  });

  it("exceed_max_filesize → retake", () => {
    const out = classifyValidationStatus({ status: "error", code: "exceed_max_filesize", message: "x" });
    expect(out.status).toBe("retake");
  });

  // Source/config/service failures → unavailable, not retake
  it("error_pose → unavailable (canonical source issue)", () => {
    const out = classifyValidationStatus({ status: "error", code: "error_pose", message: "x" });
    expect(out.status).toBe("unavailable");
  });

  it("error_invalid_src → unavailable (canonical source issue)", () => {
    const out = classifyValidationStatus({ status: "error", code: "error_invalid_src", message: "x" });
    expect(out.status).toBe("unavailable");
  });

  it("error_download_image → unavailable", () => {
    const out = classifyValidationStatus({ status: "error", code: "error_download_image", message: "x" });
    expect(out.status).toBe("unavailable");
  });

  it("unknown_internal_error → unavailable", () => {
    const out = classifyValidationStatus({ status: "error", code: "unknown_internal_error", message: "x" });
    expect(out.status).toBe("unavailable");
  });

  it("unknown code → unavailable, never retake", () => {
    const out = classifyValidationStatus({ status: "error", code: "some_future_code", message: "x" });
    expect(out.status).toBe("unavailable");
  });

  it("error without code → unavailable", () => {
    const out = classifyValidationStatus({ status: "error", message: "generic error" });
    expect(out.status).toBe("unavailable");
  });
});
