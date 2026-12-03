"use client";

import { useState, useTransition } from "react";
import type { OrderRow } from "@/lib/shop";
import { cancelOrder, completePayment, requestCancellation } from "./actions";

const primary = "bg-[#4A5DF9] px-4 py-2 text-sm font-medium text-white disabled:opacity-60";
const secondary = "border border-gray-300 px-4 py-2 text-sm text-[#1E1E1E] disabled:opacity-60";

/** What a customer can do with one of their orders. */
export default function OrderCustomerActions({ order }: { order: OrderRow }) {
  const [step, setStep] = useState<"idle" | "confirm">("idle");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<{ ok?: boolean; error?: string } | void>) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result?.error) setError(result.error);
      else setStep("idle");
    });
  };

  let body: React.ReactNode = null;

  if (order.status === "pending") {
    body =
      step === "confirm" ? (
        <>
          <p className="text-gray-600">Cancel this order? Nothing has been charged.</p>
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => run(() => cancelOrder(order.id))} className={primary}>
              {pending ? "Cancelling…" : "Yes, cancel it"}
            </button>
            <button type="button" disabled={pending} onClick={() => setStep("idle")} className={secondary}>
              Keep it
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-gray-500">Not paid yet. The payment page stays open for about 30 minutes.</p>
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => run(() => completePayment(order.id))} className={primary}>
              {pending ? "Opening…" : "Complete payment"}
            </button>
            <button type="button" disabled={pending} onClick={() => setStep("confirm")} className={secondary}>
              Cancel order
            </button>
          </div>
        </>
      );
  } else if (order.status === "paid" && order.cancelRequestedAt) {
    body = <p className="text-amber-800">Cancellation requested. The club will contact you and refund the order.</p>;
  } else if (order.status === "paid" && !order.fulfilledAt) {
    body =
      step === "confirm" ? (
        <div className="w-full space-y-2">
          <label className="block space-y-1">
            <span className="text-gray-600">Why do you want to cancel? (optional)</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              rows={2}
              className="w-full border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#4A5DF9]"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => requestCancellation(order.id, reason))}
              className={primary}
            >
              {pending ? "Sending…" : "Send request"}
            </button>
            <button type="button" disabled={pending} onClick={() => setStep("idle")} className={secondary}>
              Back
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-gray-500">Changed your mind? The club can cancel and refund it before it ships.</p>
          <button type="button" onClick={() => setStep("confirm")} className={secondary}>
            Request cancellation
          </button>
        </>
      );
  } else if (order.status === "cancelled") {
    body = <p className="text-gray-500">This order was cancelled. You were not charged.</p>;
  } else if (order.status === "refunded" || order.status === "partially_refunded") {
    body = <p className="text-gray-500">Refunds usually reach your card within 5 to 10 business days.</p>;
  }

  if (!body) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-3">
      {body}
      {error && (
        <p role="alert" className="w-full text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
