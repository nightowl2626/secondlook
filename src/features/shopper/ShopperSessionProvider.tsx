"use client";

import React, { createContext, useCallback, useRef, useState } from "react";
import type { FittingDecision, ShopperPhoto, ShopperSessionValue } from "@/types/vto";

export const ShopperSessionContext = createContext<ShopperSessionValue | null>(null);

export function ShopperSessionProvider({ children }: { children: React.ReactNode }) {
  const [photo, setPhotoState] = useState<ShopperPhoto | null>(null);
  const [decisions, setDecisions] = useState<Record<string, FittingDecision | undefined>>({});
  const prevUrlRef = useRef<string | null>(null);

  const setPhoto = useCallback((file: File) => {
    if (prevUrlRef.current) {
      URL.revokeObjectURL(prevUrlRef.current);
    }
    const previewUrl = URL.createObjectURL(file);
    prevUrlRef.current = previewUrl;
    setPhotoState({ file, previewUrl });
  }, []);

  const clearPhoto = useCallback(() => {
    if (prevUrlRef.current) {
      URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = null;
    }
    setPhotoState(null);
  }, []);

  const setDecision = useCallback((itemId: string, decision: FittingDecision) => {
    setDecisions((prev) => ({ ...prev, [itemId]: decision }));
  }, []);

  return (
    <ShopperSessionContext.Provider value={{ photo, setPhoto, clearPhoto, decisions, setDecision }}>
      {children}
    </ShopperSessionContext.Provider>
  );
}
