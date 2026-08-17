"use client";

import React, { useEffect } from "react";
import type { IntakeDraft, IntakeAction } from "../types";
import { evaluateLocalReadiness, getImageFacts } from "../readiness";
import { useYouCamGarmentValidation } from "../useYouCamGarmentValidation";
import { PhotoEnhancePanel } from "../PhotoEnhancePanel";
import type { ClothesGarmentCategory } from "@/lib/youcam/types";
import styles from "./Step.module.css";

type Props = { draft: IntakeDraft; dispatch: React.Dispatch<IntakeAction> };

const CATEGORY_OPTIONS = [
  { value: "upper_body", label: "Upper body" },
  { value: "lower_body", label: "Lower body" },
  { value: "full_body", label: "Full body" },
] as const;

const CHECK_LABELS: Record<string, string> = {
  imagePresent: "Image received",
  supportedType: "File type accepted (JPEG / PNG / HEIC)",
  underSizeLimit: "File size under 10 MB",
  usableDimensions: "Usable image dimensions (≥ 512 px long edge)",
  categorySelected: "Garment category selected",
};

export function VtoPreparationStep({ draft, dispatch }: Props) {
  const category = draft.item.garmentCategory;
  const { state: vtoState, validate, reset: resetVto } = useYouCamGarmentValidation();

  useEffect(() => {
    if (!draft.photo) return;
    if (draft.readiness.status !== "unchecked") return;

    dispatch({ type: "SET_READINESS", readiness: { ...draft.readiness, status: "checking" } });
    getImageFacts(draft.photo).then((facts) => {
      const result = evaluateLocalReadiness({ image: facts, garmentCategory: category });
      dispatch({ type: "SET_READINESS", readiness: result });
    });
  }, [draft.photo, category]);

  // Reset VTO validation and enhance when the photo or category changes
  useEffect(() => {
    resetVto();
    dispatch({ type: "CLEAR_ENHANCED_IMAGE" });
  }, [draft.photo, category]);

  // Propagate ready status to item
  useEffect(() => {
    if (vtoState.phase === "ready") {
      dispatch({ type: "PATCH_ITEM", patch: { vtoReadiness: "ready" } });
    } else if (vtoState.phase === "retake" || vtoState.phase === "unavailable") {
      dispatch({ type: "PATCH_ITEM", patch: { vtoReadiness: "unchecked" } });
    }
  }, [vtoState.phase]);

  const checks = draft.readiness.checks;
  const localReady = draft.readiness.status === "ready";
  const vtoReady = vtoState.phase === "ready";
  const canValidate = localReady && (vtoState.phase === "idle" || vtoState.phase === "retake" || vtoState.phase === "unavailable");
  const isValidating = vtoState.phase === "submitting" || vtoState.phase === "processing";

  function handleValidate() {
    if (!draft.photo || !category) return;
    const garmentCategory = category as ClothesGarmentCategory;

    if (draft.referenceChoice === "enhanced" && draft.enhancedImageUrl) {
      // Convert data URL → Blob so the server route receives a plain file upload
      fetch(draft.enhancedImageUrl)
        .then((r) => r.blob())
        .then((blob) => validate({ referenceFile: blob, garmentCategory }))
        .catch(() => validate({ referenceFile: draft.photo!, garmentCategory }));
    } else {
      void validate({ referenceFile: draft.photo, garmentCategory });
    }
  }

  return (
    <div className={styles.step}>
      <h2 className={styles.stepTitle}>Prepare for Virtual Try-On</h2>

      <div className={styles.categoryRow}>
        <label className={styles.label}>Garment category</label>
        <div className={styles.radioGroup}>
          {CATEGORY_OPTIONS.map((opt) => (
            <label key={opt.value} className={styles.radioLabel}>
              <input
                type="radio"
                name="garmentCategory"
                value={opt.value}
                checked={category === opt.value}
                onChange={() => dispatch({ type: "SET_CATEGORY", category: opt.value })}
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      <ul className={styles.checkList}>
        {Object.entries(checks).map(([key, pass]) => (
          <li key={key} className={pass ? styles.checkPass : styles.checkFail}>
            {pass ? "✓" : "✗"} {CHECK_LABELS[key] ?? key}
          </li>
        ))}
      </ul>

      {draft.readiness.message && (
        <p className={styles.readinessMsg}>{draft.readiness.message}</p>
      )}

      {draft.readiness.status === "retake" && (
        <p className={styles.retakeMsg} role="alert">
          Please fix the issues above before continuing.
        </p>
      )}

      {/* Photo Enhance section — merchant-controlled, never automatic */}
      {localReady && draft.photo && (
        <div className={styles.vtoSection}>
          <p className={styles.vtoHint}>Optional: improve garment photo clarity before validation.</p>
          <PhotoEnhancePanel
            file={draft.photo}
            onSelectEnhanced={(url) => {
              dispatch({ type: "SET_ENHANCED_IMAGE", url });
              dispatch({ type: "SET_REFERENCE_CHOICE", choice: "enhanced" });
            }}
            onKeepOriginal={() => {
              dispatch({ type: "SET_REFERENCE_CHOICE", choice: "original" });
              dispatch({ type: "CLEAR_ENHANCED_IMAGE" });
            }}
          />
          {draft.referenceChoice === "enhanced" && draft.enhancedImageUrl && (
            <p className={styles.readinessMsg}>Using enhanced image for validation.</p>
          )}
        </div>
      )}

      {/* YouCam validation section */}
      {localReady && (
        <div className={styles.vtoSection}>
          {vtoState.phase === "idle" && (
            <>
              <p className={styles.vtoHint}>
                Test this garment with YouCam to confirm it works for customer try-on.
              </p>
              <button
                className={styles.vtoBtn}
                onClick={handleValidate}
              >
                Test with YouCam
              </button>
            </>
          )}

          {vtoState.phase === "submitting" && (
            <p className={styles.vtoStatus}>Uploading to YouCam…</p>
          )}

          {vtoState.phase === "processing" && (
            <p className={styles.vtoStatus}>Processing virtual try-on…</p>
          )}


          {vtoState.phase === "retake" && (
            <div className={styles.vtoRetake} role="alert">
              <p>{vtoState.message}</p>
              <button className={styles.vtoBtn} onClick={handleValidate}>
                Retry
              </button>
            </div>
          )}

          {vtoState.phase === "unavailable" && (
            <div className={styles.vtoUnavailable} role="status">
              <p>{vtoState.message}</p>
              <button className={styles.vtoBtn} onClick={handleValidate} disabled={isValidating}>
                Try again
              </button>
            </div>
          )}
        </div>
      )}

      <div className={styles.navRow}>
        <button className={styles.backBtn} onClick={() => dispatch({ type: "PREVIOUS_STEP" })}>
          Back
        </button>
        <button
          className={styles.nextBtn}
          disabled={!localReady}
          onClick={() => dispatch({ type: "NEXT_STEP" })}
        >
          Next
        </button>
      </div>
    </div>
  );
}
