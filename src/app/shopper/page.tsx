import { listDemoItems } from "@/lib/items/repository";
import { QrScannerPage } from "@/features/shopper/QrScannerPage";

export const metadata = { title: "Scan · SecondLook" };

export default function ShopperPage() {
  const seeds = listDemoItems();
  return <QrScannerPage seedItems={seeds} />;
}
