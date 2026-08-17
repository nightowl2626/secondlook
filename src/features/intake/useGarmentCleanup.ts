import { useState, useCallback, useRef } from "react";
import { requestGarmentCleanup } from "@/lib/garment-cleanup/browser-client";

type CleanupStatus = "idle" | "submitting" | "success" | "error";

type GarmentCleanupState = {
  status: CleanupStatus;
  dataUrl?: string;
  error?: string;
};

export type UseGarmentCleanupReturn = GarmentCleanupState & {
  cleanup: (imageFile: File) => Promise<void>;
  reset: () => void;
};

export function useGarmentCleanup(): UseGarmentCleanupReturn {
  const [state, setState] = useState<GarmentCleanupState>({ status: "idle" });
  const activeRef = useRef(false);

  const cleanup = useCallback(async (imageFile: File) => {
    if (activeRef.current) return;
    activeRef.current = true;
    setState({ status: "submitting" });

    try {
      const { dataUrl } = await requestGarmentCleanup({ imageFile });
      setState({ status: "success", dataUrl });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Garment cleanup failed";
      setState({ status: "error", error: message });
      throw err;
    } finally {
      activeRef.current = false;
    }
  }, []);

  const reset = useCallback(() => {
    activeRef.current = false;
    setState({ status: "idle" });
  }, []);

  return { ...state, cleanup, reset };
}
