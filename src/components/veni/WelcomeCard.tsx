"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { account } from "./strings";

const KEY = "veni.welcome.dismissed";
const noop = () => () => {};

/** Shown once after sign-up (`/bible?welcome=1`) unless dismissed. */
export function WelcomeCard() {
  const show = useSyncExternalStore(
    noop,
    () => {
      if (new URLSearchParams(window.location.search).get("welcome") !== "1")
        return false;
      try {
        return localStorage.getItem(KEY) !== "1";
      } catch {
        return true;
      }
    },
    () => false
  );
  const [dismissed, setDismissed] = useState(false);
  if (!show || dismissed) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* private mode: it just shows again next time */
    }
    setDismissed(true);
  };

  return (
    <section className="veni-welcome" aria-label={account.welcomeTitle}>
      <p>
        <strong>{account.welcomeTitle}</strong> {account.welcomeBody}
      </p>
      <div className="veni-welcome-actions">
        <Link
          href="/bible/me/profile"
          className="veni-button"
          onClick={dismiss}
        >
          {account.welcomeProfile}
        </Link>
        <button type="button" className="veni-link-btn" onClick={dismiss}>
          {account.welcomeLater}
        </button>
      </div>
    </section>
  );
}
