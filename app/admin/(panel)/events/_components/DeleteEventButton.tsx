"use client";

import ConfirmDelete from "@/components/admin/ConfirmDelete";
import { deleteEvent } from "../actions";

export default function DeleteEventButton({ id, title }: { id: string; title: string }) {
  return <ConfirmDelete title={`Delete "${title}"?`} action={() => deleteEvent(id)} />;
}
