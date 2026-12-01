import Link from "next/link";
import { serverDb } from "@/lib/supabase/server";
import { APPLICATION_COLUMNS, APPLICATION_STATUSES, type ApplicationRow, type ApplicationStatus } from "@/lib/types";
import { requireAdmin } from "@/lib/admin-auth";
import { seattleToday } from "@/lib/events";
import { Badge } from "@/components/ui/shadcn/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/shadcn/card";

const BADGE: Record<ApplicationStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  approved: "border-green-200 bg-green-50 text-green-800",
  rejected: "border-red-200 bg-red-50 text-red-800",
};

const formatDate = (d: string) =>
  new Date(d).toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short" });

export default async function DashboardPage() {
  await requireAdmin();

  const db = await serverDb();
  const head = { count: "exact", head: true } as const;
  const total = async (q: PromiseLike<{ count: number | null; error: unknown }>) => {
    const { count, error } = await q;
    if (error) throw error;
    return count ?? 0;
  };

  const [appCounts, upcoming, publishedPosts, draftPosts, recentResult] = await Promise.all([
    Promise.all(APPLICATION_STATUSES.map((s) => total(db.from("applications").select("id", head).eq("status", s)))),
    total(db.from("events").select("id", head).eq("published", true).gte("date", seattleToday())),
    total(db.from("blogs").select("id", head).eq("published", true)),
    total(db.from("blogs").select("id", head).eq("published", false)),
    db.from("applications").select(APPLICATION_COLUMNS).order("created_at", { ascending: false }).limit(6).throwOnError(),
  ]);

  const [pending, approved, rejected] = appCounts; // same order as APPLICATION_STATUSES
  const apps = { pending, approved, rejected };
  const totalApps = pending + approved + rejected;
  const recent = (recentResult.data ?? []) as unknown as ApplicationRow[];

  const stats = [
    {
      label: "Pending applications",
      value: apps.pending,
      note: "Waiting for review",
      href: "/admin/applications?status=pending",
      accent: true,
    },
    {
      label: "Approved members",
      value: apps.approved,
      note: `${totalApps} applications total`,
      href: "/admin/applications?status=approved",
    },
    { label: "Upcoming events", value: upcoming, note: "Published, from today", href: "/admin/events" },
    {
      label: "Published posts",
      value: publishedPosts,
      note: `${draftPosts} draft${draftPosts === 1 ? "" : "s"}`,
      href: "/admin/blogs",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-gray-500">What needs your attention today.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="group">
            <Card
              className={`h-full transition-shadow group-hover:shadow-md ${s.accent && s.value > 0 ? "ring-[#4A5DF9]" : ""}`}
            >
              <CardHeader>
                <CardDescription>{s.label}</CardDescription>
                <CardTitle className="text-3xl font-semibold">{s.value}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-gray-500">{s.note}</CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent applications</CardTitle>
          <Link href="/admin/applications" className="text-sm text-[#4A5DF9] underline">
            View all
          </Link>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">No applications yet.</p>
          ) : (
            <ul className="divide-y">
              {recent.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {a.firstName} {a.lastName}
                    </p>
                    <p className="truncate text-xs text-gray-500">{a.email}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <span className="hidden text-xs text-gray-500 sm:block">{formatDate(a.createdAt)}</span>
                    <Badge variant="outline" className={`capitalize ${BADGE[a.status]}`}>
                      {a.status}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
