"use client";

import { useState, useTransition } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/shadcn/button";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/shadcn/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/shadcn/sheet";
import { setStock } from "../actions";

const ACTIONS = [
  { value: "adjust", label: "Add or remove" },
  { value: "set", label: "Set stock to" },
];

type Props = {
  id: string;
  name: string; // "Club Tee · Blue / M"
  sku: string | null;
  stock: number;
  onSaved: (stock: number) => void;
};

function UpdateForm({ id, stock, onSaved, close }: Props & { close: () => void }) {
  const [action, setAction] = useState("adjust");
  const [quantity, setQuantity] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const valid = (action === "adjust" ? /^[+-]?\d{1,6}$/ : /^\d{1,6}$/).test(quantity);
  const next = valid ? (action === "adjust" ? stock + Number(quantity) : Number(quantity)) : null;
  const belowZero = next !== null && next < 0;
  const canSave = next !== null && !belowZero && next !== stock;

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setError(null);
    startTransition(async () => {
      // "stock" is what the admin is looking at; the save is refused if it has changed since.
      const result = await setStock(id, stock, next);
      if (result.stock !== undefined) onSaved(result.stock);
      if (result.ok) close();
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={save} className="space-y-4 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="stock-action">Action</Label>
          <Select
            value={action}
            onValueChange={(value) => {
              setAction(String(value));
              setQuantity("");
              setError(null);
            }}
            items={ACTIONS}
          >
            <SelectTrigger id="stock-action" className="w-full bg-white text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {ACTIONS.map((a) => (
                <SelectItem key={a.value} value={a.value} className="py-2.5 text-sm">
                  {a.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="stock-quantity">Quantity</Label>
          <Input
            id="stock-quantity"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value.trim())}
            placeholder={action === "adjust" ? "e.g. 10 or -3" : "e.g. 25"}
            inputMode={action === "set" ? "numeric" : "text"}
            autoComplete="off"
            autoFocus
            aria-invalid={quantity !== "" && (!valid || belowZero)}
          />
        </div>
      </div>

      <p role="status" className={`text-sm ${belowZero ? "text-red-600" : "text-gray-600"}`}>
        {belowZero
          ? `There are only ${stock} in stock.`
          : quantity !== "" && !valid
            ? "Enter a whole number."
            : `Stock: ${stock}${next === null ? "" : ` → ${next}`}`}
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending || !canSave}>
          {pending ? "Saving…" : "Update stock"}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default function StockUpdate(props: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        title="Update stock"
        aria-label={`Update stock for ${props.name}`}
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal />
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
          <SheetHeader className="border-b">
            <SheetTitle>{props.name}</SheetTitle>
            <SheetDescription>{props.sku ?? "No SKU"}</SheetDescription>
          </SheetHeader>
          {/* mounted only while open, so it always starts empty */}
          {open && <UpdateForm {...props} close={() => setOpen(false)} />}
        </SheetContent>
      </Sheet>
    </>
  );
}
