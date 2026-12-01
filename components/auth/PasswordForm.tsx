"use client";

import { useActionState } from "react";
import { setPassword, type AuthState } from "@/app/(site)/account/actions";

const input = "w-full border border-gray-300 px-4 py-3 text-sm text-[#1E1E1E] outline-none focus:border-[#4A5DF9]";

export default function PasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(setPassword, {});

  return (
    <form action={action} className="space-y-3">
      <input name="password" type="password" required minLength={8} placeholder="New password" autoComplete="new-password" className={input} />
      <input name="confirm" type="password" required minLength={8} placeholder="Repeat password" autoComplete="new-password" className={input} />
      {state.message && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}
      <button disabled={pending} className="w-full bg-[#4A5DF9] px-4 py-3 text-sm font-medium text-white disabled:opacity-60">
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
