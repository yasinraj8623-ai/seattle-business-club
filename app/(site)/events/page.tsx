import type { Metadata } from "next";
import { publicDb } from "@/lib/supabase/public";
import { seattleToday } from "@/lib/events";
import { EVENT_COLUMNS, type EventRow } from "@/lib/types";
import EventCard from "./_components/EventCard";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Events",
  description: "Networking nights, mixers and talks from the Seattle Business Club.",
  alternates: { canonical: "/events" },
};

export default async function EventsPage() {
  const db = publicDb();
  const today = seattleToday();
  const published = () => db.from("events").select(EVENT_COLUMNS).eq("published", true);

  const [upcomingResult, pastResult] = await Promise.all([
    published().gte("date", today).order("date").order("start_time").limit(60).throwOnError(),
    published().lt("date", today).order("date", { ascending: false }).limit(12).throwOnError(),
  ]);
  const upcoming = (upcomingResult.data ?? []) as unknown as EventRow[];
  const past = (pastResult.data ?? []) as unknown as EventRow[];

  const grid = "grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3";

  return (
    <main>
      <section className="mx-auto max-w-[1600px] px-5 sm:px-6 md:px-10 pt-32 sm:pt-40 md:pt-48">
        <div className="space-y-14 px-4 pb-14 sm:px-6 md:pb-25">
          <div className="space-y-3">
            <p className="text-sm font-bold tracking-wide text-[#4A5DF9]">EVENTS</p>
            <h1 className="text-[28px] font-medium leading-[120%] text-[#1E1E1E] sm:text-[32px] md:text-[40px]">
              Come meet the people building Seattle
            </h1>
          </div>

          {upcoming.length === 0 ? (
            <p className="border-y border-gray-200 py-10 text-[#1E1E1E]/60">
              No upcoming events right now. Check back soon.
            </p>
          ) : (
            <div className={grid}>
              {upcoming.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}

          {past.length > 0 && (
            <div className="space-y-8 border-t border-gray-200 pt-10">
              <h2 className="text-2xl font-medium text-[#1E1E1E] md:text-3xl">Past events</h2>
              <div className={grid}>
                {past.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
