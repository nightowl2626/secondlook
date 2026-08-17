import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

vi.mock("../useGarmentCleanup", () => ({
  useGarmentCleanup: vi.fn(),
}));

vi.mock("@/lib/image/rotate-image-data-url", () => ({
  rotateImageDataUrl: vi.fn(),
}));

import { useGarmentCleanup } from "../useGarmentCleanup";
import { PhotoEnhancePanel } from "../PhotoEnhancePanel";
import type { UseGarmentCleanupReturn } from "../useGarmentCleanup";
import { rotateImageDataUrl } from "@/lib/image/rotate-image-data-url";

const mockRotate = vi.mocked(rotateImageDataUrl);

const mockUseGarmentCleanup = vi.mocked(useGarmentCleanup);

function makeFile() {
  return new File(["img"], "garment.jpg", { type: "image/jpeg" });
}

function makeHook(overrides: Partial<UseGarmentCleanupReturn> = {}): UseGarmentCleanupReturn {
  return {
    status: "idle",
    dataUrl: undefined,
    error: undefined,
    cleanup: vi.fn(),
    reset: vi.fn(),
    ...overrides,
  };
}

const PROVIDER_URL = "data:image/png;base64,original-enhanced";
const ROTATED_URL = "data:image/png;base64,rotated";

describe("PhotoEnhancePanel", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("shows 'Enhance photo' button in idle state", () => {
    mockUseGarmentCleanup.mockReturnValue(makeHook());
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={vi.fn()} />);
    expect(screen.getByRole("button", { name: /enhance photo/i })).toBeInTheDocument();
  });

  it("enhancement never starts automatically", () => {
    const cleanup = vi.fn();
    mockUseGarmentCleanup.mockReturnValue(makeHook({ cleanup }));
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={vi.fn()} />);
    expect(cleanup).not.toHaveBeenCalled();
  });

  it("button disabled while submitting", () => {
    mockUseGarmentCleanup.mockReturnValue(makeHook({ status: "submitting" }));
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={vi.fn()} />);
    const btn = screen.getByRole("button", { name: /enhancing/i });
    expect(btn).toBeDisabled();
  });

  it("on success shows 'Use enhanced' and 'Keep original' buttons", () => {
    mockUseGarmentCleanup.mockReturnValue(
      makeHook({ status: "success", dataUrl: "data:image/png;base64,abc" })
    );
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={vi.fn()} />);
    expect(screen.getByRole("button", { name: /use enhanced/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /keep original/i })).toBeInTheDocument();
  });

  it("'Use enhanced' calls onSelectEnhanced with dataUrl", () => {
    const onSelectEnhanced = vi.fn();
    const dataUrl = "data:image/png;base64,abc";
    mockUseGarmentCleanup.mockReturnValue(makeHook({ status: "success", dataUrl }));
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={onSelectEnhanced} onKeepOriginal={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /use enhanced/i }));
    expect(onSelectEnhanced).toHaveBeenCalledWith(dataUrl);
  });

  it("'Keep original' calls onKeepOriginal", () => {
    const onKeepOriginal = vi.fn();
    mockUseGarmentCleanup.mockReturnValue(
      makeHook({ status: "success", dataUrl: "data:image/png;base64,abc" })
    );
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={onKeepOriginal} />);
    fireEvent.click(screen.getByRole("button", { name: /keep original/i }));
    expect(onKeepOriginal).toHaveBeenCalled();
  });

  it("shows fidelity warning in success state", () => {
    mockUseGarmentCleanup.mockReturnValue(
      makeHook({ status: "success", dataUrl: "data:image/png;base64,abc" })
    );
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={vi.fn()} />);
    expect(screen.getByText(/colour|color|shape|details/i)).toBeInTheDocument();
  });

  it("shows error message and retry option on error", () => {
    mockUseGarmentCleanup.mockReturnValue(
      makeHook({ status: "error", error: "Enhancement failed" })
    );
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={vi.fn()} />);
    expect(screen.getByText(/enhancement failed/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again|retry/i })).toBeInTheDocument();
  });

  it("shows Rotate 90° button after enhancement succeeds", () => {
    mockUseGarmentCleanup.mockReturnValue(makeHook({ status: "success", dataUrl: PROVIDER_URL }));
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={vi.fn()} />);
    expect(screen.getByRole("button", { name: /rotate 90/i })).toBeInTheDocument();
  });

  it("passes the rotated URL to Use enhanced after rotating", async () => {
    mockRotate.mockResolvedValue(ROTATED_URL);
    mockUseGarmentCleanup.mockReturnValue(makeHook({ status: "success", dataUrl: PROVIDER_URL }));
    const onSelectEnhanced = vi.fn();
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={onSelectEnhanced} onKeepOriginal={vi.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /rotate 90/i }));
    });

    fireEvent.click(screen.getByRole("button", { name: /use enhanced/i }));
    expect(onSelectEnhanced).toHaveBeenCalledWith(ROTATED_URL);
  });

  it("rotates cumulatively from the current preview URL", async () => {
    const ROTATED2 = "data:image/png;base64,rotated2";
    mockRotate.mockResolvedValueOnce(ROTATED_URL).mockResolvedValueOnce(ROTATED2);
    mockUseGarmentCleanup.mockReturnValue(makeHook({ status: "success", dataUrl: PROVIDER_URL }));
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={vi.fn()} onKeepOriginal={vi.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /rotate 90/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /rotate 90/i }));
    });

    expect(mockRotate.mock.calls[1][0]).toBe(ROTATED_URL);
  });

  it("keeps the current URL usable when rotation fails", async () => {
    mockRotate.mockRejectedValue(new Error("Could not rotate this image."));
    mockUseGarmentCleanup.mockReturnValue(makeHook({ status: "success", dataUrl: PROVIDER_URL }));
    const onSelectEnhanced = vi.fn();
    render(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={onSelectEnhanced} onKeepOriginal={vi.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /rotate 90/i }));
    });

    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /use enhanced/i }));
    expect(onSelectEnhanced).toHaveBeenCalledWith(PROVIDER_URL);
  });

  it("resets rotation when Nano Banana produces a new dataUrl", async () => {
    mockRotate.mockResolvedValue(ROTATED_URL);
    const hook = makeHook({ status: "success", dataUrl: PROVIDER_URL });
    mockUseGarmentCleanup.mockReturnValue(hook);
    const onSelectEnhanced = vi.fn();
    const { rerender } = render(
      <PhotoEnhancePanel file={makeFile()} onSelectEnhanced={onSelectEnhanced} onKeepOriginal={vi.fn()} />
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /rotate 90/i }));
    });

    const NEW_URL = "data:image/png;base64,new-enhanced";
    mockUseGarmentCleanup.mockReturnValue(makeHook({ status: "success", dataUrl: NEW_URL }));
    rerender(<PhotoEnhancePanel file={makeFile()} onSelectEnhanced={onSelectEnhanced} onKeepOriginal={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /use enhanced/i }));
    expect(onSelectEnhanced).toHaveBeenCalledWith(NEW_URL);
  });
});
