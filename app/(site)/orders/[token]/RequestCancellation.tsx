"use client";

import { useState, useTransition } from "react";
import { requestCancellationByToken } from "./actions";

export default function RequestCancellation({ token }: { token: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-3">
        <p className="text-gray-500">Changed your mind? The club can cancel and refund it before it ships.</p>
        <button type="button" onClick={() => setOpen(true)} className="border border-gray-300 px-4 py-2 text-sm">
          Request cancellation
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2 border-t border-gray-200 pt-3">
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
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const result = await requestCancellationByToken(token, reason);
              if (!result.ok) setError(result.error ?? "Something went wrong.");
            });
          }}
          className="bg-[#4A5DF9] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send request"}
        </button>
        <button type="button" disabled={pending} onClick={() => setOpen(false)} className="border border-gray-300 px-4 py-2 text-sm">
          Back
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
