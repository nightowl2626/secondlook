import type { VtoStatusResponse } from "./types";

export function normalizeYouCamTaskResponse(raw: unknown): VtoStatusResponse {
  try {
    const obj = raw as Record<string, unknown>;
    const data = obj?.data as Record<string, unknown> | undefined;

    if (!data || typeof data.task_status !== "string") {
      return { status: "error", message: "Unexpected response from YouCam" };
    }

    const taskStatus = data.task_status;

    if (taskStatus === "success") {
      const results = data.results as Record<string, unknown> | undefined;
      const url = results?.url;
      if (typeof url !== "string" || !url) {
        return {
          status: "error",
          message: "YouCam returned success but no result URL",
        };
      }
      return { status: "success", resultUrl: url };
    }

    if (taskStatus === "error" || taskStatus === "failed") {
      return {
        status: "error",
        code: typeof data.error === "string" ? data.error : undefined,
        message:
          typeof data.error_message === "string"
            ? data.error_message
            : "Virtual try-on failed",
      };
    }

    // running, pending, queued, or any other in-progress state
    return { status: "processing" };
  } catch {
    return { status: "error", message: "Failed to parse YouCam response" };
  }
}
