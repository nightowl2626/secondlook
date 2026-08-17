"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useShopperPersistenceContext } from "./ShopperPersistenceProvider";
import { getItemById } from "@/lib/items/repository";
import { Price } from "@/components/shared/Price";
import type { ResolvedInventoryItem } from "@/types/inventory";
import styles from "./FittingRoomPage.module.css";

export function FittingRoomPage() {
  const { fittingRoomItemIds, removeFromFittingRoom } = useShopperPersistenceContext();
  const [resolved, setResolved] = useState<(ResolvedInventoryItem | null)[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const items = await Promise.all(fittingRoomItemIds.map((id) => getItemById(id)));
      if (!cancelled) setResolved(items);
    }
    void load();
    return () => { cancelled = true; };
  }, [fittingRoomItemIds]);

  if (fittingRoomItemIds.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyIcon}>👗</p>
        <p className={styles.emptyText}>Fitting room is empty</p>
        <p className={styles.emptyHint}>Mark items you want to try on physically.</p>
        <Link href="/shopper" className={styles.ctaLink}>Browse items</Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Fitting room</h1>
      <p className={styles.subtitle}>{fittingRoomItemIds.length} item{fittingRoomItemIds.length !== 1 ? "s" : ""} to try on</p>
      <div className={styles.list}>
        {fittingRoomItemIds.map((itemId, idx) => {
          const item = resolved[idx];
          return (
            <div key={itemId} className={styles.card}>
              <Link href={`/items/${itemId}`} className={styles.cardInner}>
                <div className={styles.cardImg}>
                  {item?.displayImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.displayImageUrl} alt="" className={styles.img} />
                  ) : (
                    <div className={styles.imgPlaceholder} />
                  )}
                </div>
                <div className={styles.cardBody}>
                  {item ? (
                    <>
                      <p className={styles.brand}>{item.item.brand}</p>
                      <p className={styles.name}>{item.item.name}</p>
                      <p className={styles.size}>{item.item.labelSize}</p>
                      <div className={styles.meta}>
                        <Price amount={item.item.sellingPrice} currency={item.item.currency} size="sm" />
                      </div>
                    </>
                  ) : (
                    <p className={styles.name}>{itemId}</p>
                  )}
                </div>
              </Link>
              <button
                className={styles.removeBtn}
                onClick={() => removeFromFittingRoom(itemId)}
                aria-label="Remove from fitting room"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
