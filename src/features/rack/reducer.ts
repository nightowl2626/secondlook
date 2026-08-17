import type { RackState, RackItemState } from "@/types/vto";

export type RackAction =
  | { type: "ADD_ITEM"; itemId: string }
  | { type: "REMOVE_ITEM"; itemId: string }
  | { type: "START_RUN" }
  | { type: "TASK_CREATED"; itemId: string; taskId: string }
  | { type: "TASK_PROCESSING"; itemId: string }
  | { type: "TASK_SUCCESS"; itemId: string; resultUrl: string }
  | { type: "TASK_ERROR"; itemId: string; errorMessage: string; errorCode?: string }
  | { type: "SET_DECISION"; itemId: string; decision: "fitting-room" | "skip" }
  | { type: "RETRY_ITEM"; itemId: string }
  | { type: "FINISH_RUN" }
  | { type: "CLEAR_RACK" };

export function makeInitialRackState(): RackState {
  return { itemIds: [], byItemId: {}, running: false };
}

function patchItem(
  state: RackState,
  itemId: string,
  patch: Partial<RackItemState>
): RackState {
  const existing = state.byItemId[itemId];
  if (!existing) return state;
  return {
    ...state,
    byItemId: { ...state.byItemId, [itemId]: { ...existing, ...patch } },
  };
}

export function rackReducer(state: RackState, action: RackAction): RackState {
  switch (action.type) {
    case "ADD_ITEM": {
      if (state.byItemId[action.itemId]) return state;
      const item: RackItemState = { itemId: action.itemId, status: "queued" };
      return {
        ...state,
        itemIds: [...state.itemIds, action.itemId],
        byItemId: { ...state.byItemId, [action.itemId]: item },
      };
    }

    case "REMOVE_ITEM": {
      const { [action.itemId]: _, ...rest } = state.byItemId;
      return {
        ...state,
        itemIds: state.itemIds.filter((id) => id !== action.itemId),
        byItemId: rest,
      };
    }

    case "START_RUN":
      return { ...state, running: true };

    case "TASK_CREATED":
      return patchItem(state, action.itemId, { taskId: action.taskId, status: "submitting" });

    case "TASK_PROCESSING":
      return patchItem(state, action.itemId, { status: "processing" });

    case "TASK_SUCCESS":
      return patchItem(state, action.itemId, {
        status: "success",
        resultUrl: action.resultUrl,
        errorMessage: undefined,
        errorCode: undefined,
      });

    case "TASK_ERROR":
      return patchItem(state, action.itemId, {
        status: "error",
        errorMessage: action.errorMessage,
        errorCode: action.errorCode,
      });

    case "SET_DECISION":
      return patchItem(state, action.itemId, { decision: action.decision });

    case "RETRY_ITEM":
      return patchItem(state, action.itemId, {
        status: "queued",
        taskId: undefined,
        resultUrl: undefined,
        errorMessage: undefined,
        errorCode: undefined,
      });

    case "FINISH_RUN":
      return { ...state, running: false };

    case "CLEAR_RACK":
      return makeInitialRackState();

    default:
      return state;
  }
}
