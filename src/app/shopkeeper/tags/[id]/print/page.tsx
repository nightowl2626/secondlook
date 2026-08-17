import { getDemoItem } from "@/lib/items/repository";
import { buildPublicItemUrl } from "@/lib/qr/item-url";
import { PrintableItemTag } from "@/components/qr/PrintableItemTag";
import { LocalPrintResolver } from "@/features/shopkeeper/LocalPrintResolver";
import { AutoPrint } from "./AutoPrint";
import styles from "./print.module.css";

type Props = { params: Promise<{ id: string }> };

export const metadata = { title: "Print Tag · SecondLook" };

export default async function PrintPage({ params }: Props) {
  const { id } = await params;

  if (id.startsWith("local-")) {
    return <LocalPrintResolver itemId={id} />;
  }

  const item = getDemoItem(id);
  if (!item) {
    return (
      <div className={styles.notFound}>
        <p>Item not found — cannot print tag.</p>
      </div>
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  let publicUrl = `${appUrl}/items/${id}`;
  if (appUrl) {
    try {
      publicUrl = buildPublicItemUrl({ appUrl, itemId: id });
    } catch { /* use fallback */ }
  }

  return (
    <div className={styles.printPage}>
      <PrintableItemTag item={item} publicUrl={publicUrl} />
      <AutoPrint />
    </div>
  );
}
