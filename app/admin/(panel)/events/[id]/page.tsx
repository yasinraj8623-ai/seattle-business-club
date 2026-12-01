import { notFound } from "next/navigation";
import { z } from "zod";
import { serverDb } from "@/lib/supabase/server";
import { EVENT_DETAIL_COLUMNS, type EventDetailRow } from "@/lib/types";
import { requireAdmin } from "@/lib/admin-auth";
import EventForm from "../_components/EventForm";
import { updateEvent } from "../actions";

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const db = await serverDb();
  const { data } = await db.from("events").select(EVENT_DETAIL_COLUMNS).eq("id", id).maybeSingle().throwOnError();
  const event = data as unknown as EventDetailRow | null;
  if (!event) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Edit event</h1>
      <EventForm action={updateEvent.bind(null, id)} event={event} submitLabel="Save changes" />
    </div>
  );
}
