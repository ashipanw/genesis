"use client";

// ─────────────────────────────────────────────────────────────────────────────
// HeroCarousel.tsx — production-grade hero carousel
//
// Architecture:
//   useCarousel (hook)      → all state + event handling logic
//   useCarouselAnalytics    → impression / click / swipe tracking
//   CarouselSlide           → individual slide (image + overlay + copy)
//   CarouselControls        → arrows, dots, play/pause
//   CarouselProgressBar     → CSS-animated autoplay progress strip
//
// Performance notes:
//   • All slides are mounted and translated off-screen (translateX ±100%)
//     so the browser never reflows on slide change — only composites.
//   • will-change: transform on each slide, promoting each to its own GPU
//     layer, achieving smooth 60fps transitions on mid-range hardware.
//   • The active slide image uses eager + high fetchPriority; the next
//     slide is preloaded by the hook; all others are lazy.
//   • CarouselSlide is memo'd — the only slides that re-render on navigation
//     are the outgoing and incoming ones (isActive / isNext changed).
// ─────────────────────────────────────────────────────────────────────────────

import { useId } from "react";
import { useCarousel } from "@/hooks/useCarousel";
import { useCarouselAnalytics } from "@/hooks/useCarouselAnalytics";
import CarouselSlide from "./CarouselSlide";
import CarouselControls from "./CarouselControls";
import CarouselProgressBar from "./CarouselProgressBar";
import type { CarouselSlide as SlideType, CarouselConfig } from "@/types/carousel";
import { DEFAULT_CONFIG } from "@/types/carousel";

type Props = {
  slides: SlideType[];
  config?: Partial<CarouselConfig>;
  /** Extra Tailwind classes on the root element */
  className?: string;
};

export default function HeroCarousel({ slides, config, className = "" }: Props) {
  const mergedConfig: CarouselConfig = { ...DEFAULT_CONFIG, ...config };
  const carouselId = useId();

  const { analyticsHandler } = useCarouselAnalytics(slides.map((s) => s.id));

  const {
    current,
    playing,
    next,
    prev,
    goTo,
    togglePlay,
    containerProps,
    trackRef,
  } = useCarousel(slides, mergedConfig, analyticsHandler);

  if (!slides.length) return null;

  return (
    /*
      data-carousel: used by the keyboard handler in useCarousel to determine
      whether the focused element is inside this carousel.
    */
    <section
      data-carousel
      aria-label="Genesis Coaching Institute — featured highlights"
      aria-roledescription="carousel"
      className={`relative w-full overflow-hidden ${className}`}
      // Prevent layout shift: fixed aspect ratio shell.
      // On mobile: ~56vw tall (9:16-ish). On desktop: ~520px max.
      style={{ aspectRatio: "16/7", maxHeight: "580px", minHeight: "320px" }}
      {...containerProps}
    >
      {/* ── Progress bar (top edge) ─────────────────────────────────────── */}
      <CarouselProgressBar
        durationMs={mergedConfig.autoplayMs}
        current={current}
        playing={playing}
      />

      {/*
        ── Slide track
        All slides sit in absolute position filling the container.
        Each slide is translated on X by (slideIndex - current) * 100%,
        so only the active slide is at X=0 (visible). Adjacent slides sit at
        ±100% (just off-screen), giving the browser something to composite
        to immediately on navigation without a repaint.

        CSS transition on transform runs on the GPU compositor thread —
        no layout, no paint, 60fps on modern devices.
      */}
      <div
        ref={trackRef}
        id={carouselId}
        className="relative w-full h-full"
        aria-live="polite"
        aria-atomic="false"
      >
        {slides.map((slide, index) => {
          const offset = index - current;

          return (
            <div
              key={slide.id}
              role="tabpanel"
              aria-roledescription="slide"
              aria-label={`Slide ${index + 1} of ${slides.length}: ${slide.headline}`}
              className="absolute inset-0 will-change-transform"
              style={{
                // translateX drives the slide animation — compositor-only, 60fps
                transform: `translateX(${offset * 100}%)`,
                transition: `transform ${mergedConfig.transitionMs}ms cubic-bezier(0.4,0,0.2,1)`,
                // Only the active slide is interactive; off-screen slides
                // get pointer-events:none so they can't receive tab focus
                pointerEvents: index === current ? "auto" : "none",
                // Also visually hidden from assistive tech when off-screen
                visibility: Math.abs(offset) > 1 ? "hidden" : "visible",
              }}
            >
              <CarouselSlide
                slide={slide}
                index={index}
                isActive={index === current}
                isNext={index === (current + 1) % slides.length}
                onAnalytics={analyticsHandler}
              />
            </div>
          );
        })}
      </div>

      {/* ── Controls (arrows, dots, play/pause) ────────────────────────── */}
      <CarouselControls
        slides={slides}
        current={current}
        playing={playing}
        onPrev={() => prev("arrow")}
        onNext={() => next("arrow")}
        onDotClick={(i) => goTo(i, "dot")}
        onTogglePlay={togglePlay}
        onAnalytics={analyticsHandler}
      />

      {/* ── Screen-reader live region for slide changes ─────────────────── */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Slide {current + 1} of {slides.length}: {slides[current].headline}
      </div>
    </section>
  );
}
