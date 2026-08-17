import Link from "next/link";
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <div className={styles.entry}>
      <div className={styles.brand}>
        <p className={styles.brandEye}>SecondLook</p>
        <p className={styles.brandTagline}>Virtual try-on for consignment retail</p>
      </div>

      <div className={styles.roles}>
        <Link href="/shopkeeper" className={styles.roleCard}>
          <span className={styles.roleIcon}>🏷️</span>
          <div className={styles.roleText}>
            <strong className={styles.roleName}>Shopkeeper</strong>
            <span className={styles.roleDesc}>Manage inventory · digitize garments</span>
          </div>
          <span className={styles.roleArrow}>→</span>
        </Link>

        <Link href="/shopper" className={`${styles.roleCard} ${styles.roleCardPrimary}`}>
          <span className={styles.roleIcon}>📱</span>
          <div className={styles.roleText}>
            <strong className={styles.roleName}>Shopper</strong>
            <span className={styles.roleDesc}>Scan QR · virtually try on clothes</span>
          </div>
          <span className={styles.roleArrow}>→</span>
        </Link>
      </div>

      <p className={styles.disclaimer}>
        <span className={styles.disclaimerIcon}>📐</span>
        Best experienced on a mobile device or a narrow vertical browser window.
      </p>
    </div>
  );
}
