import type { ConsignmentItem, ShopperMeasurements } from "@/types/inventory";
import { estimateFit } from "@/lib/fit/estimate-fit";
import type { FitDimensionKey } from "@/lib/fit/estimate-fit";
import styles from "./FitEstimateCard.module.css";

type Props = {
  item: ConsignmentItem;
  measurements?: ShopperMeasurements;
};

const OVERALL_COPY = {
  "likely-tight": "This piece may be too snug in at least one measured area.",
  "close-fit": "Measurements suggest a close fit.",
  "likely-good": "Measurements suggest a comfortable fit.",
  relaxed: "Measurements suggest a relaxed fit.",
};

const DIMENSION_LABEL: Record<FitDimensionKey, string> = {
  chest: "Chest",
  waist: "Waist",
  hips: "Hips",
};

const RATING_LABEL = {
  "likely-too-small": "May be snug",
  close: "Close",
  comfortable: "Comfortable",
  relaxed: "Relaxed",
};

const RATING_MOD = {
  "likely-too-small": styles.snug,
  close: styles.close,
  comfortable: styles.comfortable,
  relaxed: styles.relaxed,
};

export function FitEstimateCard({ item, measurements }: Props) {
  const estimate = estimateFit(item, measurements);

  if (estimate.kind === "unsupported") {
    return null;
  }

  if (estimate.kind === "insufficient-data") {
    const hasNoShopperData =
      !measurements ||
      (measurements.chestCm === undefined &&
        measurements.waistCm === undefined &&
        measurements.hipsCm === undefined);

    return (
      <div className={styles.card}>
        <p className={styles.heading}>Fit estimate</p>
        <p className={styles.noData}>
          {hasNoShopperData
            ? "Add measurements in your profile for a fit estimate."
            : "Not enough garment measurements for a fit estimate."}
        </p>
        <p className={styles.attribution}>Fit estimate by SecondLook.</p>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <p className={styles.heading}>Your fit estimate</p>
      <p className={styles.overall}>{OVERALL_COPY[estimate.overall]}</p>
      <ul className={styles.dimensions}>
        {estimate.dimensions.map((d) => (
          <li key={d.dimension} className={`${styles.dimension} ${RATING_MOD[d.rating]}`}>
            <span className={styles.dimLabel}>{DIMENSION_LABEL[d.dimension]}</span>
            <span className={styles.dimRating}>{RATING_LABEL[d.rating]}</span>
          </li>
        ))}
      </ul>
      <p className={styles.disclaimer}>
        Fit estimate compares your body measurements with shop-recorded garment measurements. Cut, fabric stretch and measuring technique can change real fit. Physically try on to confirm.
      </p>
      <p className={styles.attribution}>
        Visual try-on powered by YouCam. Fit estimate by SecondLook.
      </p>
    </div>
  );
}
