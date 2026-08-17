import { describe, it, expect } from "vitest";
import { evaluateLocalReadiness } from "../readiness";
import type { ImageFacts } from "../readiness";

const GOOD: ImageFacts = {
  type: "image/jpeg",
  size: 2 * 1024 * 1024,
  width: 1200,
  height: 1600,
};

describe("evaluateLocalReadiness", () => {
  it("no image → retake", () => {
    const r = evaluateLocalReadiness({ image: null });
    expect(r.status).toBe("retake");
    expect(r.checks.imagePresent).toBe(false);
  });

  it("unsupported MIME → retake", () => {
    const r = evaluateLocalReadiness({ image: { ...GOOD, type: "application/pdf" }, garmentCategory: "upper_body" });
    expect(r.status).toBe("retake");
    expect(r.checks.supportedType).toBe(false);
  });

  it(">10 MB → retake", () => {
    const r = evaluateLocalReadiness({ image: { ...GOOD, size: 11 * 1024 * 1024 }, garmentCategory: "upper_body" });
    expect(r.status).toBe("retake");
    expect(r.checks.underSizeLimit).toBe(false);
  });

  it("tiny dimensions → retake", () => {
    const r = evaluateLocalReadiness({ image: { ...GOOD, width: 100, height: 100 }, garmentCategory: "upper_body" });
    expect(r.status).toBe("retake");
    expect(r.checks.usableDimensions).toBe(false);
  });

  it("missing garment category → retake", () => {
    const r = evaluateLocalReadiness({ image: GOOD });
    expect(r.status).toBe("retake");
    expect(r.checks.categorySelected).toBe(false);
  });

  it("valid facts + category → ready with honest message", () => {
    const r = evaluateLocalReadiness({ image: GOOD, garmentCategory: "upper_body" });
    expect(r.status).toBe("ready");
    expect(r.checks.imagePresent).toBe(true);
    expect(r.checks.supportedType).toBe(true);
    expect(r.checks.underSizeLimit).toBe(true);
    expect(r.checks.usableDimensions).toBe(true);
    expect(r.checks.categorySelected).toBe(true);
    expect(r.message).not.toMatch(/YouCam/i);
    expect(r.message).not.toMatch(/validated/i);
    expect(r.message).toMatch(/input checks passed|ready for vto|input ready/i);
  });

  it("PNG is accepted", () => {
    const r = evaluateLocalReadiness({ image: { ...GOOD, type: "image/png" }, garmentCategory: "full_body" });
    expect(r.checks.supportedType).toBe(true);
  });

  it("HEIC is accepted", () => {
    const r = evaluateLocalReadiness({ image: { ...GOOD, type: "image/heic" }, garmentCategory: "lower_body" });
    expect(r.checks.supportedType).toBe(true);
  });
});
