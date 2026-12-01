"use client";

import { useState, useTransition } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/shadcn/alert-dialog";
import { Button } from "@/components/ui/shadcn/button";

type Result = { ok: true } | { ok: false; error: string } | void;

type Props = {
  title: string;
  action: () => Promise<Result>;
  description?: string;
  className?: string;
  // Controlled use (opened from a menu): no trigger button of its own.
  open?: boolean;
  onClose?: () => void;
};

/** A "Delete" button that asks first. Errors stay in the dialog, so they are never lost. */
export default function ConfirmDelete({
  title,
  action,
  description = "This can't be undone.",
  className,
  open: controlled,
  onClose,
}: Props) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlled ?? ownOpen;
  const setOpen = (next: boolean) => {
    setOwnOpen(next);
    if (!next) onClose?.();
  };
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result && !result.ok) setError(result.error);
      else setOpen(false);
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(null);
      }}
    >
      {controlled === undefined && (
        <AlertDialogTrigger render={<Button type="button" variant="destructive" size="sm" className={className} />}>
          Delete
        </AlertDialogTrigger>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button type="button" variant="destructive" disabled={pending} onClick={confirmDelete}>
            {pending ? "Deleting…" : "Yes, delete"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
