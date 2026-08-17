"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { ResolvedInventoryItem } from "@/types/inventory";
import { PrintableItemTag } from "@/components/qr/PrintableItemTag";
import styles from "@/app/shopkeeper/tags/[id]/page.module.css";

type Props = { itemId: string };

export function LocalTagResolver({ itemId }: Props) {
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

  if (resolved === "loading") return <div className={styles.warning}>Loading…</div>;

  if (!resolved) {
    return (
      <div className={styles.warning}>
        <h1>Item not found</h1>
        <p>This item was saved in a different browser and is not available here.</p>
        <Link href="/shopkeeper">← Dashboard</Link>
      </div>
    );
  }

  const { item, displayImageUrl } = resolved;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? globalThis.location?.origin ?? "";
  const publicUrl = appUrl ? `${appUrl}/items/${itemId}` : `http://localhost:3000/items/${itemId}`;
  const itemForTag = displayImageUrl ? { ...item, vtoReferenceImage: displayImageUrl } : item;

  return (
    <div className={styles.page}>
      <div className={`${styles.toolbar} noPrint`}>
        <Link href="/shopkeeper" className={styles.back}>← Dashboard</Link>
        <Link href={`/shopkeeper/tags/${itemId}/print`} className={styles.printBtn}>
          Print tag
        </Link>
      </div>
      <div className={`${styles.tagWrap} printArea`}>
        <PrintableItemTag item={itemForTag} publicUrl={publicUrl} />
      </div>
    </div>
  );
}
