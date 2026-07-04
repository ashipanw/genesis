"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CarouselProgressBar.tsx
// Thin strip at the top of the carousel that fills over the autoplay duration,
// resets on slide change, and pauses when autoplay is paused.
// Pure CSS animation — zero JS on the hot path, no re-renders.
// ─────────────────────────────────────────────────────────────────────────────

import { memo } from "react";

type Props = {
  /** Duration in ms — must match the carousel's autoplayMs */
  durationMs: number;
  /** Current slide index — changing this resets the animation */
  current: number;
  /** When false, the animation is paused */
  playing: boolean;
};

const CarouselProgressBar = memo(function CarouselProgressBar({
  durationMs,
  current,
  playing,
}: Props) {
  return (
    <div
      className="absolute top-0 left-0 right-0 z-20 h-[3px] bg-white/20"
      aria-hidden="true"
    >
      <div
        // key forces a DOM remount (animation reset) when the slide changes
        key={current}
        className="h-full bg-white origin-left"
        style={{
          // CSS animation: scaleX from 0 → 1 over autoplayMs
          animation: `carousel-progress ${durationMs}ms linear forwards`,
          animationPlayState: playing ? "running" : "paused",
        }}
      />
      {/* Keyframes injected once per page as a style tag */}
      <style>{`
        @keyframes carousel-progress {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
});

export default CarouselProgressBar;
