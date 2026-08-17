import Image from "next/image";
import Link from "next/link";
import type { ConsignmentItem } from "@/types/inventory";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Price } from "@/components/shared/Price";
import styles from "./InventoryCard.module.css";


type Props = {
  item: ConsignmentItem;
  displayImageUrl?: string;
  isLocal?: boolean;
};

export function InventoryCard({ item, displayImageUrl, isLocal }: Props) {
  const imgSrc = displayImageUrl || item.vtoReferenceImage || "/demo-items/placeholder.jpg";

  return (
    <article className={styles.card}>
      <Link href={`/items/${item.id}`} className={styles.imageWrap}>
        {imgSrc ? (
          <Image
            src={imgSrc}
            alt={`${item.brand} ${item.name}`}
            width={240}
            height={300}
            className={styles.image}
            unoptimized
          />
        ) : (
          <div className={styles.imagePlaceholder} />
        )}
      </Link>

      <div className={styles.body}>
        <div className={styles.badges}>
          <StatusBadge variant="inventory" status={item.status} />
          {isLocal && <span className={styles.localBadge}>local</span>}
        </div>

        <p className={styles.brand}>{item.brand}</p>
        <Link href={`/items/${item.id}`} className={styles.name}>
          {item.name}
        </Link>

        <div className={styles.meta}>
          <span className={styles.size}>{item.labelSize}</span>
          <Price amount={item.sellingPrice} currency={item.currency} size="sm" />
        </div>

        {item.consignorNumber && (
          <p className={styles.consignor}>
            <span className={styles.consignorLabel}>Consignor</span>{" "}
            {item.consignorNumber}
          </p>
        )}

        <div className={styles.actions}>
          <Link href={`/shopkeeper/tags/${item.id}`} className={styles.tagLink}>
            View tag / QR
          </Link>
          {!isLocal && (
            <Link href={`/shopkeeper/intake?demoItem=${item.id}`} className={styles.intakeLink}>
              Demo intake
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
