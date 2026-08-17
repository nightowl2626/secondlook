import styles from "./VtoProgress.module.css";

const STAGES = [
  "Preparing your photo",
  "Creating your YouCam virtual try-on",
  "Finishing the look",
];

export function VtoProgress() {
  return (
    <div className={styles.wrap} aria-live="polite">
      <div className={styles.spinner} aria-hidden="true" />
      <ul className={styles.stages}>
        {STAGES.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <p className={styles.note}>This usually takes 10–30 seconds.</p>
    </div>
  );
}
