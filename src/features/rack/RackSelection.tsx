"use client";

import Link from "next/link";
import { useRack } from "./useRack";
import { useShopperSession } from "@/features/shopper/useShopperSession";
import { RackItemCard } from "@/components/shopper/RackItemCard";
import { getDemoItem } from "@/lib/items/repository";
import styles from "./RackSelection.module.css";

type Props = {
  onRun(): void;
  running?: boolean;
};

export function RackSelection({ onRun, running = false }: Props) {
  const { state, removeItem, retryItem } = useRack();
  const { photo } = useShopperSession();
  const { itemIds, byItemId } = state;

  if (itemIds.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyMsg}>Your rack is empty.</p>
        <Link href="/items/demo-wool-coat" className={styles.browseLink}>
          Browse items
        </Link>
      </div>
    );
  }

  const noPhotoHref = `/shopper/photo?returnTo=/shopper/rack`;

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>My rack</h1>

      <ul className={styles.list}>
        {itemIds.map((id) => {
          const rackItem = byItemId[id];
          const item = getDemoItem(id);
          if (!item) return null;
          return (
            <li key={id} className={styles.listItem}>
              <RackItemCard
                item={item}
                rackItem={rackItem}
                onRemove={() => removeItem(id)}
                onRetry={rackItem.status === "error" ? () => retryItem(id) : undefined}
              />
            </li>
          );
        })}
      </ul>

      <div className={styles.cta}>
        {!photo ? (
          <Link href={noPhotoHref} className={styles.runBtn}>
            Upload photo first
          </Link>
        ) : (
          <button
            className={styles.runBtn}
            onClick={onRun}
            disabled={running}
            aria-busy={running}
          >
            {running
              ? "Generating…"
              : `Try my rack · ${itemIds.length} item${itemIds.length === 1 ? "" : "s"}`}
          </button>
        )}
      </div>

      <p className={styles.disclaimer}>
        Hackathon demo — one shopper photo powers all try-ons.
      </p>
    </div>
  );
}
