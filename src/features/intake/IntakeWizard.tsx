"use client";

import React, { useReducer, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { getDemoItem } from "@/lib/items/repository";
import { intakeReducer, makeInitialDraft } from "./reducer";
import { analyzeItemPhoto } from "./item-analysis-client";
import { IntakeProgress } from "./IntakeProgress";
import { GarmentPhotoStep } from "./steps/GarmentPhotoStep";
import { VtoPreparationStep } from "./steps/VtoPreparationStep";
import { ItemDetailsStep } from "./steps/ItemDetailsStep";
import { TagPreviewStep } from "./steps/TagPreviewStep";
import styles from "./IntakeWizard.module.css";

function makeStartingDraft() {
  return makeInitialDraft();
}

export function IntakeWizard() {
  const params = useSearchParams();
  const demoItemId = params.get("demoItem");

  const [draft, dispatch] = useReducer(intakeReducer, undefined, () => {
    const initial = makeInitialDraft();
    if (demoItemId) {
      const fixture = getDemoItem(demoItemId);
      if (fixture) {
        return intakeReducer(initial, { type: "RESET_FROM_FIXTURE", item: fixture, fixtureId: fixture.id });
      }
    }
    return initial;
  });

  useEffect(() => {
    if (!draft.photo) return;

    // Skip synthetic demo placeholder files (tiny named demo-reference.jpg)
    const syntheticDemoPhoto =
      draft.photo.name === "demo-reference.jpg" && draft.photo.size <= 16;

    if (syntheticDemoPhoto) return;

    const controller = new AbortController();
    dispatch({ type: "ITEM_ANALYSIS_STARTED" });

    analyzeItemPhoto(draft.photo, controller.signal)
      .then((analysis) => {
        if (!controller.signal.aborted) {
          dispatch({ type: "ITEM_ANALYSIS_SUCCEEDED", analysis });
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        dispatch({
          type: "ITEM_ANALYSIS_FAILED",
          message:
            error instanceof Error
              ? error.message
              : "Could not detect item details from this photo.",
        });
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.photo, draft.itemAnalysis.attempt]);

  return (
    <div className={styles.wizard}>
      <div className={styles.header}>
        <h1 className={styles.title}>New consignment item</h1>
        <IntakeProgress current={draft.step} />
        <p className={styles.disclaimer}>
          Hackathon demo — intake data stays in this browser session.
        </p>
      </div>

      <div className={styles.body}>
        {draft.step === "photo" && (
          <GarmentPhotoStep draft={draft} dispatch={dispatch} />
        )}
        {draft.step === "readiness" && (
          <VtoPreparationStep draft={draft} dispatch={dispatch} />
        )}
        {draft.step === "details" && (
          <ItemDetailsStep draft={draft} dispatch={dispatch} />
        )}
        {draft.step === "tag" && (
          <TagPreviewStep draft={draft} dispatch={dispatch} />
        )}
      </div>
    </div>
  );
}
