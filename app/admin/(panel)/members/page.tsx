import Link from "next/link";
import { z } from "zod";
import { Badge } from "@/components/ui/shadcn/badge";
import { Button } from "@/components/ui/shadcn/button";
import { Input } from "@/components/ui/shadcn/input";
import { requireAdmin } from "@/lib/admin-auth";
import { formatEventDate } from "@/lib/events";
import { MEMBER_COLUMNS, MEMBER_STATUSES, memberCode, type MemberRow } from "@/lib/members";
import { serverDb } from "@/lib/supabase/server";
import DeleteMemberButton from "./_components/DeleteMemberButton";

const PAGE_SIZE = 20;

const paramsSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(MEMBER_STATUSES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const { q, status, page: requested } = paramsSchema.parse(await searchParams);

  const db = await serverDb();
  // Quoted so commas or brackets in the search text can't change the filter.
  const like = q ? `"%${q.replace(/[\\%_]/g, "\\$&").replace(/[\\"]/g, "\\$&")}%"` : undefined;

  function query(columns: string, head = false) {
    let query = db.from("members").select(columns, { count: "exact", head });
    if (status) query = query.eq("status", status);
    if (like) query = query.or(`full_name.ilike.${like},email.ilike.${like},company.ilike.${like}`);
    return query;
  }

  const { count } = await query("id", true).throwOnError();
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requested ?? 1, totalPages);

  const { data } = await query(MEMBER_COLUMNS)
    .order("member_number", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)
    .throwOnError();
  const rows = (data ?? []) as unknown as MemberRow[];

  const href = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (status) sp.set("status", status);
    if (p > 1) sp.set("page", String(p));
    return `/admin/members?${sp}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Members</h1>
          <p className="text-sm text-gray-500">
            {total} member{total === 1 ? "" : "s"}
          </p>
        </div>
        <Button render={<Link href="/admin/members/new" />}>Add member</Button>
      </div>

      <form className="flex flex-wrap items-center gap-2">
        <Input name="q" defaultValue={q} placeholder="Search name, email or company" className="max-w-xs bg-white" />
        <select name="status" defaultValue={status ?? ""} className="h-8 border border-input bg-white px-2.5 text-sm">
          <option value="">All statuses</option>
          {MEMBER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" size="sm">
          Filter
        </Button>
      </form>

      <div className="overflow-x-auto border border-gray-200 bg-white">
        <table className="w-full min-w-200 text-left">
          <thead className="bg-gray-100 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              {["No.", "Member", "Company", "Tier", "Status", "Joined", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="border-t border-gray-200 align-top text-sm">
                <td className="whitespace-nowrap px-4 py-3 text-gray-500">{memberCode(m.memberNumber)}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{m.fullName}</p>
                  <p className="text-xs text-gray-500">{m.email}</p>
                </td>
                <td className="px-4 py-3">
                  <p>{m.company ?? "—"}</p>
                  <p className="text-xs text-gray-500">{m.jobTitle}</p>
                </td>
                <td className="px-4 py-3 capitalize">{m.tier}</td>
                <td className="px-4 py-3">
                  <Badge variant={m.status === "active" ? "default" : "secondary"} className="capitalize">
                    {m.status}
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3">{formatEventDate(m.joinedOn).label}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" render={<Link href={`/admin/members/${m.id}`} />}>
                      Edit
                    </Button>
                    <DeleteMemberButton id={m.id} name={m.fullName} />
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500">
                  No members found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm">
          {page > 1 && <Link href={href(page - 1)}>Previous</Link>}
          <span className="text-gray-500">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && <Link href={href(page + 1)}>Next</Link>}
        </div>
      )}
    </div>
  );
}
