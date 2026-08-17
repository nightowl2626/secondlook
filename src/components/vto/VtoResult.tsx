import type { ConsignmentItem, ShopperMeasurements } from "@/types/inventory";
import { Price } from "@/components/shared/Price";
import { FitEstimateCard } from "./FitEstimateCard";
import styles from "./VtoResult.module.css";

type Props = {
  resultUrl: string;
  item: ConsignmentItem;
  measurements?: ShopperMeasurements;
  onFittingRoom(): void;
  onSkip(): void;
  onBrowse(): void;
};

export function VtoResult({ resultUrl, item, measurements, onFittingRoom, onSkip, onBrowse }: Props) {
  return (
    <div className={styles.wrap}>
      <img
        src={resultUrl}
        alt="Virtual try-on result"
        className={styles.resultImg}
      />
      <div className={styles.info}>
        <p className={styles.brand}>{item.brand}</p>
        <h2 className={styles.name}>{item.name}</h2>
        <p className={styles.size}>Size {item.labelSize}</p>
        <Price amount={item.sellingPrice} currency={item.currency} />
      </div>
      <FitEstimateCard item={item} measurements={measurements} />
      <div className={styles.actions}>
        <button className={styles.primaryBtn} onClick={onFittingRoom}>
          Take to fitting room
        </button>
        <button className={styles.secondaryBtn} onClick={onSkip}>
          Skip
        </button>
        <button className={styles.ghostBtn} onClick={onBrowse}>
          Keep browsing
        </button>
      </div>
    </div>
  );
}
