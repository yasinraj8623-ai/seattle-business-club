"use client";

import React, { startTransition, useActionState, useCallback, useRef, useState } from "react";
import Link from "next/link";
import type { NodeJSON } from "prosekit/core";
import BlogEditor, { type BlogEditorInstance } from "../../blogs/_components/BlogEditor";
import { Textarea } from "@/components/ui/shadcn/textarea";
import { Button } from "@/components/ui/shadcn/button";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { EVENT_BADGES, type EventDetailRow } from "@/lib/types";
import { BADGE_LABEL } from "@/lib/events";
import { EventState } from "../actions";
import CoverImageField from "@/app/admin/_components/CoverImageField";

type Props = {
  action: (prev: EventState, formData: FormData) => Promise<EventState>;
  event?: EventDetailRow;
  submitLabel: string;
};

const selectClass =
  "h-8 w-full border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring";

function Field({
  label,
  name,
  error,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function EventForm({ action, event, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState<EventState, FormData>(action, { ok: false });
  const err = state.errors ?? {};
  const editorRef = useRef<BlogEditorInstance | null>(null);
  const [uploading, setUploading] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const handleReady = useCallback((editor: BlogEditorInstance) => {
    editorRef.current = editor;
  }, []);

  // Submit manually so React doesn't reset the fields when validation fails.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const editor = editorRef.current;
    if (!editor) return;

    const raw = editor.getDocHTML();
    const html = raw.startsWith("<div>") && raw.endsWith("</div>") ? raw.slice(5, -6) : raw;
    if (html.includes('src="blob:')) {
      setClientError("An image is still uploading. Wait for it to finish, then save.");
      return;
    }
    setClientError(null);

    const fd = new FormData(e.currentTarget);
    fd.set("contentJson", JSON.stringify(editor.getDocJSON()));
    fd.set("contentHtml", html);
    startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={onSubmit} className="max-w-4xl space-y-5 border bg-white p-6">
      <Field label="Title" name="title" error={err.title}>
        <Input id="title" name="title" defaultValue={event?.title} required />
      </Field>

      <Field label="Slug (optional, used in the page address)" name="slug" error={err.slug}>
        <Input id="slug" name="slug" defaultValue={event?.slug} placeholder="founders-mixer" />
      </Field>

      <Field label="Short summary" name="summary" error={err.summary}>
        <Textarea id="summary" name="summary" rows={3} defaultValue={event?.summary} required maxLength={300} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Date" name="date" error={err.date}>
          <Input id="date" name="date" type="date" defaultValue={event?.date} required />
        </Field>
        <Field label="Start" name="startTime" error={err.startTime}>
          <Input id="startTime" name="startTime" type="time" defaultValue={event?.startTime.slice(0, 5)} required />
        </Field>
        <Field label="End" name="endTime" error={err.endTime}>
          <Input id="endTime" name="endTime" type="time" defaultValue={event?.endTime.slice(0, 5)} required />
        </Field>
      </div>

      <Field label="Location" name="location" error={err.location}>
        <Input id="location" name="location" defaultValue={event?.location} required />
      </Field>

      <Field label="Street address (optional)" name="address" error={err.address}>
        <Input id="address" name="address" defaultValue={event?.address ?? ""} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price in USD (0 = free)" name="price" error={err.price}>
          <Input
            id="price"
            name="price"
            inputMode="decimal"
            defaultValue={event?.priceCents == null ? "" : event.priceCents / 100}
          />
        </Field>
        <Field label="Capacity (optional)" name="capacity" error={err.capacity}>
          <Input id="capacity" name="capacity" inputMode="numeric" defaultValue={event?.capacity ?? ""} />
        </Field>
        <Field label="Organizer (optional)" name="organizer" error={err.organizer}>
          <Input id="organizer" name="organizer" defaultValue={event?.organizer ?? ""} />
        </Field>
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium">Full details (agenda, speakers, photos)</p>
        <BlogEditor
          initialContent={(event?.contentJson ?? undefined) as NodeJSON | undefined}
          onReady={handleReady}
          onBusyChange={setUploading}
        />
        {(err.contentJson || err.contentHtml) && (
          <p className="text-xs text-red-600">{err.contentJson ?? err.contentHtml}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium">Event image</p>
        <CoverImageField name="image" folder="events" defaultValue={event?.image} error={err.image} />
      </div>

      <div className="max-w-xs">
        <Field label="Badge" name="badge" error={err.badge}>
          <select id="badge" name="badge" defaultValue={event?.badge ?? "limited_seats"} className={selectClass}>
            {EVENT_BADGES.map((b) => (
              <option key={b} value={b}>
                {BADGE_LABEL[b]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" defaultChecked={event?.published ?? true} className="size-4" />
        Published (visible on the website)
      </label>

      {(clientError || state.message) && (
        <p role="alert" className="text-sm text-red-600">
          {clientError ?? state.message}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" data-save disabled={pending || uploading}>
          {uploading ? "Uploading images…" : pending ? "Saving…" : submitLabel}
        </Button>
        <Link href="/admin/events" className="text-sm text-gray-600 underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
