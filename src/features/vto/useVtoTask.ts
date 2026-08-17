"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createVtoForItem, getVtoStatusForProvider } from "@/lib/vto/create-vto-for-item";
import type { ConsignmentItem, VtoProvider } from "@/types/inventory";

export type VtoUiState =
  | { phase: "idle" }
  | { phase: "submitting" }
  | { phase: "processing"; taskId: string; provider: VtoProvider }
  | { phase: "success"; taskId: string; resultUrl: string }
  | { phase: "error"; taskId?: string; message: string; code?: string }
  | { phase: "timeout"; taskId: string };

export const POLL_INTERVAL_MS = 2_000;
export const POLL_TIMEOUT_MS = 120_000;

export function useVtoTask() {
  const [state, setState] = useState<VtoUiState>({ phase: "idle" });
  const activeRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearTimer() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      activeRef.current = false;
      clearTimer();
    };
  }, []);

  const start = useCallback(async (input: { item: ConsignmentItem; shopperFile: File; referenceBlob?: Blob }) => {
    if (activeRef.current) return;
    clearTimer();
    activeRef.current = true;
    setState({ phase: "submitting" });

    let taskId: string;
    let provider: VtoProvider;
    try {
      const result = await createVtoForItem(input);
      taskId = result.taskId;
      provider = result.provider;
    } catch (err) {
      if (!activeRef.current) return;
      activeRef.current = false;
      setState({
        phase: "error",
        message: err instanceof Error ? err.message : "The virtual try-on request failed.",
      });
      return;
    }

    if (!activeRef.current) return;
    setState({ phase: "processing", taskId, provider });

    let elapsed = 0;
    function schedulePoll() {
      timerRef.current = setTimeout(async () => {
        try {
          const status = await getVtoStatusForProvider({ provider, taskId });
          if (!activeRef.current) return;

          if (status.status === "success") {
            activeRef.current = false;
            setState({ phase: "success", taskId, resultUrl: status.resultUrl });
          } else if (status.status === "error") {
            activeRef.current = false;
            setState({ phase: "error", taskId, message: status.message, code: status.code });
          } else if (elapsed + POLL_INTERVAL_MS >= POLL_TIMEOUT_MS) {
            activeRef.current = false;
            setState({ phase: "timeout", taskId });
          } else {
            elapsed += POLL_INTERVAL_MS;
            schedulePoll();
          }
        } catch {
          if (!activeRef.current) return;
          activeRef.current = false;
          setState({
            phase: "error",
            taskId,
            message: "Could not reach the server. Please try again.",
          });
        }
      }, POLL_INTERVAL_MS);
    }
    schedulePoll();
  }, []);

  const retry = useCallback(
    async (input?: { item: ConsignmentItem; shopperFile: File; referenceBlob?: Blob }) => {
      if (input) await start(input);
    },
    [start]
  );

  const reset = useCallback(() => {
    activeRef.current = false;
    clearTimer();
    setState({ phase: "idle" });
  }, []);

  return { state, start, retry, reset };
}
