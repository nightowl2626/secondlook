"use client";

import React, { useEffect, useState } from "react";
import type { ResolvedInventoryItem } from "@/types/inventory";
import { PrintableItemTag } from "@/components/qr/PrintableItemTag";
import styles from "@/app/shopkeeper/tags/[id]/print/print.module.css";

type Props = { itemId: string };

export function LocalPrintResolver({ itemId }: Props) {
  const [resolved, setResolved] = useState<ResolvedInventoryItem | null | "loading">("loading");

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
      window.print();
    }
  }, [resolved]);

  if (resolved === "loading") {
    return <div style={{ padding: "2rem", textAlign: "center" }}>Loading tag…</div>;
  }

  if (!resolved) {
    return (
      <div className={styles.notFound}>
        Item not found in this browser — tag cannot be printed.
      </div>
    );
  }

  const { item, displayImageUrl } = resolved;
  const origin = globalThis.location?.origin ?? "";
  const publicUrl = `${origin}/items/${itemId}`;
  const itemForTag = displayImageUrl ? { ...item, vtoReferenceImage: displayImageUrl } : item;

  return (
    <div className={styles.printPage}>
      <PrintableItemTag item={itemForTag} publicUrl={publicUrl} />
    </div>
  );
}
