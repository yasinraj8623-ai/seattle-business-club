import Image from "next/image";
import Link from "next/link";
import { formatEventDate, formatPrice, formatTime } from "@/lib/events";
import type { EventRow } from "@/lib/types";

export default function EventCard({ event }: { event: EventRow }) {
  const { label, weekday } = formatEventDate(event.date);
  const price = formatPrice(event.priceCents);

  return (
    <Link href={`/events/${event.slug}`} className="group flex flex-col gap-3">
      <div className="relative aspect-3/2 overflow-hidden rounded-xs bg-gray-100">
        <Image
          src={event.image}
          alt={event.title}
          fill
          sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <p className="text-sm text-[#4A5DF9]">
        {weekday}, {label} · {formatTime(event.startTime)}
      </p>
      <h3 className="font-outfit text-xl leading-[120%] tracking-[-0.5px] text-[#1E1E1E] transition-colors group-hover:text-[#4A5DF9] md:text-2xl">
        {event.title}
      </h3>
      {event.summary && <p className="line-clamp-2 leading-[150%] text-[#1E1E1E]/60">{event.summary}</p>}
      <p className="text-sm text-[#1E1E1E]/60">
        {event.location}
        {price && ` · ${price}`}
      </p>
    </Link>
  );
}
