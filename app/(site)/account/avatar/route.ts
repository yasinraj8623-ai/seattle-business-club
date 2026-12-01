import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { secretDb } from "@/lib/supabase/admin";
import { supabaseUrl } from "@/lib/supabase/env";
import { getViewer } from "@/lib/viewer";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 2 * 1024 * 1024;

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

// The signed-in member, and the site itself, only. Returns the member or an error response.
async function member(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return fail("Not allowed.", 403);
  const viewer = await getViewer();
  if (!viewer?.allowed || !viewer.member) return fail("Sign in as a member first.", 401);
  return viewer.member;
}

// Removes a previous photo, but only a file in our own members folder.
async function removeFile(url: string | null) {
  const base = `${supabaseUrl().replace(/\/$/, "")}/storage/v1/object/public/media/`;
  if (!url?.startsWith(`${base}members/`)) return;
  const { error } = await secretDb().storage.from("media").remove([url.slice(base.length)]);
  if (error) console.error("avatar cleanup failed", error);
}

async function save(id: string, photo: string | null) {
  await secretDb().from("members").update({ photo }).eq("id", id).throwOnError();
}

export async function POST(request: Request) {
  const who = await member(request);
  if (who instanceof NextResponse) return who;

  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return fail("Choose an image.");
  const ext = EXT[file.type];
  if (!ext) return fail("Use a JPEG, PNG or WebP image.");
  if (file.size > MAX_BYTES) return fail("The image must be under 2 MB.");

  try {
    const bucket = secretDb().storage.from("media");
    const path = `members/${new Date().getUTCFullYear()}/${randomUUID()}.${ext}`;
    const { error } = await bucket.upload(path, file, { contentType: file.type });
    if (error) throw error;
    const url = bucket.getPublicUrl(path).data.publicUrl;
    await save(who.id, url);
    await removeFile(who.photo);
    return NextResponse.json({ url });
  } catch (err) {
    console.error("avatar upload failed", err);
    return fail("Upload failed. Try again.", 500);
  }
}

export async function DELETE(request: Request) {
  const who = await member(request);
  if (who instanceof NextResponse) return who;

  try {
    await save(who.id, null);
    await removeFile(who.photo);
    return NextResponse.json({ url: null });
  } catch (err) {
    console.error("avatar removal failed", err);
    return fail("Could not remove the photo.", 500);
  }
}
