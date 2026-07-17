"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CarouselControls.tsx
// Prev / Next arrows, pagination dots, and a Play/Pause button.
// Fully accessible: roles, labels, aria-current, visible focus rings.
// ─────────────────────────────────────────────────────────────────────────────

import { memo } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { CarouselSlide } from "@/types/carousel";
import type { AnalyticsHandler } from "@/types/carousel";

type Props = {
  slides: CarouselSlide[];
  current: number;
  playing: boolean;
  onPrev: () => void;
  onNext: () => void;
  onDotClick: (index: number) => void;
  onTogglePlay: () => void;
  onAnalytics?: AnalyticsHandler;
};

const CarouselControls = memo(function CarouselControls({
  slides,
  current,
  playing,
  onPrev,
  onNext,
  onDotClick,
  onTogglePlay,
  onAnalytics,
}: Props) {
  function handleDot(index: number) {
    onAnalytics?.({
      type: "dot_click",
      slideId: slides[index].id,
      index,
    });
    onDotClick(index);
  }

  return (
    <>
      {/* ── Prev arrow ──────────────────────────────────────────────────── */}
      <button
        aria-label="Previous slide"
        onClick={onPrev}
        className="
          absolute left-4 top-1/2 -translate-y-1/2 z-10
          w-11 h-11 rounded-full
          bg-white/15 backdrop-blur-sm border border-white/25
          text-white flex items-center justify-center
          hover:bg-white/30 transition-all duration-200
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2
          sm:left-6 lg:left-8
        "
      >
        <ChevronLeft size={22} aria-hidden="true" />
      </button>

      {/* ── Next arrow ──────────────────────────────────────────────────── */}
      <button
        aria-label="Next slide"
        onClick={onNext}
        className="
          absolute right-4 top-1/2 -translate-y-1/2 z-10
          w-11 h-11 rounded-full
          bg-white/15 backdrop-blur-sm border border-white/25
          text-white flex items-center justify-center
          hover:bg-white/30 transition-all duration-200
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2
          sm:right-6 lg:right-8
        "
      >
        <ChevronRight size={22} aria-hidden="true" />
      </button>

      {/* ── Bottom bar: dots + play/pause ───────────────────────────────── */}
      <div className="absolute bottom-6 left-0 right-0 z-10 flex items-center justify-center gap-3">
        {/* Play / Pause */}
        <button
          aria-label={playing ? "Pause auto-rotation" : "Play auto-rotation"}
          aria-pressed={!playing}
          onClick={onTogglePlay}
          className="
            w-8 h-8 rounded-full
            bg-white/15 backdrop-blur-sm border border-white/25
            text-white flex items-center justify-center
            hover:bg-white/30 transition-all duration-200
            focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2
          "
        >
          {playing
            ? <Pause size={14} aria-hidden="true" />
            : <Play  size={14} aria-hidden="true" />}
        </button>

        {/* Pagination dots */}
        <div role="tablist" aria-label="Carousel slides" className="flex items-center gap-2">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              role="tab"
              aria-selected={i === current}
              aria-label={`Go to slide ${i + 1}: ${slide.headline}`}
              onClick={() => handleDot(i)}
              className={`
                rounded-full transition-all duration-300
                focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2
                ${i === current
                  ? "w-8 h-2 bg-white"
                  : "w-2 h-2 bg-white/45 hover:bg-white/70"
                }
              `}
            />
          ))}
        </div>
      </div>
    </>
  );
});

export default CarouselControls;
