import { QRCodeSVG } from "qrcode.react";
import type { ConsignmentItem } from "@/types/inventory";
import styles from "./PrintableItemTag.module.css";

type Props = {
  item: ConsignmentItem;
  publicUrl: string;
};

export function PrintableItemTag({ item, publicUrl }: Props) {
  const price = new Intl.NumberFormat("fr-CH", {
    style: "currency",
    currency: item.currency,
  }).format(item.sellingPrice);

  return (
    <div className={styles.tag}>
      <div className={styles.header}>
        <p className={styles.brand}>{item.brand}</p>
        <h1 className={styles.name}>{item.name}</h1>
        <div className={styles.meta}>
          <span className={styles.size}>Size {item.labelSize}</span>
          <span className={styles.price}>{price}</span>
        </div>
      </div>

      <div className={styles.qrSection}>
        <p className={styles.cta}>See it on you</p>
        <div className={styles.qrWrap}>
          <QRCodeSVG
            value={publicUrl}
            size={200}
            level="M"
            includeMargin
            aria-label="QR code"
          />
        </div>
        <p className={styles.scanHint}>Scan to virtually try on</p>
      </div>

    </div>
  );
}
