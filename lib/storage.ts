import "server-only";
import { serverDb } from "@/lib/supabase/server";
import { supabaseUrl } from "@/lib/supabase/env";

export const MEDIA_BUCKET = "media";
const FOLDERS = ["blog/", "events/", "members/", "products/"];

// Public URL → object path, or null if the URL isn't one of our uploads.
function pathFromUrl(url: string) {
  const base = `${supabaseUrl().replace(/\/$/, "")}/storage/v1/object/public/${MEDIA_BUCKET}/`;
  if (!url.startsWith(base)) return null;
  const path = url.slice(base.length);
  return FOLDERS.some((f) => path.startsWith(f)) ? path : null;
}

// Deletes an uploaded image by its public URL. Ignores /public paths and foreign hosts; never throws.
export async function deleteImage(url: string | null | undefined) {
  if (!url) return;
  const path = pathFromUrl(url);
  if (!path) return;

  const db = await serverDb();
  const { error } = await db.storage.from(MEDIA_BUCKET).remove([path]);
  if (error) console.error("deleteImage failed", path, error);
}
