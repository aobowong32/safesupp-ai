"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SavedSupplement } from "@/lib/types";

const STORAGE_KEY = "safesupp-ai:my-list:v1";

function isValidItem(x: unknown): x is SavedSupplement {
  const o = x as Partial<SavedSupplement> | null;
  return !!o && typeof o.id === "string" && typeof o.product_name === "string" && Array.isArray(o.key_ingredients);
}

/** 「我的保健品清單」：存於瀏覽器 localStorage，無需登入或後端資料庫 */
export function useMyList() {
  const [list, setList] = useState<SavedSupplement[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const firstWrite = useRef(true);

  // 首次載入：讀取 localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setList(parsed.filter(isValidItem));
        }
      }
    } catch {
      // localStorage 不可用（私密瀏覽等）→ 靜靜用記憶體版本
    }
    setHydrated(true);
  }, []);

  // 清單變動：寫回 localStorage
  useEffect(() => {
    if (!hydrated) return;
    if (firstWrite.current) {
      firstWrite.current = false;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore quota / privacy errors
    }
  }, [list, hydrated]);

  const add = useCallback((item: SavedSupplement) => {
    setList((prev) => {
      // 同一產品不可重複加入（用 id 或 product_name 比對）
      if (prev.some((x) => x.id === item.id || x.product_name === item.product_name)) {
        return prev;
      }
      return [...prev, item];
    });
  }, []);

  const remove = useCallback((id: string) => {
    setList((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const clear = useCallback(() => setList([]), []);

  return { list, hydrated, add, remove, clear };
}
