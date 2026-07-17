"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import type { Testimonial } from "@/lib/api";

const AUTOPLAY_MS = 5500;

export default function StoryCarousel({ stories }: { stories: Testimonial[] }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const count = stories.length;

  const goTo = useCallback(
    (next: number, dir: number) => {
      if (!count) return;
      setDirection(dir);
      setIndex(((next % count) + count) % count);
    },
    [count]
  );

  const next = useCallback(() => goTo(index + 1, 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1, -1), [goTo, index]);

  useEffect(() => {
    if (paused || count < 2) return;
    timerRef.current = setInterval(next, AUTOPLAY_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [paused, next, count]);

  if (!count) return null;

  const story = stories[index];

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -80) next();
    else if (info.offset.x > 80) prev();
  }

  return (
    <section className="container-page py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h2 className="font-display text-3xl font-bold">Success stories</h2>
          <p className="text-text-muted mt-1">Real journeys from Genesis students, in their own words.</p>
        </div>
      </div>

      <div
        className="relative rounded-3xl border border-border-subtle bg-white overflow-hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="relative grid md:grid-cols-[320px_1fr] min-h-[320px]">
          <AnimatePresence initial={false} custom={direction} mode="wait">
            <motion.div
              key={story.id}
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 60 : -60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -60 : 60 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={handleDragEnd}
              className="absolute inset-0 grid md:grid-cols-[320px_1fr] cursor-grab active:cursor-grabbing"
            >
              {/* Photo panel */}
              <div className="relative brand-gradient-bg flex items-center justify-center p-8 md:p-0">
                {story.student_photo_url ? (
                  // Using a plain <img> intentionally: story photos are
                  // admin-uploaded to /uploads or an arbitrary external URL,
                  // so a static remotePatterns allowlist doesn't fit well here.
                  <img
                    src={story.student_photo_url}
                    alt={story.student_name}
                    className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-4 border-white/40 shadow-lg"
                  />
                ) : (
                  <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-white/20 flex items-center justify-center text-white font-display text-4xl font-bold">
                    {story.student_name.charAt(0)}
                  </div>
                )}
              </div>

              {/* Story panel */}
              <div className="p-8 md:p-10 flex flex-col gap-4 justify-center">
                <Quote className="text-brand-purple/30" size={36} />
                <p className="text-lg leading-relaxed text-foreground/90">{story.content}</p>
                <div>
                  <p className="font-semibold">{story.student_name}</p>
                  {story.course_name && <p className="text-sm text-text-muted">{story.course_name}</p>}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 && (
          <>
            <button
              aria-label="Previous story"
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full p-2 hover:bg-surface-muted transition-colors z-10"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              aria-label="Next story"
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full p-2 hover:bg-surface-muted transition-colors z-10"
            >
              <ChevronRight size={18} />
            </button>

            <div className="flex justify-center gap-2 pb-5 pt-1">
              {stories.map((s, i) => (
                <button
                  key={s.id}
                  aria-label={`Go to story ${i + 1}`}
                  onClick={() => goTo(i, i > index ? 1 : -1)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-6 brand-gradient-bg" : "w-2.5 bg-border-subtle"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
