"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { forgotPassword, signIn, type AuthState } from "@/app/(site)/account/actions";

const input = "w-full border border-gray-300 px-4 py-3 text-sm text-[#1E1E1E] outline-none focus:border-[#4A5DF9]";
const button = "w-full bg-[#4A5DF9] px-4 py-3 text-sm font-medium text-white disabled:opacity-60";

function Fields({ mode, redirectTo }: { mode: "in" | "forgot"; redirectTo: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "in" ? signIn : forgotPassword, {});

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="redirect" value={redirectTo} />
      <input name="email" type="email" required placeholder="Email" autoComplete="email" className={input} />
      {mode === "in" && (
        <input
          name="password"
          type="password"
          required
          placeholder="Password"
          autoComplete="current-password"
          className={input}
        />
      )}
      {state.message && (
        <p role="alert" className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>
          {state.message}
        </p>
      )}
      <button disabled={pending} className={button}>
        {pending ? "Please wait…" : mode === "in" ? "Sign in" : "Email me a link"}
      </button>
    </form>
  );
}

export default function AuthForm({ redirectTo }: { redirectTo: string }) {
  const [mode, setMode] = useState<"in" | "forgot">("in");

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-medium text-[#1E1E1E]">{mode === "in" ? "Member login" : "Reset password"}</h1>
      <Fields key={mode} mode={mode} redirectTo={redirectTo} />
      <button
        type="button"
        onClick={() => setMode(mode === "in" ? "forgot" : "in")}
        className="text-sm text-[#4A5DF9] underline"
      >
        {mode === "in" ? "Forgot password?" : "Back to sign in"}
      </button>
      <p className="border-t border-gray-200 pt-4 text-sm text-[#1E1E1E]/60">
        Accounts are for club members only.{" "}
        <Link href="/join" className="text-[#4A5DF9] underline">
          Apply to join
        </Link>
      </p>
    </div>
  );
}
