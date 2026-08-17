import Image from "next/image";
import type { ConsignmentItem } from "@/types/inventory";
import styles from "./ItemHero.module.css";

type Props = { item: ConsignmentItem };

export function ItemHero({ item }: Props) {
  return (
    <div className={styles.hero}>
      <Image
        src={item.vtoReferenceImage}
        alt={`${item.brand} ${item.name}`}
        width={500}
        height={625}
        className={styles.image}
        priority
        unoptimized
      />
    </div>
  );
}
