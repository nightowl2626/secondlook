"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./ShopperNav.module.css";

const NAV_ITEMS = [
  { href: "/shopper", label: "Scan", icon: "📷", exact: true },
  { href: "/shopper/browsed", label: "Browsed", icon: "👁", exact: false },
  { href: "/shopper/rack", label: "Rack", icon: "🪝", exact: false },
  { href: "/shopper/fitting-room", label: "Fitting Room", icon: "👗", exact: false },
] as const;

export function ShopperNav() {
  const pathname = usePathname();

  return (
    <nav className={styles.nav}>
      {NAV_ITEMS.map(({ href, label, icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`${styles.item} ${active ? styles.active : ""}`}
          >
            <span className={styles.icon}>{icon}</span>
            <span className={styles.label}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
