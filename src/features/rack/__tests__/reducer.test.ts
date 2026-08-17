import { describe, it, expect } from "vitest";
import { rackReducer, makeInitialRackState } from "../reducer";

describe("rackReducer", () => {
  it("initial state has no items and is not running", () => {
    const s = makeInitialRackState();
    expect(s.itemIds).toHaveLength(0);
    expect(s.running).toBe(false);
  });

  it("ADD_ITEM adds item with queued status", () => {
    const s = rackReducer(makeInitialRackState(), { type: "ADD_ITEM", itemId: "a" });
    expect(s.itemIds).toContain("a");
    expect(s.byItemId["a"].status).toBe("queued");
  });

  it("ADD_ITEM is idempotent — adding same ID twice leaves count at 1", () => {
    let s = rackReducer(makeInitialRackState(), { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "a" });
    expect(s.itemIds.filter((id) => id === "a")).toHaveLength(1);
  });

  it("REMOVE_ITEM removes the item from itemIds and byItemId", () => {
    let s = rackReducer(makeInitialRackState(), { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "b" });
    s = rackReducer(s, { type: "REMOVE_ITEM", itemId: "a" });
    expect(s.itemIds).not.toContain("a");
    expect(s.byItemId["a"]).toBeUndefined();
    expect(s.itemIds).toContain("b");
    expect(s.byItemId["b"]).toBeDefined();
  });

  it("START_RUN sets running=true", () => {
    const s = rackReducer(makeInitialRackState(), { type: "START_RUN" });
    expect(s.running).toBe(true);
  });

  it("TASK_CREATED sets taskId and status=submitting", () => {
    let s = rackReducer(makeInitialRackState(), { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "TASK_CREATED", itemId: "a", taskId: "task-1" });
    expect(s.byItemId["a"].taskId).toBe("task-1");
    expect(s.byItemId["a"].status).toBe("submitting");
  });

  it("TASK_PROCESSING sets status=processing", () => {
    let s = rackReducer(makeInitialRackState(), { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "TASK_CREATED", itemId: "a", taskId: "task-1" });
    s = rackReducer(s, { type: "TASK_PROCESSING", itemId: "a" });
    expect(s.byItemId["a"].status).toBe("processing");
  });

  it("TASK_SUCCESS for A preserves B — failure isolation", () => {
    let s = makeInitialRackState();
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "b" });
    s = rackReducer(s, { type: "TASK_CREATED", itemId: "a", taskId: "t-a" });
    s = rackReducer(s, { type: "TASK_SUCCESS", itemId: "a", resultUrl: "https://example.com/a.jpg" });
    expect(s.byItemId["a"].status).toBe("success");
    expect(s.byItemId["a"].resultUrl).toBe("https://example.com/a.jpg");
    // B unchanged
    expect(s.byItemId["b"].status).toBe("queued");
  });

  it("TASK_ERROR for B preserves A success URL — failure isolation", () => {
    let s = makeInitialRackState();
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "b" });
    s = rackReducer(s, { type: "TASK_SUCCESS", itemId: "a", resultUrl: "https://example.com/a.jpg" });
    s = rackReducer(s, { type: "TASK_ERROR", itemId: "b", errorMessage: "timeout" });
    // A still has its result
    expect(s.byItemId["a"].status).toBe("success");
    expect(s.byItemId["a"].resultUrl).toBe("https://example.com/a.jpg");
    expect(s.byItemId["b"].status).toBe("error");
  });

  it("RETRY_ITEM resets only that item to queued", () => {
    let s = makeInitialRackState();
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "b" });
    s = rackReducer(s, { type: "TASK_SUCCESS", itemId: "a", resultUrl: "https://example.com/a.jpg" });
    s = rackReducer(s, { type: "TASK_ERROR", itemId: "b", errorMessage: "failed" });
    s = rackReducer(s, { type: "RETRY_ITEM", itemId: "b" });
    expect(s.byItemId["b"].status).toBe("queued");
    expect(s.byItemId["b"].taskId).toBeUndefined();
    expect(s.byItemId["b"].errorMessage).toBeUndefined();
    // A unaffected
    expect(s.byItemId["a"].status).toBe("success");
    expect(s.byItemId["a"].resultUrl).toBe("https://example.com/a.jpg");
  });

  it("SET_DECISION does not change result status", () => {
    let s = makeInitialRackState();
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "TASK_SUCCESS", itemId: "a", resultUrl: "https://example.com/a.jpg" });
    s = rackReducer(s, { type: "SET_DECISION", itemId: "a", decision: "fitting-room" });
    expect(s.byItemId["a"].decision).toBe("fitting-room");
    expect(s.byItemId["a"].status).toBe("success");
  });

  it("FINISH_RUN sets running=false without clearing results", () => {
    let s = makeInitialRackState();
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "START_RUN" });
    s = rackReducer(s, { type: "TASK_SUCCESS", itemId: "a", resultUrl: "https://example.com/a.jpg" });
    s = rackReducer(s, { type: "FINISH_RUN" });
    expect(s.running).toBe(false);
    expect(s.byItemId["a"].status).toBe("success");
    expect(s.byItemId["a"].resultUrl).toBe("https://example.com/a.jpg");
  });

  it("CLEAR_RACK removes everything and resets running", () => {
    let s = makeInitialRackState();
    s = rackReducer(s, { type: "ADD_ITEM", itemId: "a" });
    s = rackReducer(s, { type: "START_RUN" });
    s = rackReducer(s, { type: "CLEAR_RACK" });
    expect(s.itemIds).toHaveLength(0);
    expect(Object.keys(s.byItemId)).toHaveLength(0);
    expect(s.running).toBe(false);
  });
});
