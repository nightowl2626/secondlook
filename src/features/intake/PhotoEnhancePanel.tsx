"use client";

import React, { useState } from "react";
import { useGarmentCleanup } from "./useGarmentCleanup";
import { rotateImageDataUrl } from "@/lib/image/rotate-image-data-url";
import styles from "./PhotoEnhancePanel.module.css";

type Props = {
  file: File;
  onSelectEnhanced(resultUrl: string): void;
  onKeepOriginal(): void;
};

export function PhotoEnhancePanel({ file, onSelectEnhanced, onKeepOriginal }: Props) {
  const { status, dataUrl, error, cleanup, reset } = useGarmentCleanup();

  const [lastDataUrl, setLastDataUrl] = useState(dataUrl);
  const [currentEnhancedUrl, setCurrentEnhancedUrl] = useState<string | undefined>(dataUrl);
  const [rotationError, setRotationError] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  if (lastDataUrl !== dataUrl) {
    setLastDataUrl(dataUrl);
    setCurrentEnhancedUrl(dataUrl);
    setRotationError(null);
    setRotating(false);
  }

  const isActive = status === "submitting";

  function handleCleanup() {
    void cleanup(file);
  }

  async function handleRotate() {
    if (!currentEnhancedUrl || rotating) return;
    setRotating(true);
    setRotationError(null);
    try {
      const rotated = await rotateImageDataUrl(currentEnhancedUrl, 90);
      setCurrentEnhancedUrl(rotated);
    } catch {
      setRotationError("Could not rotate this image. Try again or keep the original.");
    } finally {
      setRotating(false);
    }
  }

  return (
    <div className={styles.panel}>
      {(status === "idle" || isActive) && (
        <button
          className={styles.enhanceBtn}
          onClick={handleCleanup}
          disabled={isActive}
        >
          {isActive ? "Enhancing…" : "Enhance photo"}
        </button>
      )}

      {status === "success" && dataUrl && currentEnhancedUrl && (
        <div className={styles.result}>
          <div className={styles.comparison}>
            <div className={styles.side}>
              <p className={styles.sideLabel}>Original</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={URL.createObjectURL(file)}
                alt="Original garment"
                className={styles.sideImg}
              />
            </div>
            <div className={styles.side}>
              <p className={styles.sideLabel}>Enhanced</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentEnhancedUrl}
                alt="Enhanced garment"
                className={styles.sideImg}
              />
            </div>
          </div>

          <button
            type="button"
            className={styles.rotateBtn}
            onClick={() => void handleRotate()}
            disabled={rotating}
          >
            {rotating ? "Rotating…" : "Rotate 90° ↻"}
          </button>

          {rotationError && (
            <p className={styles.rotationError} role="alert">
              {rotationError}
            </p>
          )}

          <p className={styles.fidelityWarning}>
            Check that colour, shape and details still match the physical item before choosing.
          </p>

          <div className={styles.choiceRow}>
            <button
              className={styles.useEnhancedBtn}
              onClick={() => onSelectEnhanced(currentEnhancedUrl)}
            >
              Use enhanced
            </button>
            <button className={styles.keepOriginalBtn} onClick={onKeepOriginal}>
              Keep original
            </button>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className={styles.error}>
          <p className={styles.errorMsg}>{error ?? "Enhancement failed."}</p>
          <button className={styles.enhanceBtn} onClick={() => { reset(); handleCleanup(); }}>
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
