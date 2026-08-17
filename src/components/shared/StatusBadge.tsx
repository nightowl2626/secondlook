import styles from "./StatusBadge.module.css";
import type { VtoReadiness, InventoryStatus } from "@/types/inventory";

type StatusBadgeProps =
  | { variant: "vto"; status: VtoReadiness }
  | { variant: "inventory"; status: InventoryStatus };

const VTO_LABELS: Record<VtoReadiness, string> = {
  ready: "VTO Ready",
  checking: "Checking…",
  retake: "Retake needed",
  unchecked: "Not validated",
};

const INVENTORY_LABELS: Record<InventoryStatus, string> = {
  "in-stock": "In stock",
  reserved: "Reserved",
  sold: "Sold",
  returned: "Returned",
};

export function StatusBadge(props: StatusBadgeProps) {
  const label =
    props.variant === "vto"
      ? VTO_LABELS[props.status]
      : INVENTORY_LABELS[props.status];

  const className = [
    styles.badge,
    styles[`${props.variant}-${props.status}`],
  ].join(" ");

  return (
    <span className={className} role="status" aria-label={label}>
      {label}
    </span>
  );
}
