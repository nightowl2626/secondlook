"use client";

import Link from "next/link";
import { useRack } from "@/features/rack/useRack";
import styles from "./RackShortcut.module.css";

export function RackShortcut() {
  const { state } = useRack();
  const count = state.itemIds.length;
  if (count === 0) return null;
  return (
    <Link href="/shopper/rack" className={styles.shortcut} aria-label={`My rack — ${count} item${count === 1 ? "" : "s"}`}>
      <span className={styles.icon}>🪝</span>
      <span className={styles.label}>My rack</span>
      <span className={styles.badge}>{count}</span>
    </Link>
  );
}
