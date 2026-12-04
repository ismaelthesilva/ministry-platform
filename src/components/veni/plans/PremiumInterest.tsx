"use client";
import { useActionState } from "react";
import { registerPremiumInterest } from "@/server/veni/actions";
import { account } from "../strings";

/** Reuses the member's email: it only sets a flag on their account. */
export function PremiumInterest() {
  const [state, action, pending] = useActionState(
    registerPremiumInterest,
    null
  );
  if (state === "ok") return <p role="status">{account.interestDone}</p>;
  return (
    <form action={action}>
      <button className="veni-button" disabled={pending}>
        {account.interestButton}
      </button>
      {state === "error" && <p role="alert">{account.interestError}</p>}
    </form>
  );
}
