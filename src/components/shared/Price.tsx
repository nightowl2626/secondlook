import styles from "./Price.module.css";

type PriceProps = {
  amount: number;
  currency: string;
  size?: "sm" | "md" | "lg";
};

export function Price({ amount, currency, size = "md" }: PriceProps) {
  const formatted = new Intl.NumberFormat("en-CH", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

  return (
    <span className={`${styles.price} ${styles[size]}`} aria-label={`${formatted}`}>
      {formatted}
    </span>
  );
}
