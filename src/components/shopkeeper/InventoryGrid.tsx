import type { ConsignmentItem } from "@/types/inventory";
import { InventoryCard } from "./InventoryCard";
import styles from "./InventoryGrid.module.css";

type Props = { items: readonly ConsignmentItem[] };

export function InventoryGrid({ items }: Props) {
  return (
    <div className={styles.grid}>
      {items.map((item) => (
        <InventoryCard key={item.id} item={item} />
      ))}
    </div>
  );
}
