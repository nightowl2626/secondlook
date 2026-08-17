"use client";

import React, { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useShopperSession } from "./useShopperSession";
import { useShopperPersistenceContext } from "./ShopperPersistenceProvider";
import { ShopperMeasurementsFields } from "./ShopperMeasurementsFields";
import type { ShopperMeasurements } from "@/types/inventory";
import styles from "./ShopperPhotoForm.module.css";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/heic", "image/heif"];

function safeReturnTo(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

function validBodyMeasurement(value: number | undefined): boolean {
  return value === undefined || (Number.isFinite(value) && value >= 30 && value <= 250);
}

export function ShopperPhotoForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { setPhoto } = useShopperSession();
  const { measurements: savedMeasurements, setMeasurements } = useShopperPersistenceContext();

  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, setPending] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [measurements, setLocalMeasurements] = useState<ShopperMeasurements>(
    savedMeasurements ?? {}
  );
  const [measurementErrors, setMeasurementErrors] = useState<
    Partial<Record<keyof ShopperMeasurements, string>>
  >({});

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError("Please select a JPEG, PNG, HEIC, or HEIF image.");
      setPending(null);
      setPreview(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Photo must be under 10 MB.");
      setPending(null);
      setPreview(null);
      return;
    }
    setError(null);
    setPending(file);
    setPreview(URL.createObjectURL(file));
  }

  function validateMeasurements(): boolean {
    const errs: Partial<Record<keyof ShopperMeasurements, string>> = {};
    const keys: (keyof ShopperMeasurements)[] = ["chestCm", "waistCm", "hipsCm"];
    for (const key of keys) {
      if (!validBodyMeasurement(measurements[key])) {
        errs[key] = "Enter a value between 30 and 250 cm.";
      }
    }
    setMeasurementErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleContinue() {
    if (!pending) return;
    if (!validateMeasurements()) return;
    setPhoto(pending);
    const hasAnyMeasurement =
      measurements.chestCm !== undefined ||
      measurements.waistCm !== undefined ||
      measurements.hipsCm !== undefined;
    setMeasurements(hasAnyMeasurement ? measurements : undefined);
    router.push(safeReturnTo(params.get("returnTo")));
  }

  return (
    <div className={styles.form}>
      <h1 className={styles.title}>Your photo</h1>
      <p className={styles.guidance}>
        For the best virtual try-on result:
      </p>
      <ul className={styles.tips}>
        <li>Full body visible (head to toe)</li>
        <li>Front-facing and upright</li>
        <li>One person in frame</li>
        <li>Good, even lighting</li>
        <li>Minimal visual obstruction</li>
      </ul>

      <label className={styles.uploadArea}>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Your selected photo" className={styles.preview} />
        ) : (
          <span className={styles.uploadPrompt}>Tap to select a photo</span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/heic,image/heif"
          className={styles.hiddenInput}
          onChange={handleChange}
          data-testid="photo-input"
        />
      </label>

      {error && (
        <p className={styles.error} data-testid="error-message" role="alert">
          {error}
        </p>
      )}

      <ShopperMeasurementsFields
        value={measurements}
        onChange={setLocalMeasurements}
        errors={measurementErrors}
      />

      <button
        className={styles.continueBtn}
        disabled={!pending}
        onClick={handleContinue}
      >
        Continue
      </button>
    </div>
  );
}
