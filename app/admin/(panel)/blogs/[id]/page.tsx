import { notFound } from "next/navigation";
import { z } from "zod";
import { serverDb } from "@/lib/supabase/server";
import { BLOG_COLUMNS, type BlogRow } from "@/lib/types";
import { requireAdmin } from "@/lib/admin-auth";
import BlogForm from "../_components/BlogForm";
import { updateBlog } from "../actions";

export default async function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const db = await serverDb();
  const { data } = await db.from("blogs").select(BLOG_COLUMNS).eq("id", id).maybeSingle().throwOnError();
  const blog = data as unknown as BlogRow | null;
  if (!blog) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Edit post</h1>
      <BlogForm action={updateBlog.bind(null, id)} blog={blog} submitLabel="Save changes" />
    </div>
  );
}
