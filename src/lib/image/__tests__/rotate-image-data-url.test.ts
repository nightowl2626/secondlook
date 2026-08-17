import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock HTMLImageElement load/error behaviour
const mockImgInstances: Array<{ onload: (() => void) | null; onerror: (() => void) | null; src: string; naturalWidth: number; naturalHeight: number }> = [];

class MockImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = 300;
  naturalHeight = 500;
  _src = "";

  get src() { return this._src; }
  set src(value: string) {
    this._src = value;
    // Push instance so tests can trigger onload/onerror
    mockImgInstances.push(this as unknown as typeof mockImgInstances[0]);
    // Default: trigger load on next microtask unless test overrides
    Promise.resolve().then(() => {
      if (this.onload) this.onload();
    });
  }
}

type MockCtx = {
  translate: ReturnType<typeof vi.fn>;
  rotate: ReturnType<typeof vi.fn>;
  drawImage: ReturnType<typeof vi.fn>;
};

let mockCtx: MockCtx | null = {
  translate: vi.fn(),
  rotate: vi.fn(),
  drawImage: vi.fn(),
};

const mockToDataURL = vi.fn(() => "data:image/png;base64,rotated");

const mockCanvas = {
  width: 0,
  height: 0,
  getContext: vi.fn(() => mockCtx),
  toDataURL: mockToDataURL,
};

vi.stubGlobal("Image", MockImage);
vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
  if (tag === "canvas") return mockCanvas as unknown as HTMLCanvasElement;
  return document.createElement(tag);
});

import { rotateImageDataUrl } from "../rotate-image-data-url";

describe("rotateImageDataUrl", () => {
  beforeEach(() => {
    mockImgInstances.length = 0;
    mockCtx = {
      translate: vi.fn(),
      rotate: vi.fn(),
      drawImage: vi.fn(),
    };
    mockCanvas.width = 0;
    mockCanvas.height = 0;
    mockCanvas.getContext.mockReturnValue(mockCtx);
    mockToDataURL.mockReturnValue("data:image/png;base64,rotated");
  });

  it("rotates 90 degrees clockwise and swaps canvas dimensions", async () => {
    const promise = rotateImageDataUrl("data:image/jpeg;base64,abc", 90);
    await promise;
    // naturalWidth=300, naturalHeight=500 → canvas.width=500, canvas.height=300
    expect(mockCanvas.width).toBe(500);
    expect(mockCanvas.height).toBe(300);
    expect(mockCtx!.rotate).toHaveBeenCalledWith(Math.PI / 2);
  });

  it("rotates 180 degrees without swapping canvas dimensions", async () => {
    const promise = rotateImageDataUrl("data:image/jpeg;base64,abc", 180);
    await promise;
    expect(mockCanvas.width).toBe(300);
    expect(mockCanvas.height).toBe(500);
    expect(mockCtx!.rotate).toHaveBeenCalledWith(Math.PI);
  });

  it("rotates 270 degrees clockwise and swaps canvas dimensions", async () => {
    const promise = rotateImageDataUrl("data:image/jpeg;base64,abc", 270);
    await promise;
    expect(mockCanvas.width).toBe(500);
    expect(mockCanvas.height).toBe(300);
    expect(mockCtx!.rotate).toHaveBeenCalledWith((270 * Math.PI) / 180);
  });

  it("returns the new canvas data URL", async () => {
    const result = await rotateImageDataUrl("data:image/jpeg;base64,abc");
    expect(result).toBe("data:image/png;base64,rotated");
  });

  it("defaults to 90 degrees when no angle given", async () => {
    await rotateImageDataUrl("data:image/jpeg;base64,abc");
    expect(mockCtx!.rotate).toHaveBeenCalledWith(Math.PI / 2);
  });

  it("rejects when image decoding fails", async () => {
    // Override so onerror fires instead of onload
    const OrigImage = MockImage;
    class FailImage extends OrigImage {
      set src(value: string) {
        this._src = value;
        Promise.resolve().then(() => {
          if (this.onerror) this.onerror();
        });
      }
    }
    vi.stubGlobal("Image", FailImage);
    await expect(rotateImageDataUrl("bad-data-url")).rejects.toThrow(
      "Could not decode image for rotation"
    );
    vi.stubGlobal("Image", MockImage);
  });

  it("rejects when a 2d context is unavailable", async () => {
    mockCanvas.getContext.mockReturnValueOnce(null);
    await expect(rotateImageDataUrl("data:image/png;base64,abc")).rejects.toThrow(
      "Canvas 2D context is unavailable"
    );
  });
});
