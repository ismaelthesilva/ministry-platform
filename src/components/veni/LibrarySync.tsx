"use client";
import { useEffect } from "react";
import { connect } from "./libraryStore";

/** Syncs on load, when the connection returns and when the tab is shown again. */
export function LibrarySync({ userId }: { userId: string | null }) {
  useEffect(() => {
    const sync = () => void connect(userId);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    sync();
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId]);
  return null;
}
