import Link from "next/link";
import { Clock, ArrowRight } from "lucide-react";
import type { Course } from "@/lib/api";

export default function ProgramCard({ course }: { course: Course }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group card-radius border border-border-subtle bg-white overflow-hidden flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
    >
      <div className="aspect-[16/10] bg-surface-muted overflow-hidden">
        {course.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.thumbnail_url} alt={course.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-muted text-sm">
            {course.category}
          </div>
        )}
      </div>
      <div className="p-7 flex flex-col gap-3 flex-1">
        <span className="text-xs font-semibold uppercase tracking-wide accent-text">{course.category}</span>
        <h3 className="text-h3 group-hover:accent-text transition-colors">{course.title}</h3>
        <p className="text-body-lg text-text-muted line-clamp-2">{course.short_description}</p>
        <div className="mt-auto flex items-center justify-between pt-4 border-t border-border-subtle">
          <span className="flex items-center gap-1.5 text-sm text-text-muted">
            <Clock size={15} /> {course.duration_weeks} weeks
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold accent-text">
            Explore <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}
