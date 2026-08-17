import { Suspense } from "react";
import { listDemoItems } from "@/lib/items/repository";
import { ShopkeeperInventory } from "@/components/shopkeeper/ShopkeeperInventory";
import styles from "./page.module.css";

export const metadata = {
  title: "Shopkeeper · SecondLook",
};

export default function ShopkeeperPage() {
  const seedItems = listDemoItems();

  return (
    <div className={styles.page}>
      <div className="content-wrap">
        <Suspense fallback={null}>
          <ShopkeeperInventory seedItems={seedItems} />
        </Suspense>
      </div>
    </div>
  );
}
