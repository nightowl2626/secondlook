"use client";

import Link from "next/link";
import { useRack } from "./useRack";
import { getDemoItem } from "@/lib/items/repository";
import { Price } from "@/components/shared/Price";
import { FitEstimateCard } from "@/components/vto/FitEstimateCard";
import { useShopperPersistenceContext } from "@/features/shopper/ShopperPersistenceProvider";
import styles from "./RackResults.module.css";

export function RackResults() {
  const { state, setDecision, retryItem, clearRack } = useRack();
  const { measurements } = useShopperPersistenceContext();
  const { itemIds, byItemId } = state;

  const successes = itemIds.filter((id) => byItemId[id]?.status === "success");
  const failures = itemIds.filter((id) => byItemId[id]?.status === "error");
  const fittingRoom = successes.filter((id) => byItemId[id]?.decision === "fitting-room");

  if (successes.length === 0) {
    return (
      <div className={styles.allFailed}>
        <p className={styles.failedMsg}>All items failed to generate.</p>
        {failures.map((id) => (
          <button key={id} className={styles.retryBtn} onClick={() => retryItem(id)}>
            Retry {getDemoItem(id)?.name ?? id}
          </button>
        ))}
        <Link href="/shopper/rack" className={styles.backLink}>Back to rack</Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Your try-on results</h1>

      {/* Success cards — horizontal scroll on mobile */}
      <div className={styles.cardRow}>
        {successes.map((id) => {
          const rackItem = byItemId[id];
          const item = getDemoItem(id);
          if (!item || rackItem.status !== "success") return null;
          const decided = rackItem.decision;
          return (
            <div key={id} className={styles.card} data-decision={decided ?? "none"}>
              <img
                src={rackItem.resultUrl}
                alt={`Virtual try-on result for ${item.name}`}
                className={styles.resultImg}
              />
              <div className={styles.cardBody}>
                <p className={styles.brand}>{item.brand}</p>
                <p className={styles.name}>{item.name}</p>
                <p className={styles.meta}>Size {item.labelSize} · <Price amount={item.sellingPrice} currency={item.currency} /></p>
              </div>
              <div className={styles.fitBlock}>
                <FitEstimateCard item={item} measurements={measurements} />
              </div>
              <div className={styles.decisions}>
                <button
                  className={`${styles.decideBtn} ${decided === "fitting-room" ? styles.active : ""}`}
                  onClick={() => setDecision(id, "fitting-room")}
                >
                  Take to fitting room
                </button>
                <button
                  className={`${styles.decideBtn} ${decided === "skip" ? styles.active : ""}`}
                  onClick={() => setDecision(id, "skip")}
                >
                  Skip
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Failed items — compact retry affordance */}
      {failures.length > 0 && (
        <div className={styles.failedSection}>
          <p className={styles.failedLabel}>Could not generate:</p>
          {failures.map((id) => {
            const item = getDemoItem(id);
            return (
              <div key={id} className={styles.failedRow}>
                <span>{item?.name ?? id}</span>
                <button className={styles.retrySmall} onClick={() => retryItem(id)}>Retry</button>
              </div>
            );
          })}
        </div>
      )}

      {/* Fitting-room shortlist */}
      {fittingRoom.length > 0 && (
        <div className={styles.shortlist}>
          <h2 className={styles.shortlistHeading}>Your fitting-room picks</h2>
          <ul className={styles.shortlistList}>
            {fittingRoom.map((id) => {
              const item = getDemoItem(id);
              return (
                <li key={id} className={styles.shortlistItem}>
                  <span className={styles.shortlistName}>{item?.name ?? id}</span>
                  <span className={styles.shortlistMeta}>Size {item?.labelSize} · <Price amount={item?.sellingPrice ?? 0} currency={item?.currency ?? ""} /></span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className={styles.actions}>
        <Link href="/items/demo-wool-coat" className={styles.browseLink}>
          Keep browsing
        </Link>
        <button className={styles.clearBtn} onClick={clearRack}>
          Clear rack
        </button>
      </div>
    </div>
  );
}
