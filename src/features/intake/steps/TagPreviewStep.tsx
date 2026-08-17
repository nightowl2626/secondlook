"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import type { IntakeDraft, IntakeAction } from "../types";
import { PrintableItemTag } from "@/components/qr/PrintableItemTag";
import { buildPublicItemUrl } from "@/lib/qr/item-url";
import styles from "./Step.module.css";

type Props = { draft: IntakeDraft; dispatch: React.Dispatch<IntakeAction> };

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export function TagPreviewStep({ draft, dispatch }: Props) {
  const { item, demoFixtureId, photo, enhancedImageUrl, referenceChoice } = draft;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isFixture = !!demoFixtureId;

  let publicUrl: string | null = null;
  if (appUrl) {
    try {
      const itemId = isFixture ? demoFixtureId! : item.id;
      publicUrl = buildPublicItemUrl({ appUrl, itemId });
    } catch {
      publicUrl = null;
    }
  }

  async function handleSaveToInventory() {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const { saveLocalItem, makeLocalItemId } = await import("@/lib/db/inventory-store");

      const localId = item.id.startsWith("local-") ? item.id : makeLocalItemId();

      let selectedReferenceImage: Blob | undefined;
      let originalImage: Blob | undefined;

      if (photo) {
        originalImage = photo;
      }

      if (referenceChoice === "enhanced" && enhancedImageUrl) {
        selectedReferenceImage = await dataUrlToBlob(enhancedImageUrl);
      } else if (photo) {
        selectedReferenceImage = photo;
      }

      const localItem = {
        ...item,
        id: localId,
        qrId: `qr-${localId}`,
        vtoReferenceImage: "",
      };

      await saveLocalItem({
        id: localId,
        item: localItem,
        originalImage,
        selectedReferenceImage,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      router.push("/shopkeeper?saved=1");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed. Please try again.");
      setSaving(false);
    }
  }

  return (
    <div className={styles.step}>
      <h2 className={styles.stepTitle}>QR tag</h2>

      {publicUrl ? (
        <PrintableItemTag item={item} publicUrl={publicUrl} />
      ) : (
        <div className={styles.previewOnly}>
          <p className={styles.previewNote}>
            QR code will be generated after saving.
          </p>
          <PrintableItemTag
            item={item}
            publicUrl="https://example.com/preview-only"
          />
        </div>
      )}

      {saveError && <p className={styles.errorMsg}>{saveError}</p>}

      <div className={styles.navRow}>
        <button
          className={styles.backBtn}
          onClick={() => dispatch({ type: "PREVIOUS_STEP" })}
          disabled={saving}
        >
          Back
        </button>
        {!isFixture && (
          <button
            className={styles.primaryBtn}
            onClick={handleSaveToInventory}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save to inventory"}
          </button>
        )}
        {isFixture && (
          <button
            className={styles.primaryBtn}
            onClick={() => router.push("/shopkeeper")}
          >
            Back to inventory
          </button>
        )}
      </div>

      {/* Merchant-only summary */}
      <div className={styles.summary}>
        <h3 className={styles.summaryTitle}>Consignment summary</h3>
        <dl className={styles.dl}>
          <dt>Consignor</dt><dd>{item.consignorNumber ?? "—"}</dd>
          <dt>Consignor share</dt><dd>{item.consignorShare != null ? `${item.consignorShare}%` : "—"}</dd>
          <dt>Store share</dt><dd>{item.storeShare != null ? `${item.storeShare}%` : "—"}</dd>
        </dl>
      </div>
    </div>
  );
}
