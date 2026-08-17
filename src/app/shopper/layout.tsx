import { ShopperNav } from "@/components/shopper/ShopperNav";
import styles from "./layout.module.css";

export default function ShopperLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <div className={styles.content}>{children}</div>
      <ShopperNav />
    </div>
  );
}
