"use client";

import ConfirmDelete from "@/components/admin/ConfirmDelete";
import { deleteBlog } from "../actions";

export default function DeleteBlogButton({ id, title }: { id: string; title: string }) {
  return <ConfirmDelete title={`Delete "${title}"?`} action={() => deleteBlog(id)} />;
}
