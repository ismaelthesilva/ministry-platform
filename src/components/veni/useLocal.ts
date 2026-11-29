"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";

const listeners = new Map<string, Set<() => void>>();

function subscribe(key: string, cb: () => void) {
  const set = listeners.get(key) ?? new Set();
  set.add(cb);
  listeners.set(key, set);
  const onStorage = (e: StorageEvent) => {
    if (e.key === key) cb(); // another tab changed it
  };
  window.addEventListener("storage", onStorage);
  return () => {
    set.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked
  }
}

const noopSubscribe = () => () => {};

/**
 * localStorage-backed state. Renders `initial` on the server and during hydration
 * (so markup matches), then switches to the stored value. Safe if storage is blocked.
 */
export function useLocal<T>(key: string, initial: T) {
  const raw = useSyncExternalStore(
    useCallback((cb) => subscribe(key, cb), [key]),
    () => readRaw(key),
    () => null
  );
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const value = useMemo<T>(() => {
    if (raw === null) return initial;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return initial; // corrupt value
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const current = readRaw(key);
      let prev = initial;
      try {
        if (current !== null) prev = JSON.parse(current) as T;
      } catch {
        /* keep initial */
      }
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        /* ignore */
      }
      listeners.get(key)?.forEach((cb) => cb());
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );

  return [value, set, ready] as const;
}

export interface LastRead {
  lang: "pt" | "en";
  book: string;
  chapter: number;
  path: string;
}
export const useLastRead = () => useLocal<LastRead | null>("veni:last", null);

export interface SavedBookmark {
  lang: "pt" | "en";
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
}
export const useBookmarks = () =>
  useLocal<SavedBookmark[]>("veni:bookmarks", []);

export const sameBookmark = (a: SavedBookmark, b: SavedBookmark) =>
  a.book === b.book &&
  a.chapter === b.chapter &&
  a.verseStart === b.verseStart &&
  a.verseEnd === b.verseEnd;
