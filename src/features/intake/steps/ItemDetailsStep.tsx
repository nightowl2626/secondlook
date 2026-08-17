"use client";

import React from "react";
import type { IntakeDraft, IntakeAction, ItemAnalysisField } from "../types";
import { validateDetails } from "../details-validation";
import styles from "./Step.module.css";

type Props = { draft: IntakeDraft; dispatch: React.Dispatch<IntakeAction> };

export function ItemDetailsStep({ draft, dispatch }: Props) {
  const { item, itemAnalysis } = draft;
  const errors = validateDetails(item);
  const valid = errors.length === 0;

  function patch(field: string, value: unknown) {
    dispatch({ type: "PATCH_ITEM", patch: { [field]: value } as never });
  }

  function handleConsignorShare(val: string) {
    const n = parseFloat(val);
    dispatch({ type: "PATCH_ITEM", patch: { consignorShare: n, storeShare: Math.max(0, Math.min(100, 100 - n)) } });
  }

  function aiSuggested(field: ItemAnalysisField) {
    return itemAnalysis.appliedFields.includes(field);
  }

  return (
    <div className={styles.step}>
      <h2 className={styles.stepTitle}>Item details</h2>

      {/* ── AI analysis banner ──────────────────────────────────── */}
      {itemAnalysis.status === "analyzing" && (
        <div className={styles.analysisBanner}>
          ✨ Detecting obvious item details from the original photo…
        </div>
      )}
      {itemAnalysis.status === "success" && itemAnalysis.appliedFields.length > 0 && (
        <div className={styles.analysisBanner}>
          ✨ AI filled some obvious details from the original photo. Review them before saving.
        </div>
      )}
      {itemAnalysis.status === "success" && itemAnalysis.appliedFields.length === 0 && (
        <div className={styles.analysisBanner}>
          No high-confidence details were auto-filled. Continue manually.
        </div>
      )}
      {itemAnalysis.status === "error" && (
        <div className={styles.analysisError}>
          {itemAnalysis.error || "Could not detect item details from this photo."} You can continue manually.
          <button
            className={styles.analysisRetry}
            onClick={() => dispatch({ type: "ITEM_ANALYSIS_RETRY" })}
          >
            Retry analysis
          </button>
        </div>
      )}

      {/* ── Garment ─────────────────────────────────────────────── */}
      <fieldset className={styles.section}>
        <legend className={styles.sectionTitle}>Garment</legend>

        <div className={styles.field}>
          <label>Inventory ID *</label>
          <input value={item.id} onChange={(e) => patch("id", e.target.value)} placeholder="e.g. C-2024-001" />
        </div>
        <div className={styles.field}>
          <label>Brand{aiSuggested("brand") && <span className={styles.aiBadge}>AI suggested</span>}</label>
          <input value={item.brand ?? ""} onChange={(e) => patch("brand", e.target.value)} placeholder="e.g. Acne Studios" />
        </div>
        <div className={styles.field}>
          <label>Item name *{aiSuggested("name") && <span className={styles.aiBadge}>AI suggested</span>}</label>
          <input value={item.name} onChange={(e) => patch("name", e.target.value)} placeholder="e.g. Wool Coat" />
        </div>
        <div className={styles.field}>
          <label>Category *{aiSuggested("category") && <span className={styles.aiBadge}>AI suggested</span>}</label>
          <input value={item.category} onChange={(e) => patch("category", e.target.value)} placeholder="e.g. coat, dress" />
        </div>
        <div className={styles.row}>
          <div className={styles.field}>
            <label>Label size *{aiSuggested("labelSize") && <span className={styles.aiBadge}>AI suggested</span>}</label>
            <input value={item.labelSize} onChange={(e) => patch("labelSize", e.target.value)} placeholder="e.g. M, 38" />
          </div>
          <div className={styles.field}>
            <label>Size system</label>
            <input value={item.sizeSystem ?? ""} onChange={(e) => patch("sizeSystem", e.target.value)} placeholder="EU / US / UK" />
          </div>
        </div>
        <div className={styles.row}>
          <div className={styles.field}>
            <label>Color{aiSuggested("color") && <span className={styles.aiBadge}>AI suggested</span>}</label>
            <input value={item.color ?? ""} onChange={(e) => patch("color", e.target.value)} placeholder="e.g. camel" />
          </div>
          <div className={styles.field}>
            <label>Material{aiSuggested("material") && <span className={styles.aiBadge}>AI suggested</span>}</label>
            <input value={item.material ?? ""} onChange={(e) => patch("material", e.target.value)} placeholder="e.g. 80% wool" />
          </div>
        </div>
        <div className={styles.field}>
          <label>Condition</label>
          <input value={item.condition ?? ""} onChange={(e) => patch("condition", e.target.value)} placeholder="excellent / good / fair" />
        </div>
        <div className={styles.field}>
          <label>Fit notes</label>
          <textarea value={item.fitNotes ?? ""} onChange={(e) => patch("fitNotes", e.target.value)} placeholder="e.g. runs large, boxy cut" rows={2} />
        </div>
      </fieldset>

      {/* ── Fit & measurements ──────────────────────────────────── */}
      <fieldset className={styles.section}>
        <legend className={styles.sectionTitle}>Fit &amp; measurements</legend>
        <p className={styles.fieldHint}>
          Measure the garment laid flat in centimeters. Chest, waist and hips are entered as flat widths; SecondLook converts them to circumference for fit estimates.
        </p>
        <div className={styles.row}>
          <div className={styles.field}><label>Chest (flat)</label><input value={item.measurements?.chest ?? ""} onChange={(e) => patch("measurements", { ...item.measurements, chest: e.target.value })} placeholder="cm" /></div>
          <div className={styles.field}><label>Waist (flat)</label><input value={item.measurements?.waist ?? ""} onChange={(e) => patch("measurements", { ...item.measurements, waist: e.target.value })} placeholder="cm" /></div>
          <div className={styles.field}><label>Hips (flat)</label><input value={item.measurements?.hips ?? ""} onChange={(e) => patch("measurements", { ...item.measurements, hips: e.target.value })} placeholder="cm" /></div>
        </div>
        <div className={styles.row}>
          <div className={styles.field}><label>Length</label><input value={item.measurements?.length ?? ""} onChange={(e) => patch("measurements", { ...item.measurements, length: e.target.value })} placeholder="cm" /></div>
          <div className={styles.field}><label>Inseam</label><input value={item.measurements?.inseam ?? ""} onChange={(e) => patch("measurements", { ...item.measurements, inseam: e.target.value })} placeholder="cm" /></div>
        </div>
      </fieldset>

      {/* ── Consignment ─────────────────────────────────────────── */}
      <fieldset className={styles.section}>
        <legend className={styles.sectionTitle}>Consignment</legend>
        <div className={styles.field}>
          <label>Consignor number *</label>
          <input value={item.consignorNumber ?? ""} onChange={(e) => patch("consignorNumber", e.target.value)} placeholder="e.g. C-042" />
        </div>
        <div className={styles.row}>
          <div className={styles.field}>
            <label>Selling price *</label>
            <input type="number" min={0} value={item.sellingPrice} onChange={(e) => patch("sellingPrice", parseFloat(e.target.value) || 0)} />
          </div>
          <div className={styles.field}>
            <label>Currency *</label>
            <input value={item.currency} onChange={(e) => patch("currency", e.target.value)} placeholder="CHF" />
          </div>
        </div>
        <div className={styles.row}>
          <div className={styles.field}>
            <label>Consignor share %</label>
            <input type="number" min={0} max={100} value={item.consignorShare ?? ""} onChange={(e) => handleConsignorShare(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label>Store share %</label>
            <input type="number" min={0} max={100} value={item.storeShare ?? ""} onChange={(e) => patch("storeShare", parseFloat(e.target.value) || 0)} readOnly />
          </div>
        </div>
        <div className={styles.row}>
          <div className={styles.field}>
            <label>Intake date</label>
            <input type="date" value={item.intakeDate ?? ""} onChange={(e) => patch("intakeDate", e.target.value)} />
          </div>
          <div className={styles.field}>
            <label>Return/expiry date</label>
            <input type="date" value={item.expiryDate ?? ""} onChange={(e) => patch("expiryDate", e.target.value)} />
          </div>
        </div>
      </fieldset>

      {!valid && (
        <ul className={styles.errorList} role="alert">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className={styles.navRow}>
        <button className={styles.backBtn} onClick={() => dispatch({ type: "PREVIOUS_STEP" })}>
          Back
        </button>
        <button
          className={styles.nextBtn}
          disabled={!valid}
          onClick={() => dispatch({ type: "NEXT_STEP" })}
        >
          Next
        </button>
      </div>
    </div>
  );
}
