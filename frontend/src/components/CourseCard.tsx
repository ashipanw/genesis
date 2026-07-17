import Link from "next/link";
import { Clock, BarChart3 } from "lucide-react";
import type { Course } from "@/lib/api";

export default function CourseCard({ course }: { course: Course }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group rounded-2xl border border-border-subtle bg-white p-6 flex flex-col gap-4 hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand-blue bg-brand-blue/10 px-3 py-1 rounded-full">
          {course.category}
        </span>
        <span className="text-xs font-medium text-text-muted capitalize">{course.level}</span>
      </div>

      <h3 className="font-display text-lg font-semibold group-hover:brand-gradient-text transition-colors">
        {course.title}
      </h3>
      <p className="text-sm text-text-muted line-clamp-2">{course.short_description}</p>

      <div className="flex items-center justify-between text-sm text-text-muted pt-2 border-t border-border-subtle">
        <span className="flex items-center gap-1.5"><Clock size={15} /> {course.duration_weeks} weeks</span>
        <span className="flex items-center gap-1.5"><BarChart3 size={15} /> ₹{course.price.toLocaleString("en-IN")}</span>
      </div>
    </Link>
  );
}
