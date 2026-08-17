"use client";

import { useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useRack } from "./useRack";
import { useShopperSession } from "@/features/shopper/useShopperSession";
import { RackSelection } from "./RackSelection";
import { createVtoForItem, getVtoStatusForProvider } from "@/lib/vto/create-vto-for-item";
import type { VtoProvider } from "@/types/inventory";
import { runRack } from "./run-rack";
import type { RackRunEvent } from "./run-rack";
import { getDemoItem } from "@/lib/items/repository";
import { POLL_INTERVAL_MS, POLL_TIMEOUT_MS } from "@/features/vto/useVtoTask";

async function waitForTerminalStatus(
  taskId: string,
  provider: VtoProvider
): Promise<import("@/lib/youcam/types").VtoStatusResponse> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const status = await getVtoStatusForProvider({ provider, taskId });
    if (status.status === "success" || status.status === "error") return status;
  }
  return { status: "error", message: "Timed out waiting for result" };
}

export function RackRunner() {
  const { state, dispatch } = useRack();
  const { photo } = useShopperSession();
  const router = useRouter();
  const runningRef = useRef(false);

  const handleRun = useCallback(async () => {
    if (runningRef.current || !photo) return;
    runningRef.current = true;
    dispatch({ type: "START_RUN" });

    const existingResults = Object.fromEntries(
      Object.entries(state.byItemId)
        .filter(([, v]) => v.status === "success")
        .map(([k, v]) => [k, { status: v.status, resultUrl: v.resultUrl }])
    );

    let anySuccess = Object.values(existingResults).some((v) => v.status === "success");

    const onEvent = (event: RackRunEvent) => {
      switch (event.type) {
        case "TASK_CREATED":
          dispatch({ type: "TASK_CREATED", itemId: event.itemId, taskId: event.taskId });
          break;
        case "TASK_PROCESSING":
          dispatch({ type: "TASK_PROCESSING", itemId: event.itemId });
          break;
        case "TASK_SUCCESS":
          anySuccess = true;
          dispatch({ type: "TASK_SUCCESS", itemId: event.itemId, resultUrl: event.resultUrl });
          break;
        case "TASK_ERROR":
          dispatch({ type: "TASK_ERROR", itemId: event.itemId, errorMessage: event.errorMessage });
          break;
        case "FINISH_RUN":
          dispatch({ type: "FINISH_RUN" });
          runningRef.current = false;
          if (anySuccess) router.push("/shopper/rack/results");
          break;
      }
    };

    await runRack({
      itemIds: state.itemIds,
      shopperFile: photo.file,
      getItem: getDemoItem,
      createTask: createVtoForItem,
      waitForTerminalStatus,
      onEvent,
      existingResults,
    });
  }, [state, photo, dispatch, router]);

  return (
    <RackSelection onRun={handleRun} running={state.running} />
  );
}
