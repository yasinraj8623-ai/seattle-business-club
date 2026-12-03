"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/shadcn/button";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/shadcn/sheet";
import { formatMoney, orderCode, type OrderRow } from "@/lib/shop";
import { cancelPending, dismissCancelRequest, markFulfilled, refund } from "../actions";

function RefundForm({ order, cancel, close }: { order: OrderRow; cancel: boolean; close: () => void }) {
  const remaining = order.totalCents - order.refundedCents;
  const [full, setFull] = useState(true);
  const [amount, setAmount] = useState("");
  // Unshipped items are still on the shelf; shipped ones may not come back.
  const [restock, setRestock] = useState(!order.fulfilledAt && !order.restocked);
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const cents = full ? remaining : Math.round(Number(amount) * 100);
  const valid = full || (/^\d{1,6}(\.\d{1,2})?$/.test(amount) && cents >= 1 && cents <= remaining);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setError(null);
    startTransition(async () => {
      const result = await refund({ orderId: order.id, amountCents: cents, restock: full && restock, notify });
      if (result.ok) close();
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 p-4 text-sm">
      <dl className="grid grid-cols-2 gap-2 border bg-gray-50 p-3">
        <dt className="text-gray-500">Paid</dt>
        <dd className="text-right">{formatMoney(order.totalCents)}</dd>
        <dt className="text-gray-500">Already refunded</dt>
        <dd className="text-right">{formatMoney(order.refundedCents)}</dd>
        <dt className="font-medium">Can still refund</dt>
        <dd className="text-right font-medium">{formatMoney(remaining)}</dd>
      </dl>

      {order.cancelRequestedAt && (
        <p className="border border-amber-200 bg-amber-50 p-3 text-amber-900">
          The customer asked to cancel{order.cancelReason ? `: “${order.cancelReason}”` : "."}
        </p>
      )}

      {!cancel && (
        <fieldset className="space-y-2">
          <legend className="mb-2 font-medium">Amount</legend>
          <label className="flex items-center gap-2">
            <input type="radio" checked={full} onChange={() => setFull(true)} className="size-4" />
            Full refund ({formatMoney(remaining)})
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={!full} onChange={() => setFull(false)} className="size-4" />
            Partial refund
          </label>
          {!full && (
            <div className="space-y-1.5 pl-6">
              <Label htmlFor="refund-amount">Amount in USD</Label>
              <Input
                id="refund-amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value.trim())}
                inputMode="decimal"
                placeholder="e.g. 10.00"
                autoFocus
                aria-invalid={amount !== "" && !valid}
                className="max-w-40"
              />
            </div>
          )}
        </fieldset>
      )}

      {full && !order.restocked && (
        <label className="flex items-start gap-2">
          <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="mt-0.5 size-4" />
          <span>
            Put the items back in stock
            <span className="block text-xs text-gray-500">
              {order.fulfilledAt ? "Only if the items were returned and can be sold again." : "Not shipped, so they are still here."}
            </span>
          </span>
        </label>
      )}
      {!full && <p className="text-xs text-gray-500">A partial refund doesn&rsquo;t change stock. Adjust it in Inventory if needed.</p>}

      <label className="flex items-center gap-2">
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="size-4" />
        Email the customer
      </label>

      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <p className="text-xs text-gray-500">The money goes back through Stripe. This can&rsquo;t be undone.</p>
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" disabled={pending || !valid}>
          {pending ? "Refunding…" : `${cancel ? "Cancel & refund" : "Refund"} ${valid ? formatMoney(cents) : ""}`}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={close}>
          Back
        </Button>
      </div>
    </form>
  );
}

/** The buttons under an order in Admin → Orders. */
export default function OrderActions({ order }: { order: OrderRow }) {
  const [panel, setPanel] = useState<"refund" | "cancel" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<{ ok: boolean; error?: string } | void>) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result && !result.ok) setError(result.error ?? "Something went wrong.");
      setConfirming(false);
    });
  };

  const refundable = ["paid", "fulfilled", "partially_refunded"].includes(order.status);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {order.status === "pending" &&
          (confirming ? (
            <>
              <span className="text-xs text-gray-600">Cancel and release the stock?</span>
              <Button size="sm" variant="destructive" disabled={pending} onClick={() => run(() => cancelPending(order.id))}>
                {pending ? "Cancelling…" : "Yes, cancel"}
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
                No
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setConfirming(true)}>
              Cancel order
            </Button>
          ))}

        {order.status === "paid" && (
          <>
            <Button size="sm" disabled={pending} onClick={() => run(() => markFulfilled(order.id))}>
              Mark as shipped
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPanel("cancel")}>
              Cancel &amp; refund
            </Button>
          </>
        )}
        {refundable && (
          <Button size="sm" variant="outline" onClick={() => setPanel("refund")}>
            Refund
          </Button>
        )}
        {order.cancelRequestedAt && refundable && (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => dismissCancelRequest(order.id))}>
            Dismiss request
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

      <Sheet open={panel !== null} onOpenChange={(open) => !open && setPanel(null)}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md">
          <SheetHeader className="border-b">
            <SheetTitle>
              {panel === "cancel" ? "Cancel & refund" : "Refund"} order {orderCode(order.orderNumber)}
            </SheetTitle>
            <SheetDescription>{order.email ?? "Guest"}</SheetDescription>
          </SheetHeader>
          {panel && <RefundForm order={order} cancel={panel === "cancel"} close={() => setPanel(null)} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
