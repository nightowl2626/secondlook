"use client";

import { useEffect } from "react";
import { useShopperPersistenceContext } from "./ShopperPersistenceProvider";

export function RecordBrowsed({ itemId }: { itemId: string }) {
  const { recordBrowsed } = useShopperPersistenceContext();
  useEffect(() => {
    recordBrowsed(itemId);
  }, [itemId, recordBrowsed]);
  return null;
}
