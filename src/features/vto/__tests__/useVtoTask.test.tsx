import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/vto/create-vto-for-item", () => ({
  createVtoForItem: vi.fn(),
  getVtoStatusForProvider: vi.fn(),
}));

import { createVtoForItem, getVtoStatusForProvider } from "@/lib/vto/create-vto-for-item";
import { useVtoTask } from "../useVtoTask";
import type { ConsignmentItem } from "@/types/inventory";

const mockedCreate = vi.mocked(createVtoForItem);
const mockedStatus = vi.mocked(getVtoStatusForProvider);

const ITEM: ConsignmentItem = {
  id: "coat-1", qrId: "qr-1", brand: "B", name: "Coat", category: "coat",
  labelSize: "M", vtoReferenceImage: "/coat.jpg", vtoProvider: "youcam-clothes-v3",
  garmentCategory: "upper_body", vtoReadiness: "ready",
  sellingPrice: 50, currency: "CHF", status: "in-stock",
};

const sampleInput = {
  item: ITEM,
  shopperFile: new File(["x"], "me.jpg", { type: "image/jpeg" }),
};

describe("useVtoTask", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockedCreate.mockClear();
    mockedStatus.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("initial state is idle", () => {
    const { result } = renderHook(() => useVtoTask());
    expect(result.current.state.phase).toBe("idle");
  });

  it("start transitions to submitting then processing", async () => {
    mockedCreate.mockResolvedValue({ taskId: "task-1", provider: "youcam-clothes-v3" });
    mockedStatus.mockResolvedValue({ status: "processing" });

    const { result } = renderHook(() => useVtoTask());

    await act(async () => {
      result.current.start(sampleInput);
    });

    expect(result.current.state.phase).toBe("processing");
    expect(mockedCreate).toHaveBeenCalledOnce();
  });

  it("success stops polling", async () => {
    mockedCreate.mockResolvedValue({ taskId: "task-2", provider: "youcam-clothes-v3" });
    mockedStatus
      .mockResolvedValueOnce({ status: "processing" })
      .mockResolvedValueOnce({ status: "success", resultUrl: "https://cdn.example.com/out.jpg" });

    const { result } = renderHook(() => useVtoTask());

    await act(async () => {
      result.current.start(sampleInput);
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4500);
    });

    expect(result.current.state.phase).toBe("success");
    if (result.current.state.phase === "success") {
      expect(result.current.state.resultUrl).toBe("https://cdn.example.com/out.jpg");
    }

    const countBefore = mockedStatus.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(mockedStatus.mock.calls.length).toBe(countBefore);
  });

  it("error stops polling", async () => {
    mockedCreate.mockResolvedValue({ taskId: "task-3", provider: "youcam-clothes-v3" });
    mockedStatus.mockResolvedValue({ status: "error", message: "Something went wrong" });

    const { result } = renderHook(() => useVtoTask());

    await act(async () => {
      result.current.start(sampleInput);
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(result.current.state.phase).toBe("error");
    const countBefore = mockedStatus.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(mockedStatus.mock.calls.length).toBe(countBefore);
  });

  it("timeout stops after configured bound without infinite polling", async () => {
    mockedCreate.mockResolvedValue({ taskId: "task-4", provider: "youcam-clothes-v3" });
    mockedStatus.mockResolvedValue({ status: "processing" });

    const { result } = renderHook(() => useVtoTask());

    await act(async () => {
      result.current.start(sampleInput);
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(125_000);
    });

    expect(result.current.state.phase).toBe("timeout");
    const countAfterTimeout = mockedStatus.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(mockedStatus.mock.calls.length).toBe(countAfterTimeout);
  });

  it("calling start twice while active does not create duplicate tasks", async () => {
    let resolveCreate!: (v: { taskId: string; provider: "youcam-clothes-v3" }) => void;
    mockedCreate.mockReturnValue(
      new Promise((res) => { resolveCreate = res; })
    );

    const { result } = renderHook(() => useVtoTask());

    act(() => { result.current.start(sampleInput); });
    act(() => { result.current.start(sampleInput); });

    await act(async () => {
      resolveCreate({ taskId: "only-one", provider: "youcam-clothes-v3" });
    });

    expect(mockedCreate).toHaveBeenCalledOnce();
  });

  it("reset returns to idle", async () => {
    mockedCreate.mockResolvedValue({ taskId: "task-5", provider: "youcam-clothes-v3" });
    mockedStatus.mockResolvedValue({ status: "processing" });

    const { result } = renderHook(() => useVtoTask());

    await act(async () => {
      result.current.start(sampleInput);
    });

    act(() => { result.current.reset(); });
    expect(result.current.state.phase).toBe("idle");
  });
});
