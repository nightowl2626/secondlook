import Link from "next/link";
import { getDemoItem } from "@/lib/items/repository";
import { buildPublicItemUrl } from "@/lib/qr/item-url";
import { PrintableItemTag } from "@/components/qr/PrintableItemTag";
import { LocalTagResolver } from "@/features/shopkeeper/LocalTagResolver";
import styles from "./page.module.css";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (id.startsWith("local-")) return { title: "Tag · SecondLook" };
  const item = getDemoItem(id);
  if (!item) return { title: "Tag not found · SecondLook" };
  return { title: `Tag: ${item.brand} ${item.name} · SecondLook` };
}

export default async function TagPage({ params }: Props) {
  const { id } = await params;

  if (id.startsWith("local-")) {
    return <LocalTagResolver itemId={id} />;
  }

  const item = getDemoItem(id);
  if (!item) {
    const { notFound } = await import("next/navigation");
    notFound();
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!appUrl) {
    return (
      <div className={styles.warning}>
        <h1>Setup required</h1>
        <p>
          Set <code>NEXT_PUBLIC_APP_URL</code> in your environment before generating QR tags.
        </p>
        <Link href="/shopkeeper">← Back to dashboard</Link>
      </div>
    );
  }

  let publicUrl: string;
  try {
    publicUrl = buildPublicItemUrl({ appUrl, itemId: item!.id });
  } catch {
    return (
      <div className={styles.warning}>
        <h1>Invalid app URL</h1>
        <p><code>NEXT_PUBLIC_APP_URL</code> value <code>{appUrl}</code> is not valid.</p>
        <Link href="/shopkeeper">← Back to dashboard</Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={`${styles.toolbar} noPrint`}>
        <Link href="/shopkeeper" className={styles.back}>
          ← Dashboard
        </Link>
        <Link href={`/shopkeeper/tags/${id}/print`} className={styles.printBtn}>
          Print tag
        </Link>
      </div>
      <div className={`${styles.tagWrap} printArea`}>
        <PrintableItemTag item={item!} publicUrl={publicUrl} />
      </div>
    </div>
  );
}
