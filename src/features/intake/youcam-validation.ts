import type { VtoStatusResponse } from "@/lib/youcam/types";

export type YouCamValidationOutcome =
  | { status: "ready"; resultUrl: string; message: string }
  | { status: "retake"; code: string; message: string }
  | { status: "unavailable"; code?: string; message: string };

// Codes that indicate the merchant's garment reference is the problem
const RETAKE_CODES = new Set([
  "error_invalid_ref",
  "error_apply_region_mismatch",
  "error_below_min_image_size",
  "exceed_max_filesize",
]);

// Codes that indicate a canonical source or service issue — not the merchant garment
const UNAVAILABLE_CODES = new Set([
  "error_pose",
  "error_invalid_src",
  "error_download_image",
  "unknown_internal_error",
]);

const RETAKE_MESSAGES: Record<string, string> = {
  error_invalid_ref: "Photograph the complete garment clearly from the front.",
  error_apply_region_mismatch:
    "Choose the correct garment category and make sure the full intended garment area is visible.",
  error_below_min_image_size: "Use a larger, clearer garment image.",
  exceed_max_filesize: "The garment image is too large. Use a smaller file (under 10 MB).",
};

export function classifyValidationStatus(
  status: VtoStatusResponse
): YouCamValidationOutcome | { status: "processing" } {
  if (status.status === "processing") {
    return { status: "processing" };
  }

  if (status.status === "success") {
    return {
      status: "ready",
      resultUrl: status.resultUrl,
      message: "Tested with YouCam and ready for customer try-on.",
    };
  }

  // error branch
  const code = status.code ?? "";

  if (code && RETAKE_CODES.has(code)) {
    return {
      status: "retake",
      code,
      message: RETAKE_MESSAGES[code] ?? "Retake the garment photo and try again.",
    };
  }

  // Everything else (unavailable codes, unknown codes, no code) → unavailable
  return {
    status: "unavailable",
    code: code || undefined,
    message:
      "Validation temporarily unavailable. Your garment was not marked invalid. Try again later.",
  };
}
