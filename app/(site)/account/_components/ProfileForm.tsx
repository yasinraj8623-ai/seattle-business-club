"use client";

import React, { useActionState } from "react";
import type { MemberRow } from "@/lib/members";
import { updateProfile, type AuthState } from "../actions";

const input = "w-full border border-gray-300 px-3 py-2 text-sm text-[#1E1E1E] outline-none focus:border-[#4A5DF9]";

export default function ProfileForm({ member }: { member: MemberRow }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(updateProfile, {});

  const short: [string, string, string | null][] = [
    ["phone", "Phone", member.phone],
    ["city", "City", member.city],
    ["job_title", "Job title", member.jobTitle],
    ["company", "Company", member.company],
    ["industry", "Industry", member.industry],
    ["website", "Website", member.website],
    ["linkedin", "LinkedIn", member.linkedin],
    ["instagram", "Instagram", member.instagram],
  ];
  const long: [string, string, string | null][] = [
    ["bio", "About you", member.bio],
    ["offering", "I can help others with", member.offering],
    ["looking_for", "I'm looking for", member.lookingFor],
  ];

  // onSubmit instead of action, so React doesn't reset the fields after saving.
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        React.startTransition(() => action(data));
      }}
      className="space-y-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {short.map(([name, label, value]) => (
          <label key={name} className="space-y-1 text-sm text-[#1E1E1E]">
            <span>{label}</span>
            <input name={name} defaultValue={value ?? ""} className={input} />
          </label>
        ))}
      </div>
      {long.map(([name, label, value]) => (
        <label key={name} className="block space-y-1 text-sm text-[#1E1E1E]">
          <span>{label}</span>
          <textarea name={name} rows={3} defaultValue={value ?? ""} className={input} />
        </label>
      ))}
      {state.message && (
        <p role="status" className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>
          {state.message}
        </p>
      )}
      <button disabled={pending} className="bg-[#4A5DF9] px-6 py-3 text-sm font-medium text-white disabled:opacity-60">
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
