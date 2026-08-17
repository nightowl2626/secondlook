"use client";

import React, { useRef } from "react";
import type { IntakeDraft, IntakeAction } from "../types";
import styles from "./Step.module.css";

type Props = { draft: IntakeDraft; dispatch: React.Dispatch<IntakeAction> };

export function GarmentPhotoStep({ draft, dispatch }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    dispatch({ type: "SET_PHOTO", file, previewUrl });
  }

  function handleRemove() {
    if (draft.photoPreviewUrl) URL.revokeObjectURL(draft.photoPreviewUrl);
    dispatch({ type: "REMOVE_PHOTO" });
  }

  return (
    <div className={styles.step}>
      <h2 className={styles.stepTitle}>Garment photo</h2>
      <ul className={styles.guidance}>
        <li>Photograph one garment from the front.</li>
        <li>Keep the whole piece visible.</li>
        <li>Use even light and a simple background.</li>
        <li>Avoid hangers or objects covering the garment when possible.</li>
      </ul>
      <p className={styles.note}>
        This exact photo becomes the customer&apos;s VTO garment reference.
      </p>

      <label className={styles.uploadArea}>
        {draft.photoPreviewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={draft.photoPreviewUrl} alt="Garment preview" className={styles.preview} />
        ) : (
          <span className={styles.uploadPrompt}>Tap to upload a garment photo</span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/heic,image/heif"
          className={styles.hiddenInput}
          onChange={handleChange}
          data-testid="garment-photo-input"
        />
      </label>

      {draft.demoFixtureId && !draft.photo && (
        <button
          className={styles.demoBtn}
          onClick={() => {
            const demoFile = new File(["demo"], "demo-reference.jpg", { type: "image/jpeg" });
            dispatch({ type: "SET_PHOTO", file: demoFile, previewUrl: draft.item.vtoReferenceImage });
          }}
        >
          Use demo reference photo
        </button>
      )}

      {draft.photo && (
        <button className={styles.removeBtn} onClick={handleRemove}>
          Remove photo
        </button>
      )}

      <div className={styles.navRow}>
        <span />
        <button
          className={styles.nextBtn}
          disabled={!draft.photo}
          onClick={() => dispatch({ type: "NEXT_STEP" })}
        >
          Next
        </button>
      </div>
    </div>
  );
}
