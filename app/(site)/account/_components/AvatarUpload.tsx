"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Crops to a centered square and shrinks, so phone photos upload quickly.
async function squareImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(side, 512);
  canvas
    .getContext("2d")!
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("Could not read that image.");
  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

export default function AvatarUpload({ photo, initial }: { photo: string | null; initial: string }) {
  const router = useRouter();
  const [url, setUrl] = useState(photo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(request: () => Promise<Response>) {
    setError(null);
    setBusy(true);
    try {
      const response = await request();
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setUrl(result.url);
      router.refresh();
      window.dispatchEvent(new Event("sbc-account")); // the navbar shows the photo too
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    send(async () => {
      const body = new FormData();
      body.append("file", await squareImage(file));
      return fetch("/account/avatar", { method: "POST", body });
    });
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Your photo" className="size-20 rounded-full object-cover" />
      ) : (
        <span className="flex size-20 items-center justify-center rounded-full bg-[#4A5DF9]/10 text-3xl font-semibold text-[#4A5DF9]">
          {initial}
        </span>
      )}
      <div className="flex gap-3 text-xs">
        <label className="cursor-pointer text-[#4A5DF9] underline">
          {busy ? "Saving…" : url ? "Change" : "Add photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} disabled={busy} className="sr-only" />
        </label>
        {url && !busy && (
          <button
            type="button"
            onClick={() => send(() => fetch("/account/avatar", { method: "DELETE" }))}
            className="text-[#1E1E1E]/60 underline"
          >
            Remove
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
