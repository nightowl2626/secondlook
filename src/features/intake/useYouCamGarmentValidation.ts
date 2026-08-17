"use client";

import { useCallback, useRef, useState } from "react";
import { createClothesVtoFromFiles, getVtoStatus } from "@/lib/vto/browser-client";
import type { ClothesGarmentCategory } from "@/lib/youcam/types";
import { CANONICAL_SHOPPER } from "@/data/demo-person";
import { classifyValidationStatus } from "./youcam-validation";
import { POLL_INTERVAL_MS, POLL_TIMEOUT_MS } from "@/features/vto/useVtoTask";

export type GarmentValidationState =
  | { phase: "idle" }
  | { phase: "submitting" }
  | { phase: "processing"; taskId: string }
  | { phase: "ready"; taskId: string; resultUrl: string }
  | { phase: "retake"; taskId?: string; code?: string; message: string }
  | { phase: "unavailable"; taskId?: string; code?: string; message: string };

export function useYouCamGarmentValidation(): {
  state: GarmentValidationState;
  validate(input: {
    referenceFile: File | Blob;
    garmentCategory: ClothesGarmentCategory;
  }): Promise<void>;
  reset(): void;
} {
  const [state, setState] = useState<GarmentValidationState>({ phase: "idle" });
  const activeRef = useRef(false);

  const validate = useCallback(
    async (input: {
      referenceFile: File | Blob;
      garmentCategory: ClothesGarmentCategory;
    }) => {
      if (activeRef.current) return;
      activeRef.current = true;
      setState({ phase: "submitting" });

      try {
        const canonicalRes = await fetch(CANONICAL_SHOPPER.imagePath);
        if (!canonicalRes.ok) {
          throw new Error(`Canonical shopper fetch failed (${canonicalRes.status})`);
        }
        const canonicalBlob = await canonicalRes.blob();
        const canonicalFile = new File([canonicalBlob], "canonical-shopper.jpg", {
          type: canonicalBlob.type || "image/jpeg",
        });

        const { taskId } = await createClothesVtoFromFiles({
          sourceFile: canonicalFile,
          referenceFile: input.referenceFile,
          garmentCategory: input.garmentCategory,
        });

        setState({ phase: "processing", taskId });

        const deadline = Date.now() + POLL_TIMEOUT_MS;
        while (true) {
          await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));

          if (!activeRef.current) return; // reset() was called

          const statusResponse = await getVtoStatus(taskId);
          const outcome = classifyValidationStatus(statusResponse);

          if (outcome.status === "processing") {
            if (Date.now() + POLL_INTERVAL_MS >= deadline) {
              setState({ phase: "unavailable", taskId, message: "Validation timed out. Try again later." });
              return;
            }
            continue;
          }

          if (outcome.status === "ready") {
            setState({ phase: "ready", taskId, resultUrl: outcome.resultUrl });
          } else if (outcome.status === "retake") {
            setState({ phase: "retake", taskId, code: outcome.code, message: outcome.message });
          } else {
            setState({ phase: "unavailable", taskId, code: outcome.code, message: outcome.message });
          }
          return;
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Validation failed. Try again later.";
        setState({ phase: "unavailable", message });
      } finally {
        activeRef.current = false;
      }
    },
    []
  );

  const reset = useCallback(() => {
    activeRef.current = false;
    setState({ phase: "idle" });
  }, []);

  return { state, validate, reset };
}
