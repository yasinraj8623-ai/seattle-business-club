"use client";

import React, { startTransition, useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/shadcn/button";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { Textarea } from "@/components/ui/shadcn/textarea";
import CoverImageField from "@/app/admin/_components/CoverImageField";
import { MEMBER_STATUSES, MEMBER_TIERS, type MemberRow } from "@/lib/members";
import type { MemberState } from "../actions";

type Props = {
  action: (prev: MemberState, formData: FormData) => Promise<MemberState>;
  member?: Partial<MemberRow>;
  submitLabel: string;
};

type TextName = Exclude<keyof MemberRow, "id" | "memberNumber" | "userId">;

const selectClass =
  "h-8 w-full border border-input bg-transparent px-2.5 text-sm capitalize outline-none focus-visible:border-ring";

export default function MemberForm({ action, member, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState<MemberState, FormData>(action, { ok: false });
  const err = state.errors ?? {};

  // Submit manually so React doesn't reset the fields when validation fails.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  const wrap = (name: TextName, label: string, control: React.ReactNode) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {control}
      {err[name] && <p className="text-xs text-red-600">{err[name]}</p>}
    </div>
  );
  const input = (name: TextName, label: string, props: React.ComponentProps<typeof Input> = {}) =>
    wrap(name, label, <Input id={name} name={name} defaultValue={member?.[name] ?? ""} {...props} />);
  const area = (name: TextName, label: string) =>
    wrap(name, label, <Textarea id={name} name={name} rows={3} defaultValue={member?.[name] ?? ""} />);
  const select = (name: "tier" | "status", label: string, options: readonly string[]) =>
    wrap(
      name,
      label,
      <select id={name} name={name} defaultValue={member?.[name] ?? options[0]} className={selectClass}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>,
    );

  const legend = "mb-4 text-sm font-semibold";
  const two = "grid gap-4 sm:grid-cols-2";

  return (
    <form onSubmit={onSubmit} className="max-w-4xl space-y-8 border bg-white p-6">
      <input type="hidden" name="applicationId" value={member?.applicationId ?? ""} />

      <fieldset className="space-y-4">
        <legend className={legend}>Person</legend>
        <div className={two}>
          {input("fullName", "Full name", { required: true })}
          {input("email", "Email", { type: "email", required: true })}
          {input("phone", "Phone")}
          {input("city", "City")}
        </div>
        {area("bio", "Short bio")}
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Photo</p>
          <CoverImageField name="photo" folder="members" defaultValue={member?.photo ?? ""} error={err.photo} />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className={legend}>Business</legend>
        <div className={two}>
          {input("jobTitle", "Job title")}
          {input("company", "Company")}
          {input("industry", "Industry")}
          {input("website", "Website")}
          {input("linkedin", "LinkedIn")}
          {input("instagram", "Instagram")}
        </div>
        {area("offering", "Can help others with")}
        {area("lookingFor", "Looking for")}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className={legend}>Membership</legend>
        <div className={two}>
          {select("tier", "Tier", MEMBER_TIERS)}
          {select("status", "Status", MEMBER_STATUSES)}
          {input("joinedOn", "Joined on", { type: "date", required: true })}
          {input("renewsOn", "Renews on (optional)", { type: "date" })}
        </div>
        {area("notes", "Internal notes (admins only)")}
      </fieldset>

      {state.message && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        <Link href="/admin/members" className="text-sm text-gray-600 underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
