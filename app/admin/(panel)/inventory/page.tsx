import { requireAdmin } from "@/lib/admin-auth";
import { inventoryRows, PRODUCT_COLUMNS } from "@/lib/inventory";
import type { ProductRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import InventoryTable from "./_components/InventoryTable";

export default async function InventoryPage() {
  await requireAdmin();
  const db = await serverDb();
  const { data } = await db.from("products").select(PRODUCT_COLUMNS).throwOnError();
  const rows = inventoryRows((data ?? []) as unknown as ProductRow[]);
  const units = rows.reduce((n, r) => n + r.stock, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Inventory</h1>
        <p className="text-sm text-gray-500">
          {rows.length} variants · {units} units. Stock in an unfinished checkout is already taken off.
        </p>
      </div>
      <InventoryTable initialRows={rows} />
    </div>
  );
}
