"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useShopperPersistenceContext } from "./ShopperPersistenceProvider";
import { getItemById } from "@/lib/items/repository";
import type { ResolvedInventoryItem } from "@/types/inventory";
import styles from "./BrowsedPage.module.css";

type BrowsedEntry = {
  itemId: string;
  viewedAt: string;
  resolved: ResolvedInventoryItem | null;
};

export function BrowsedPage() {
  const { browsed, rackItemIds, fittingRoomItemIds } = useShopperPersistenceContext();
  const [entries, setEntries] = useState<BrowsedEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function resolve() {
      const resolved = await Promise.all(
        browsed.map(async ({ itemId, viewedAt }) => ({
          itemId,
          viewedAt,
          resolved: await getItemById(itemId),
        }))
      );
      if (!cancelled) setEntries(resolved);
    }
    void resolve();
    return () => { cancelled = true; };
  }, [browsed]);

  if (browsed.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyIcon}>👁</p>
        <p className={styles.emptyText}>No items browsed yet.</p>
        <p className={styles.emptyHint}>Scan a QR code or browse demo items to get started.</p>
        <Link href="/shopper" className={styles.ctaLink}>Start scanning</Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Recently browsed</h1>
      <div className={styles.list}>
        {entries.map(({ itemId, viewedAt, resolved }) => {
          const inRack = rackItemIds.includes(itemId);
          const inFittingRoom = fittingRoomItemIds.includes(itemId);
          return (
            <Link key={itemId} href={`/items/${itemId}`} className={styles.card}>
              <div className={styles.cardImg}>
                {resolved?.displayImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolved.displayImageUrl} alt="" className={styles.img} />
                ) : (
                  <div className={styles.imgPlaceholder} />
                )}
              </div>
              <div className={styles.cardBody}>
                <p className={styles.cardName}>
                  {resolved ? `${resolved.item.brand} ${resolved.item.name}` : itemId}
                </p>
                <p className={styles.cardMeta}>
                  {resolved?.item.labelSize && <span>{resolved.item.labelSize}</span>}
                </p>
                <div className={styles.tags}>
                  {inRack && <span className={styles.tag}>In rack</span>}
                  {inFittingRoom && <span className={`${styles.tag} ${styles.tagFr}`}>Fitting room</span>}
                </div>
                <p className={styles.time}>{new Date(viewedAt).toLocaleString()}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
