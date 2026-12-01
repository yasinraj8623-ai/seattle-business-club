"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverDb } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin-auth";
import { eventSchema } from "@/lib/event-validation";
import { deleteImage } from "@/lib/storage";

export type EventState = { ok: boolean; errors?: Record<string, string>; message?: string };
export type ActionResult = { ok: true } | { ok: false; error: string };

function parse(formData: FormData) {
  const parsed = eventSchema.safeParse({
    ...Object.fromEntries(formData),
    published: formData.get("published") === "on",
  });

  if (parsed.success) return { data: parsed.data, errors: null };

  const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
  const errors = Object.fromEntries(Object.entries(fieldErrors).map(([k, v]) => [k, v[0]]));
  return { data: null, errors };
}

function toValues(d: NonNullable<ReturnType<typeof parse>["data"]>) {
  return {
    title: d.title,
    date: d.date,
    start_time: d.startTime,
    end_time: d.endTime,
    location: d.location,
    image: d.image,
    badge: d.badge,
    published: d.published,
    ...(d.slug && { slug: d.slug }), // empty: the database generates one, or keeps the current one
    summary: d.summary,
    address: d.address || null,
    price_cents: d.price === "" ? null : Math.round(Number(d.price) * 100),
    capacity: d.capacity === "" ? null : Number(d.capacity),
    organizer: d.organizer || null,
    content_json: JSON.parse(d.contentJson) as Record<string, unknown>,
    content_html: d.contentHtml,
  };
}

const isUniqueViolation = (err: unknown) => (err as { code?: string })?.code === "23505";

function refresh() {
  revalidatePath("/admin/events");
  revalidatePath("/"); // landing page Upcoming Events
  revalidatePath("/events");
  revalidatePath("/events/[slug]", "page");
}

export async function createEvent(_prev: EventState, formData: FormData): Promise<EventState> {
  await requireAdmin();
  const { data, errors } = parse(formData);
  if (!data) return { ok: false, errors };

  try {
    const db = await serverDb();
    await db.from("events").insert(toValues(data)).throwOnError();
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, errors: { slug: "This slug is already in use" } };
    console.error("createEvent failed", err);
    return { ok: false, message: "Could not create event. Try again." };
  }

  refresh();
  redirect("/admin/events");
}

export async function updateEvent(id: string, _prev: EventState, formData: FormData): Promise<EventState> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Invalid event." };

  const { data, errors } = parse(formData);
  if (!data) return { ok: false, errors };

  try {
    const db = await serverDb();
    const { data: existing } = await db.from("events").select("image").eq("id", id).maybeSingle().throwOnError();

    await db.from("events").update(toValues(data)).eq("id", id).throwOnError();

    // Only after the DB update succeeded: drop the replaced image.
    if (existing && existing.image !== data.image) await deleteImage(existing.image);
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, errors: { slug: "This slug is already in use" } };
    console.error("updateEvent failed", err);
    return { ok: false, message: "Could not save changes. Try again." };
  }

  refresh();
  redirect("/admin/events");
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid event." };

  try {
    const db = await serverDb();
    const { data: row } = await db.from("events").delete().eq("id", id).select("image").maybeSingle().throwOnError();
    await deleteImage(row?.image); // delete the row first, so a failed file delete never leaves a broken event
  } catch (err) {
    console.error("deleteEvent failed", err);
    return { ok: false, error: "Could not delete event." };
  }

  refresh();
  return { ok: true };
}
