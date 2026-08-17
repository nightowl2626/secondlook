"use client";

import React, { useEffect, useState } from "react";
import type { ResolvedInventoryItem } from "@/types/inventory";
import { ItemHero } from "@/components/shopper/ItemHero";
import { ItemDetails } from "@/components/shopper/ItemDetails";
import { SingleItemVto } from "@/features/vto/SingleItemVto";
import { useShopperPersistenceContext } from "./ShopperPersistenceProvider";
import styles from "./LocalItemResolver.module.css";
import itemStyles from "@/app/items/[id]/page.module.css";

type Props = { itemId: string };

export function LocalItemResolver({ itemId }: Props) {
  const [resolved, setResolved] = useState<ResolvedInventoryItem | null | "loading">("loading");
  const { recordBrowsed } = useShopperPersistenceContext();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { getItemById } = await import("@/lib/items/repository");
      const item = await getItemById(itemId);
      if (!cancelled) setResolved(item);
    }
    void load();
    return () => { cancelled = true; };
  }, [itemId]);

  useEffect(() => {
    if (resolved && resolved !== "loading") {
      recordBrowsed(itemId);
    }
  }, [resolved, itemId, recordBrowsed]);

  if (resolved === "loading") {
    return <div className={styles.loading}>Loading item…</div>;
  }

  if (!resolved) {
    return (
      <div className={styles.notFound}>
        <p className={styles.notFoundTitle}>Item not available</p>
        <p className={styles.notFoundHint}>
          This item was created in a different browser or has been cleared. It only exists in the browser profile where it was saved.
        </p>
      </div>
    );
  }

  const { item, displayImageUrl } = resolved;
  const itemWithImage = displayImageUrl ? { ...item, vtoReferenceImage: displayImageUrl } : item;

  return (
    <div className={itemStyles.page}>
      <div className={`content-wrap ${itemStyles.layout}`}>
        <div className={itemStyles.imageCol}>
          <ItemHero item={itemWithImage} />
        </div>
        <div className={itemStyles.contentCol}>
          <p className={itemStyles.scanContext}>
            Local item — saved in this browser
          </p>
          <ItemDetails item={itemWithImage} />
          <SingleItemVto item={itemWithImage} referenceBlob={resolved.referenceBlob} />
        </div>
      </div>
    </div>
  );
}
