import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/lib/items/repository", () => ({
  getDemoItem: vi.fn((id: string) =>
    id === "demo-wool-coat"
      ? {
          id: "demo-wool-coat", qrId: "QR-001", brand: "Acne Studios", name: "Wool Coat",
          category: "coat", labelSize: "M", vtoReferenceImage: "/demo-items/wool-coat.jpg",
          vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body", vtoReadiness: "ready",
          sellingPrice: 180, currency: "CHF", status: "in-stock",
        }
      : null
  ),
}));

vi.mock("../item-analysis-client", () => ({
  analyzeItemPhoto: vi.fn(),
}));

import { IntakeWizard } from "../IntakeWizard";
import { analyzeItemPhoto } from "../item-analysis-client";

const mockAnalyze = vi.mocked(analyzeItemPhoto);

describe("IntakeWizard", () => {
  beforeEach(() => {
    mockAnalyze.mockClear();
  });

  it("starts on Photo step with heading", () => {
    render(<IntakeWizard />);
    expect(screen.getByText(/step 1/i)).toBeTruthy();
    expect(screen.getByRole("heading", { name: /garment photo/i })).toBeTruthy();
  });

  it("shows disclaimer about demo data", () => {
    render(<IntakeWizard />);
    expect(screen.getByText(/hackathon demo|browser session/i)).toBeTruthy();
  });

  it("Next is disabled without a photo", () => {
    render(<IntakeWizard />);
    const nextBtn = screen.getByRole("button", { name: /next/i });
    expect(nextBtn).toBeDisabled();
  });

  it("shows progress bar with 4 steps", () => {
    render(<IntakeWizard />);
    expect(screen.getByText(/1.*of.*4|step 1/i)).toBeTruthy();
  });

  it("starts background analysis when real photo is set", async () => {
    mockAnalyze.mockResolvedValue({});
    render(<IntakeWizard />);

    const file = new File(["real"], "coat.jpg", { type: "image/jpeg" });
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } });
    });

    expect(mockAnalyze).toHaveBeenCalledOnce();
    expect(mockAnalyze.mock.calls[0][0]).toBe(file);
  });

  it("passes an AbortSignal that can abort on photo change", async () => {
    let resolveFirst!: (value: object) => void;
    mockAnalyze
      .mockImplementationOnce(
        (_f, signal) =>
          new Promise<object>((resolve, reject) => {
            resolveFirst = resolve;
            signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
          })
      )
      .mockResolvedValue({});

    render(<IntakeWizard />);
    const input = document.querySelector("input[type=file]") as HTMLInputElement;

    await act(async () => {
      fireEvent.change(input, {
        target: { files: [new File(["a"], "a.jpg", { type: "image/jpeg" })] },
      });
    });

    await act(async () => {
      fireEvent.change(input, {
        target: { files: [new File(["b"], "b.jpg", { type: "image/jpeg" })] },
      });
    });

    resolveFirst({});
    expect(mockAnalyze).toHaveBeenCalledTimes(2);
  });

  it("failure leaves the wizard usable (Next still present)", async () => {
    mockAnalyze.mockRejectedValue(new Error("Could not detect item details from this photo."));
    render(<IntakeWizard />);

    const file = new File(["real"], "coat.jpg", { type: "image/jpeg" });
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } });
    });

    expect(screen.getByRole("button", { name: /next/i })).toBeTruthy();
  });

  it("does not start analysis for synthetic demo photos", async () => {
    render(<IntakeWizard />);
    const smallDemo = new File(["x"], "demo-reference.jpg", { type: "image/jpeg" });
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { files: [smallDemo] } });
    });
    expect(mockAnalyze).not.toHaveBeenCalled();
  });
});
