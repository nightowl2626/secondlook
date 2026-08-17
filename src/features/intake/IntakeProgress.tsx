import type { IntakeStep } from "./types";
import styles from "./IntakeProgress.module.css";

const STEPS: { id: IntakeStep; label: string }[] = [
  { id: "photo", label: "Photo" },
  { id: "readiness", label: "VTO prep" },
  { id: "details", label: "Details" },
  { id: "tag", label: "QR tag" },
];

type Props = { current: IntakeStep };

export function IntakeProgress({ current }: Props) {
  const currentIdx = STEPS.findIndex((s) => s.id === current);
  return (
    <div className={styles.wrap}>
      <p className={styles.label}>Step {currentIdx + 1} of {STEPS.length}</p>
      <ol className={styles.steps}>
        {STEPS.map((step, i) => (
          <li
            key={step.id}
            className={`${styles.step} ${i === currentIdx ? styles.active : ""} ${i < currentIdx ? styles.done : ""}`}
          >
            <span className={styles.dot}>{i < currentIdx ? "✓" : i + 1}</span>
            <span className={styles.stepLabel}>{step.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
