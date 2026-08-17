import { describe, it, expect, vi } from "vitest";
import { runRack } from "../run-rack";
import type { RackRunEvent } from "../run-rack";
import type { VtoStatusResponse } from "@/lib/youcam/types";
import type { ConsignmentItem } from "@/types/inventory";

const ITEM_A: ConsignmentItem = {
  id: "a", qrId: "QR-A", brand: "B", name: "A", category: "coat", labelSize: "M",
  vtoReferenceImage: "/a.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body",
  vtoReadiness: "ready", sellingPrice: 50, currency: "CHF", status: "in-stock",
};
const ITEM_B: ConsignmentItem = {
  id: "b", qrId: "QR-B", brand: "B", name: "B", category: "coat", labelSize: "S",
  vtoReferenceImage: "/b.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body",
  vtoReadiness: "ready", sellingPrice: 60, currency: "CHF", status: "in-stock",
};
const ITEM_C: ConsignmentItem = {
  id: "c", qrId: "QR-C", brand: "B", name: "C", category: "coat", labelSize: "L",
  vtoReferenceImage: "/c.jpg", vtoProvider: "youcam-clothes-v3", garmentCategory: "upper_body",
  vtoReadiness: "ready", sellingPrice: 70, currency: "CHF", status: "in-stock",
};

const SHOPPER_FILE = new File(["x"], "me.jpg", { type: "image/jpeg" });

function makeGetItem(...items: ConsignmentItem[]) {
  return (id: string) => items.find((i) => i.id === id) ?? null;
}

function collectEvents(events: RackRunEvent[]) {
  return (e: RackRunEvent) => events.push(e);
}

describe("runRack", () => {
  it("A succeeds, B errors, C succeeds — execution continues after B", async () => {
    const events: RackRunEvent[] = [];
    const createTask = vi.fn()
      .mockResolvedValueOnce({ taskId: "t-a", provider: "youcam-clothes-v3" })
      .mockResolvedValueOnce({ taskId: "t-b", provider: "youcam-clothes-v3" })
      .mockResolvedValueOnce({ taskId: "t-c", provider: "youcam-clothes-v3" });

    const waitForTerminalStatus = vi.fn()
      .mockResolvedValueOnce({ status: "success", resultUrl: "https://cdn/a.jpg" } satisfies VtoStatusResponse)
      .mockResolvedValueOnce({ status: "error", message: "processing failed" } satisfies VtoStatusResponse)
      .mockResolvedValueOnce({ status: "success", resultUrl: "https://cdn/c.jpg" } satisfies VtoStatusResponse);

    await runRack({
      itemIds: ["a", "b", "c"],
      shopperFile: SHOPPER_FILE,
      getItem: makeGetItem(ITEM_A, ITEM_B, ITEM_C),
      createTask,
      waitForTerminalStatus,
      onEvent: collectEvents(events),
    });

    const successEvents = events.filter((e) => e.type === "TASK_SUCCESS");
    const errorEvents = events.filter((e) => e.type === "TASK_ERROR");
    expect(successEvents).toHaveLength(2);
    expect(errorEvents).toHaveLength(1);
    expect(successEvents.map((e) => e.itemId)).toContain("a");
    expect(successEvents.map((e) => e.itemId)).toContain("c");
    expect(errorEvents[0].itemId).toBe("b");
  });

  it("items with existing success are skipped", async () => {
    const events: RackRunEvent[] = [];
    const createTask = vi.fn().mockResolvedValue({ taskId: "t-b", provider: "youcam-clothes-v3" });
    const waitForTerminalStatus = vi.fn().mockResolvedValue({ status: "success", resultUrl: "https://cdn/b.jpg" });

    await runRack({
      itemIds: ["a", "b"],
      shopperFile: SHOPPER_FILE,
      getItem: makeGetItem(ITEM_A, ITEM_B),
      createTask,
      waitForTerminalStatus,
      onEvent: collectEvents(events),
      existingResults: { "a": { status: "success", resultUrl: "https://cdn/a.jpg" } },
    });

    // createTask called only for b, not a
    expect(createTask).toHaveBeenCalledTimes(1);
    const skippedEvents = events.filter((e) => e.type === "TASK_SKIPPED");
    expect(skippedEvents[0]?.itemId).toBe("a");
  });

  it("unknown fixture ID becomes per-item error without aborting others", async () => {
    const events: RackRunEvent[] = [];
    const createTask = vi.fn().mockResolvedValue({ taskId: "t-b", provider: "youcam-clothes-v3" });
    const waitForTerminalStatus = vi.fn().mockResolvedValue({ status: "success", resultUrl: "https://cdn/b.jpg" });

    await runRack({
      itemIds: ["unknown", "b"],
      shopperFile: SHOPPER_FILE,
      getItem: makeGetItem(ITEM_B),
      createTask,
      waitForTerminalStatus,
      onEvent: collectEvents(events),
    });

    const errorEvents = events.filter((e) => e.type === "TASK_ERROR");
    const successEvents = events.filter((e) => e.type === "TASK_SUCCESS");
    expect(errorEvents[0]?.itemId).toBe("unknown");
    expect(successEvents[0]?.itemId).toBe("b");
  });

  it("createTask failure for one item continues to next", async () => {
    const events: RackRunEvent[] = [];
    const createTask = vi.fn()
      .mockRejectedValueOnce(new Error("network error"))
      .mockResolvedValueOnce({ taskId: "t-b", provider: "youcam-clothes-v3" });
    const waitForTerminalStatus = vi.fn().mockResolvedValue({ status: "success", resultUrl: "https://cdn/b.jpg" });

    await runRack({
      itemIds: ["a", "b"],
      shopperFile: SHOPPER_FILE,
      getItem: makeGetItem(ITEM_A, ITEM_B),
      createTask,
      waitForTerminalStatus,
      onEvent: collectEvents(events),
    });

    const errorEvents = events.filter((e) => e.type === "TASK_ERROR");
    const successEvents = events.filter((e) => e.type === "TASK_SUCCESS");
    expect(errorEvents[0]?.itemId).toBe("a");
    expect(successEvents[0]?.itemId).toBe("b");
  });

  it("B create is NOT called before A reaches terminal state (sequential)", async () => {
    const callOrder: string[] = [];
    const createTask = vi.fn(async ({ item }: { item: ConsignmentItem; shopperFile: File }) => {
      callOrder.push(`create:${item.vtoReferenceImage}`);
      return { taskId: `task-${item.vtoReferenceImage}`, provider: "youcam-clothes-v3" as const };
    });
    const waitForTerminalStatus = vi.fn(async (taskId: string) => {
      callOrder.push(`wait:${taskId}`);
      return { status: "success" as const, resultUrl: `https://cdn/${taskId}.jpg` };
    });

    await runRack({
      itemIds: ["a", "b"],
      shopperFile: SHOPPER_FILE,
      getItem: makeGetItem(ITEM_A, ITEM_B),
      createTask,
      waitForTerminalStatus,
      onEvent: vi.fn(),
    });

    // a's wait must come before b's create
    const aWaitIdx = callOrder.indexOf("wait:task-/a.jpg");
    const bCreateIdx = callOrder.indexOf("create:/b.jpg");
    expect(aWaitIdx).toBeLessThan(bCreateIdx);
  });

  it("emits FINISH_RUN event when all items complete", async () => {
    const events: RackRunEvent[] = [];
    await runRack({
      itemIds: ["a"],
      shopperFile: SHOPPER_FILE,
      getItem: makeGetItem(ITEM_A),
      createTask: vi.fn().mockResolvedValue({ taskId: "t-a", provider: "youcam-clothes-v3" }),
      waitForTerminalStatus: vi.fn().mockResolvedValue({ status: "success", resultUrl: "https://cdn/a.jpg" }),
      onEvent: collectEvents(events),
    });
    expect(events.some((e) => e.type === "FINISH_RUN")).toBe(true);
  });
});
