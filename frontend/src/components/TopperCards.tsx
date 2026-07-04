import { Trophy, Quote } from "lucide-react";
import type { Topper } from "@/lib/api";

export function FeaturedTopperCard({ topper }: { topper: Topper }) {
  return (
    <div className="card-radius border border-border-subtle bg-white overflow-hidden grid md:grid-cols-[280px_1fr]">
      <div className="bg-surface-accent flex items-center justify-center p-10">
        {topper.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={topper.photo_url} alt={topper.student_name} className="w-32 h-32 rounded-full object-cover" />
        ) : (
          <div className="w-32 h-32 rounded-full accent-bg flex items-center justify-center text-white font-display text-4xl font-bold">
            {topper.student_name.charAt(0)}
          </div>
        )}
      </div>
      <div className="p-8 md:p-10 flex flex-col gap-4 justify-center">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide accent-text">
          <Trophy size={14} /> {topper.exam_name} {topper.rank ? `· ${topper.rank}` : ""} {topper.year ? `· ${topper.year}` : ""}
        </span>
        <Quote className="text-border-subtle" size={28} />
        {topper.quote && <p className="text-body-lg text-foreground/90">{topper.quote}</p>}
        <div>
          <p className="font-semibold">{topper.student_name}</p>
          {topper.course_name && <p className="text-sm text-text-muted">{topper.course_name}</p>}
        </div>
      </div>
    </div>
  );
}

export function SmallTopperCard({ topper }: { topper: Topper }) {
  return (
    <div className="card-radius border border-border-subtle bg-white p-6 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        {topper.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={topper.photo_url} alt={topper.student_name} className="w-12 h-12 rounded-full object-cover" />
        ) : (
          <div className="w-12 h-12 rounded-full accent-bg flex items-center justify-center text-white font-semibold">
            {topper.student_name.charAt(0)}
          </div>
        )}
        <div>
          <p className="font-semibold text-sm">{topper.student_name}</p>
          <p className="text-xs text-text-muted">{topper.exam_name} {topper.rank ? `· ${topper.rank}` : ""}</p>
        </div>
      </div>
      {topper.quote && <p className="text-sm text-text-muted line-clamp-3">{topper.quote}</p>}
    </div>
  );
}
