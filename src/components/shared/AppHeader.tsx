import Link from "next/link";
import styles from "./AppHeader.module.css";

export function AppHeader() {
  return (
    <header className={styles.header}>
      <div className={`content-wrap ${styles.inner}`}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandName}>SecondLook</span>
          <span className={styles.brandTagline}>by YouCam</span>
        </Link>
        <nav className={styles.nav}>
          <Link href="/shopkeeper" className={styles.navLink}>
            Shopkeeper
          </Link>
          <Link href="/shopper" className={styles.navLink}>
            Shopper
          </Link>
        </nav>
      </div>
    </header>
  );
}
