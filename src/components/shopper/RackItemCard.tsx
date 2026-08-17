"use client";

import type { ConsignmentItem } from "@/types/inventory";
import type { RackItemState } from "@/types/vto";
import { Price } from "@/components/shared/Price";
import styles from "./RackItemCard.module.css";

const STATUS_LABEL: Record<RackItemState["status"], string> = {
  queued: "Waiting",
  submitting: "Sending to YouCam…",
  processing: "Creating try-on…",
  success: "Ready ✓",
  error: "Could not generate",
};

type Props = {
  item: ConsignmentItem;
  rackItem: RackItemState;
  onRemove(): void;
  onRetry?(): void;
};

export function RackItemCard({ item, rackItem, onRemove, onRetry }: Props) {
  return (
    <div className={styles.card} data-status={rackItem.status}>
      <div className={styles.imageWrap}>
        <img
          src={item.vtoReferenceImage}
          alt={item.name}
          className={styles.image}
        />
      </div>
      <div className={styles.body}>
        <p className={styles.brand}>{item.brand}</p>
        <p className={styles.name}>{item.name}</p>
        <p className={styles.meta}>Size {item.labelSize} · <Price amount={item.sellingPrice} currency={item.currency} /></p>
        <p className={styles.status}>{STATUS_LABEL[rackItem.status]}</p>
        {rackItem.status === "error" && onRetry && (
          <button className={styles.retryBtn} onClick={onRetry}>Retry</button>
        )}
        <button className={styles.removeBtn} onClick={onRemove} aria-label={`Remove ${item.name} from rack`}>
          Remove
        </button>
      </div>
    </div>
  );
}
