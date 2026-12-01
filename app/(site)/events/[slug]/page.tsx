import "prosekit/basic/style.css";
import "prosekit/basic/typography.css";

import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { publicDb } from "@/lib/supabase/public";
import { BADGE_LABEL, formatEventDate, formatPrice, formatTime, seattleToday } from "@/lib/events";
import { EVENT_COLUMNS, EVENT_DETAIL_COLUMNS, type EventDetailRow, type EventRow } from "@/lib/types";
import EventCard from "../_components/EventCard";

const siteUrl = "https://seattlebusinessclub.com";

type Props = { params: Promise<{ slug: string }> };

const getEvent = cache(async (slug: string) => {
  const { data } = await publicDb()
    .from("events")
    .select(EVENT_DETAIL_COLUMNS)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle()
    .throwOnError();
  return data as unknown as EventDetailRow | null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) return {};

  const description = event.summary || `${event.title} at ${event.location}`;
  const url = `/events/${event.slug}`;
  return {
    title: event.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: "Seattle Business Club",
      title: event.title,
      description,
      images: [{ url: event.image, alt: event.title }],
    },
  };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();

  const today = seattleToday();
  const ended = event.date < today;
  const { label, weekday } = formatEventDate(event.date);
  const price = formatPrice(event.priceCents);

  const { data } = await publicDb()
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("published", true)
    .neq("id", event.id)
    .gte("date", today)
    .order("date")
    .order("start_time")
    .limit(3)
    .throwOnError();
  const more = (data ?? []) as unknown as EventRow[];

  const facts = [
    { term: "Date", value: `${weekday}, ${label}` },
    { term: "Time", value: `${formatTime(event.startTime)} – ${formatTime(event.endTime)} (Seattle time)` },
    { term: "Venue", value: event.location },
    { term: "Address", value: event.address },
    { term: "Price", value: price },
    { term: "Capacity", value: event.capacity ? `${event.capacity} people` : null },
    { term: "Organizer", value: event.organizer },
  ].filter((f) => f.value);

  const mapQuery = [event.location, event.address].filter(Boolean).join(", ");

  const schema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.summary,
    image: new URL(event.image, siteUrl).toString(),
    startDate: `${event.date}T${event.startTime}`,
    endDate: `${event.date}T${event.endTime}`,
    location: { "@type": "Place", name: event.location, address: event.address ?? "Seattle, WA" },
    organizer: { "@type": "Organization", name: event.organizer ?? "Seattle Business Club" },
    ...(event.priceCents !== null && {
      offers: { "@type": "Offer", price: event.priceCents / 100, priceCurrency: "USD" },
    }),
  };

  return (
    <main>
      <JsonLd data={schema} />

      <article className="mx-auto max-w-[1600px] px-5 sm:px-6 md:px-10 pt-32 sm:pt-40 md:pt-48">
        <div className="space-y-8 border-x border-gray-200 px-4 pb-14 sm:px-6 md:pb-25">
          <div className="space-y-4">
            <Link href="/events" className="text-sm text-[#4A5DF9]">
              ← All events
            </Link>
            <p className="text-sm font-bold tracking-wide text-[#4A5DF9]">
              {ended ? "THIS EVENT HAS ENDED" : BADGE_LABEL[event.badge]}
            </p>
            <h1 className="font-outfit text-3xl font-medium leading-[120%] tracking-[-0.6px] text-[#1E1E1E] sm:text-4xl md:text-5xl">
              {event.title}
            </h1>
            {event.summary && <p className="max-w-3xl text-lg leading-[150%] text-[#1E1E1E]/60">{event.summary}</p>}
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-8">
              <div className="relative aspect-video overflow-hidden rounded-xs bg-gray-100">
                <Image
                  src={event.image}
                  alt={event.title}
                  fill
                  priority
                  sizes="(min-width: 1024px) 70vw, 100vw"
                  className="object-cover"
                />
              </div>
              {event.contentHtml && (
                <div
                  className="ProseMirror blog-content [&_img]:my-6 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xs"
                  // Content is authored by admins only. Sanitize here if that ever changes.
                  dangerouslySetInnerHTML={{ __html: event.contentHtml }}
                />
              )}
            </div>

            <aside className="h-fit space-y-5 border border-gray-200 p-5 lg:order-last">
              <h2 className="text-lg font-medium text-[#1E1E1E]">Event information</h2>
              <dl className="space-y-4">
                {facts.map((f) => (
                  <div key={f.term}>
                    <dt className="text-xs uppercase tracking-wide text-[#1E1E1E]/60">{f.term}</dt>
                    <dd className="text-[#1E1E1E]">{f.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-col gap-2 text-sm">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-gray-300 px-4 py-3 text-center text-[#1E1E1E] hover:border-[#4A5DF9] hover:text-[#4A5DF9]"
                >
                  Open in Google Maps
                </a>
                {!ended && (
                  <Link href="/contact" className="bg-[#4A5DF9] px-4 py-3 text-center font-medium text-white">
                    Ask about this event
                  </Link>
                )}
              </div>
            </aside>
          </div>
        </div>
      </article>

      {more.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-5 sm:px-6 md:px-10">
          <div className="space-y-8 border-x border-t border-gray-200 px-4 py-14 sm:px-6 md:py-20">
            <h2 className="text-2xl font-medium text-[#1E1E1E] md:text-3xl">More upcoming events</h2>
            <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {more.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
