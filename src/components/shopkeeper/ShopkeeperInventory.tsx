"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import type { ConsignmentItem, ResolvedInventoryItem } from "@/types/inventory";
import { InventoryCard } from "./InventoryCard";
import styles from "./ShopkeeperInventory.module.css";

type Props = { seedItems: readonly ConsignmentItem[] };

export function ShopkeeperInventory({ seedItems }: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const saved = searchParams.get("saved") === "1";

  const [items, setItems] = useState<ResolvedInventoryItem[]>(
    seedItems.map((item) => ({ item, displayImageUrl: item.vtoReferenceImage, isLocal: false }))
  );
  const [loading, setLoading] = useState(true);
  const [showBanner, setShowBanner] = useState(saved);

  useEffect(() => {
    if (saved) {
      const t = setTimeout(() => {
        setShowBanner(false);
        router.replace("/shopkeeper");
      }, 4000);
      return () => clearTimeout(t);
    }
  }, [saved, router]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { listAllItems } = await import("@/lib/items/repository");
        const merged = await listAllItems();
        if (!cancelled) setItems(merged);
      } catch {
        // IndexedDB unavailable — fall back to seeded
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  return (
    <div>
      {showBanner && (
        <div className={styles.banner}>
          Item added to inventory
        </div>
      )}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Consignment Inventory</h1>
          <p className={styles.subtitle}>
            {loading ? "Loading…" : `${items.length} item${items.length !== 1 ? "s" : ""}`} · Demo store
          </p>
        </div>
        <div className={styles.actions}>
          <Link href="/shopkeeper/intake" className={styles.newItemBtn}>
            + New consignment item
          </Link>
          <ResetButton onReset={() => {
            setItems(seedItems.map((item) => ({ item, displayImageUrl: item.vtoReferenceImage, isLocal: false })));
          }} />
        </div>
      </div>

      <div className={styles.grid}>
        {items.map((resolved) => (
          <InventoryCard
            key={resolved.item.id}
            item={resolved.item}
            displayImageUrl={resolved.displayImageUrl}
            isLocal={resolved.isLocal}
          />
        ))}
      </div>
    </div>
  );
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const [confirming, setConfirming] = useState(false);

  async function handleReset() {
    if (!confirming) { setConfirming(true); return; }
    try {
      const { clearLocalItems } = await import("@/lib/db/inventory-store");
      const { clearShopperState } = await import("@/lib/db/shopper-store");
      await Promise.all([clearLocalItems(), clearShopperState()]);
      onReset();
    } finally {
      setConfirming(false);
    }
  }

  return (
    <button
      className={styles.resetBtn}
      onClick={handleReset}
      title="Clear locally created items and shopper activity"
    >
      {confirming ? "Confirm reset?" : "Reset demo"}
    </button>
  );
}
