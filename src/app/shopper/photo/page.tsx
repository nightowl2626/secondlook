import { Suspense } from "react";
import { ShopperPhotoForm } from "@/features/shopper/ShopperPhotoForm";

export const metadata = { title: "Your Photo · Try the Rack" };

export default function ShopperPhotoPage() {
  return (
    <Suspense>
      <ShopperPhotoForm />
    </Suspense>
  );
}
