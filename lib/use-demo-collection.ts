"use client";

import { useEffect, useState } from "react";

export function useDemoCollection<T>(storageKey: string, initialItems: T[]) {
  const [items, setItems] = useState<T[]>(initialItems);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    const restore = () => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed)) setItems(parsed as T[]);
        }
      } catch (error) {
        console.warn("Koleksi simulasi tidak dapat dibaca dari browser.", error);
      }
      setHydrated(true);
    };
    const timer = window.setTimeout(restore, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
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
