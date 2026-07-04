"use client";

import { Star } from "lucide-react";
import type { Testimonial } from "@/lib/api";

export default function Testimonials({ testimonials }: { testimonials: Testimonial[] }) {
  if (!testimonials.length) return null;

  return (
    <section className="container-page py-16">
      <h2 className="font-display text-3xl font-bold text-center mb-2">What our students say</h2>
      <p className="text-text-muted text-center mb-10">Real outcomes from real Genesis students.</p>

      <div className="flex gap-6 overflow-x-auto pb-4 snap-x snap-mandatory">
        {testimonials.map((t) => (
          <div
            key={t.id}
            className="snap-start shrink-0 w-[85%] md:w-[360px] rounded-2xl border border-border-subtle bg-white p-6 flex flex-col gap-4"
          >
            <div className="flex gap-1">
              {Array.from({ length: t.rating }).map((_, i) => (
                <Star key={i} size={16} className="fill-brand-purple text-brand-purple" />
              ))}
            </div>
            <p className="text-sm text-foreground/90">{t.content}</p>
            <div className="mt-auto pt-3 border-t border-border-subtle">
              <p className="text-sm font-semibold">{t.student_name}</p>
              <p className="text-xs text-text-muted">{t.course_name}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
