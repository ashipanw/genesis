import { Calendar, MapPin } from "lucide-react";
import type { EventItem } from "@/lib/api";

export default function EventCard({ event }: { event: EventItem }) {
  const date = new Date(event.event_date);
  const day = date.toLocaleDateString("en-IN", { day: "2-digit" });
  const month = date.toLocaleDateString("en-IN", { month: "short" });

  return (
    <div className="card-radius border border-border-subtle bg-white p-6 flex gap-5">
      <div className="shrink-0 w-16 h-16 rounded-2xl accent-bg text-white flex flex-col items-center justify-center">
        <span className="text-xl font-bold leading-none">{day}</span>
        <span className="text-xs uppercase">{month}</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <h4 className="font-semibold leading-snug">{event.title}</h4>
        {event.description && <p className="text-sm text-text-muted line-clamp-2">{event.description}</p>}
        <div className="flex items-center gap-4 text-xs text-text-muted mt-1">
          <span className="flex items-center gap-1"><Calendar size={13} /> {date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
          {event.location && <span className="flex items-center gap-1"><MapPin size={13} /> {event.location}</span>}
        </div>
      </div>
    </div>
  );
}
