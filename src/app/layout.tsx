import type { Metadata } from "next";
import "./globals.css";
import { AppHeader } from "@/components/shared/AppHeader";
import { ShopperSessionProvider } from "@/features/shopper/ShopperSessionProvider";
import { ShopperPersistenceProvider } from "@/features/shopper/ShopperPersistenceProvider";
import { RackProvider } from "@/features/rack/RackProvider";

export const metadata: Metadata = {
  title: "Try the Rack — Virtual Try-On for Consignment",
  description:
    "Scan a garment's QR code to virtually try it on before the fitting room. Powered by YouCam.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ShopperPersistenceProvider>
          <ShopperSessionProvider>
            <RackProvider>
              <AppHeader />
              <main>{children}</main>
            </RackProvider>
          </ShopperSessionProvider>
        </ShopperPersistenceProvider>
      </body>
    </html>
  );
}
