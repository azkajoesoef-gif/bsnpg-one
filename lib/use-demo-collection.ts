"use client";

import { useEffect, useState } from "react";

export function useDemoCollection<T>(storageKey: string, initialItems: T[]) {
  const [items, setItems] = useState<T[]>(initialItems);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) setItems(parsed as T[]);
      }
    } catch (error) {
      console.warn("Koleksi simulasi tidak dapat dibaca dari browser.", error);
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch (error) {
      console.warn("Koleksi simulasi tidak dapat disimpan pada browser ini.", error);
    }
  }, [hydrated, items, storageKey]);

  return [items, setItems, hydrated] as const;
}
