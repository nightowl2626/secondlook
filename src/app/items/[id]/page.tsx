import { getDemoItem } from "@/lib/items/repository";
import { ItemHero } from "@/components/shopper/ItemHero";
import { ItemDetails } from "@/components/shopper/ItemDetails";
import { SingleItemVto } from "@/features/vto/SingleItemVto";
import { LocalItemResolver } from "@/features/shopper/LocalItemResolver";
import { RecordBrowsed } from "@/features/shopper/RecordBrowsed";
import styles from "./page.module.css";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (id.startsWith("local-")) return { title: "Item · SecondLook" };
  const item = getDemoItem(id);
  if (!item) return { title: "Item not found · SecondLook" };
  return { title: `${item.brand} ${item.name} · SecondLook` };
}

export default async function ItemPage({ params }: Props) {
  const { id } = await params;

  if (id.startsWith("local-")) {
    return <LocalItemResolver itemId={id} />;
  }

  const item = getDemoItem(id);
  if (!item) {
    const { notFound } = await import("next/navigation");
    notFound();
  }

  return (
    <div className={styles.page}>
      <RecordBrowsed itemId={id} />
      <div className={`content-wrap ${styles.layout}`}>
        <div className={styles.imageCol}>
          <ItemHero item={item!} />
        </div>
        <div className={styles.contentCol}>
          <p className={styles.scanContext}>
            Scanned in store — see this piece on you
          </p>
          <ItemDetails item={item!} />
          <SingleItemVto item={item!} />
        </div>
      </div>
    </div>
  );
}
