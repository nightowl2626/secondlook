import type { ConsignmentItem, VtoProvider } from "@/types/inventory";
import type { VtoStatusResponse } from "@/lib/youcam/types";
import type { RackItemState } from "@/types/vto";

export type RackRunEvent =
  | { type: "TASK_CREATED"; itemId: string; taskId: string }
  | { type: "TASK_PROCESSING"; itemId: string }
  | { type: "TASK_SUCCESS"; itemId: string; resultUrl: string }
  | { type: "TASK_ERROR"; itemId: string; errorMessage: string }
  | { type: "TASK_SKIPPED"; itemId: string }
  | { type: "FINISH_RUN" };

export type CreateTaskFn = (input: {
  item: ConsignmentItem;
  shopperFile: File;
}) => Promise<{ taskId: string; provider: VtoProvider }>;

export type WaitForTerminalStatusFn = (
  taskId: string,
  provider: VtoProvider
) => Promise<VtoStatusResponse>;

export async function runRack(input: {
  itemIds: string[];
  shopperFile: File;
  getItem: (id: string) => ConsignmentItem | null;
  createTask: CreateTaskFn;
  waitForTerminalStatus: WaitForTerminalStatusFn;
  onEvent: (event: RackRunEvent) => void;
  existingResults?: Record<string, Pick<RackItemState, "status" | "resultUrl">>;
}): Promise<void> {
  const { itemIds, shopperFile, getItem, createTask, waitForTerminalStatus, onEvent, existingResults = {} } = input;

  for (const itemId of itemIds) {
    if (existingResults[itemId]?.status === "success") {
      onEvent({ type: "TASK_SKIPPED", itemId });
      continue;
    }

    const item = getItem(itemId);
    if (!item) {
      onEvent({ type: "TASK_ERROR", itemId, errorMessage: `Item not found: ${itemId}` });
      continue;
    }

    let taskId: string;
    let provider: VtoProvider;
    try {
      const result = await createTask({ item, shopperFile });
      taskId = result.taskId;
      provider = result.provider;
      onEvent({ type: "TASK_CREATED", itemId, taskId });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Task creation failed";
      onEvent({ type: "TASK_ERROR", itemId, errorMessage: msg });
      continue;
    }

    try {
      const status = await waitForTerminalStatus(taskId, provider);
      if (status.status === "success") {
        onEvent({ type: "TASK_SUCCESS", itemId, resultUrl: status.resultUrl });
      } else if (status.status === "error") {
        onEvent({ type: "TASK_ERROR", itemId, errorMessage: status.message });
      } else {
        onEvent({ type: "TASK_ERROR", itemId, errorMessage: "Timed out waiting for result" });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Status check failed";
      onEvent({ type: "TASK_ERROR", itemId, errorMessage: msg });
    }
  }

  onEvent({ type: "FINISH_RUN" });
}
