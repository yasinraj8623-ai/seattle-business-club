"use client";

import React, { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import CategorySelect from "@/components/admin/CategorySelect";
import { Button } from "@/components/ui/shadcn/button";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { Textarea } from "@/components/ui/shadcn/textarea";
import { uploadImage } from "@/lib/blog-uploader";
import type { CategoryRow, ProductRow } from "@/lib/shop";
import type { ProductState } from "../actions";
import VariantEditor from "./VariantEditor";

type Props = {
  action: (prev: ProductState, formData: FormData) => Promise<ProductState>;
  categories: CategoryRow[];
  product?: ProductRow;
  submitLabel: string;
};

export default function ProductForm({ action, categories, product, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState<ProductState, FormData>(action, { ok: false });
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    setUploadError(null);
    setUploading(true);
    try {
      for (const file of files) {
        const url = await uploadImage(file, undefined, "products");
        setImages((list) => [...list, url]);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  // Submit manually so React doesn't reset the fields when validation fails.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("images", JSON.stringify(images));
    startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-5 border bg-white p-6">
      <div className="space-y-1.5">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={product?.name} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="slug">Slug (optional)</Label>
          <Input id="slug" name="slug" defaultValue={product?.slug} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="categoryId">Category</Label>
          <CategorySelect
            id="categoryId"
            name="categoryId"
            categories={categories}
            noneLabel="No category"
            defaultValue={product?.categoryId}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={5} defaultValue={product?.description} />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Images (the first is the cover)</p>
        <div className="flex flex-wrap gap-3">
          {images.map((url) => (
            <div key={url} className="w-28 space-y-1 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="aspect-square w-full border object-cover" />
              <button
                type="button"
                onClick={() => setImages((l) => l.filter((u) => u !== url))}
                className="text-xs text-gray-600 underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <input type="file" accept="image/*" multiple onChange={onPick} disabled={uploading} className="text-sm" />
        {uploading && <p className="text-xs text-gray-500">Uploading…</p>}
        {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
      </div>

      <VariantEditor variants={product?.variants} images={images} />

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" defaultChecked={product?.published ?? false} className="size-4" />
        Published (on sale in the shop)
      </label>

      {state.message && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending || uploading}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        <Link href="/admin/products" className="text-sm text-gray-600 underline">
          Cancel
        </Link>
      </div>
    </form>
  );
}
