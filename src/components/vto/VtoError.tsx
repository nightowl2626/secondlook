import styles from "./VtoError.module.css";

type Props = {
  message: string;
  onRetry(): void;
};

export function VtoError({ message, onRetry }: Props) {
  return (
    <div className={styles.wrap} role="alert">
      <p className={styles.message}>{message}</p>
      <button className={styles.retryBtn} onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
