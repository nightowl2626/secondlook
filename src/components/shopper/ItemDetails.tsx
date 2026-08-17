import type { ConsignmentItem } from "@/types/inventory";
import { Price } from "@/components/shared/Price";
import styles from "./ItemDetails.module.css";

type Props = { item: ConsignmentItem };

export function ItemDetails({ item }: Props) {
  return (
    <div className={styles.details}>
      <p className={styles.brand}>{item.brand}</p>
      <h1 className={styles.name}>{item.name}</h1>

      <div className={styles.priceRow}>
        <Price amount={item.sellingPrice} currency={item.currency} size="lg" />
        <span className={styles.size}>{item.labelSize}</span>
      </div>

      {item.condition && (
        <div className={styles.field}>
          <dt>Condition</dt>
          <dd>{item.condition}</dd>
        </div>
      )}

      {item.material && (
        <div className={styles.field}>
          <dt>Material</dt>
          <dd>{item.material}</dd>
        </div>
      )}

      {item.color && (
        <div className={styles.field}>
          <dt>Colour</dt>
          <dd>{item.color}</dd>
        </div>
      )}

      {item.fitNotes && (
        <div className={styles.fitNotes}>
          <p className={styles.fitLabel}>Fit notes</p>
          <p>{item.fitNotes}</p>
        </div>
      )}

      {item.measurements && Object.keys(item.measurements).length > 0 && (
        <div className={styles.measurements}>
          <p className={styles.fitLabel}>Measurements</p>
          <dl className={styles.measureGrid}>
            {item.measurements.chest && (
              <>
                <dt>Chest</dt>
                <dd>{item.measurements.chest}</dd>
              </>
            )}
            {item.measurements.waist && (
              <>
                <dt>Waist</dt>
                <dd>{item.measurements.waist}</dd>
              </>
            )}
            {item.measurements.hips && (
              <>
                <dt>Hips</dt>
                <dd>{item.measurements.hips}</dd>
              </>
            )}
            {item.measurements.length && (
              <>
                <dt>Length</dt>
                <dd>{item.measurements.length}</dd>
              </>
            )}
            {item.measurements.inseam && (
              <>
                <dt>Inseam</dt>
                <dd>{item.measurements.inseam}</dd>
              </>
            )}
          </dl>
        </div>
      )}
    </div>
  );
}
