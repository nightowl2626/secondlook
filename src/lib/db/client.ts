import { openDB, type IDBPDatabase } from "idb";
import type { LocalInventoryRecord, ShopperPersistentState } from "@/types/inventory";

const DB_NAME = "secondlook-demo";
const DB_VERSION = 1;

export type SecondLookDB = {
  localItems: {
    key: string;
    value: LocalInventoryRecord & { id: string };
    indexes: { createdAt: string };
  };
  shopperState: {
    key: "singleton";
    value: ShopperPersistentState & { id: "singleton" };
  };
};

let dbPromise: Promise<IDBPDatabase<SecondLookDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<SecondLookDB>> {
  if (typeof window === "undefined") throw new Error("IndexedDB is browser-only");
  if (!dbPromise) {
    dbPromise = openDB<SecondLookDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("localItems")) {
          const store = db.createObjectStore("localItems", { keyPath: "id" });
          store.createIndex("createdAt", "createdAt");
        }
        if (!db.objectStoreNames.contains("shopperState")) {
          db.createObjectStore("shopperState", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export function resetDbInstance() {
  dbPromise = null;
}
