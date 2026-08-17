"use client";

import React from "react";
import type { ShopperMeasurements } from "@/types/inventory";
import styles from "./ShopperMeasurementsFields.module.css";

type Props = {
  value: ShopperMeasurements;
  onChange(next: ShopperMeasurements): void;
  errors?: Partial<Record<keyof ShopperMeasurements, string>>;
};

const FIELDS: { key: keyof ShopperMeasurements; label: string }[] = [
  { key: "chestCm", label: "Chest / bust (cm)" },
  { key: "waistCm", label: "Waist (cm)" },
  { key: "hipsCm", label: "Hips (cm)" },
];

export function ShopperMeasurementsFields({ value, onChange, errors }: Props) {
  function handleField(key: keyof ShopperMeasurements, raw: string) {
    const trimmed = raw.trim();
    const parsed = trimmed === "" ? undefined : parseFloat(trimmed);
    onChange({ ...value, [key]: Number.isNaN(parsed) ? undefined : parsed });
  }

  return (
    <div className={styles.section}>
      <p className={styles.label}>Body measurements</p>
      <p className={styles.hint}>
        Optional — helps SecondLook estimate how a garment may fit. Measure around your body.{" "}
        <span className={styles.privacy}>
          These values stay on this browser and are not sent to YouCam.
        </span>
      </p>
      <div className={styles.fields}>
        {FIELDS.map(({ key, label }) => {
          const num = value[key];
          return (
            <div key={key} className={styles.field}>
              <label className={styles.fieldLabel} htmlFor={`measure-${key}`}>
                {label}
              </label>
              <input
                id={`measure-${key}`}
                type="number"
                inputMode="decimal"
                min={30}
                max={250}
                step="0.5"
                placeholder="—"
                value={num === undefined ? "" : num}
                onChange={(e) => handleField(key, e.target.value)}
                className={errors?.[key] ? styles.inputError : styles.input}
                aria-describedby={errors?.[key] ? `err-${key}` : undefined}
              />
              {errors?.[key] && (
                <span id={`err-${key}`} className={styles.errorMsg} role="alert">
                  {errors[key]}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
