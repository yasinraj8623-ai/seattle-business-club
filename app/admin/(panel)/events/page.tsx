import Link from "next/link";
import { serverDb } from "@/lib/supabase/server";
import { EVENT_COLUMNS, type EventRow } from "@/lib/types";
import { requireAdmin } from "@/lib/admin-auth";
import { BADGE_LABEL, formatEventDate, formatTime, seattleToday } from "@/lib/events";
import { Button } from "@/components/ui/shadcn/button";
import { Badge } from "@/components/ui/shadcn/badge";
import DeleteEventButton from "./_components/DeleteEventButton";
import ListPagination from "@/components/ListPagination";
import { pageHref, pageParam, paging } from "@/lib/paging";

const PAGE_SIZE = 20;

export default async function AdminEventsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const params = await searchParams;

  const db = await serverDb();
  const { count } = await db.from("events").select("id", { count: "exact", head: true }).throwOnError();
  const { page, totalPages, from, to } = paging(pageParam(params.page), count ?? 0, PAGE_SIZE);
  const { data } = await db
    .from("events")
    .select(EVENT_COLUMNS)
    .order("date", { ascending: false })
    .order("start_time")
    .range(from, to)
    .throwOnError();
  const rows = (data ?? []) as unknown as EventRow[];
  const today = seattleToday();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Events</h1>
        <Button render={<Link href="/admin/events/new" />}>New event</Button>
      </div>

      <div className="overflow-x-auto border border-gray-200 bg-white">
        <table className="w-full min-w-200 text-left">
          <thead className="bg-gray-100 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Time · Location</th>
              <th className="px-4 py-3 font-semibold">Badge</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const past = e.date < today;
              return (
                <tr key={e.id} className="border-t border-gray-200 align-top text-sm">
                  <td className="whitespace-nowrap px-4 py-3">{formatEventDate(e.date).label}</td>
                  <td className="px-4 py-3 font-medium">{e.title}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {formatTime(e.startTime)} – {formatTime(e.endTime)} · {e.location}
                  </td>
                  <td className="px-4 py-3 text-xs">{BADGE_LABEL[e.badge]}</td>
                  <td className="px-4 py-3">
                    <Badge variant={e.published && !past ? "default" : "secondary"}>
                      {!e.published ? "Draft" : past ? "Past" : "Live"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" render={<Link href={`/admin/events/${e.id}`} />}>
                        Edit
                      </Button>
                      <DeleteEventButton id={e.id} title={e.title} />
                    </div>
                  </td>
                </tr>
              );
            })}

            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-500">
                  No events yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <ListPagination page={page} totalPages={totalPages} hrefFor={(p) => pageHref("/admin/events", params, p)} />
    </div>
  );
}
