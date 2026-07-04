"use client";

// ─────────────────────────────────────────────────────────────────────────────
// useCarouselAnalytics.ts
// Tracks impressions, CTA clicks, navigation events, and swipes.
// Console-based in dev; wires to window.gtag / window.analytics in production.
// Replace the `emit` function with your own analytics provider (GA4, Segment,
// Mixpanel, Amplitude) — the event shape stays the same regardless.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef } from "react";
import type { AnalyticsHandler, CarouselAnalyticsEvent } from "@/types/carousel";

// ─── Thin GA4 / Segment shim ─────────────────────────────────────────────────

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    gtag?: (...args: any[]) => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    analytics?: { track: (event: string, props: Record<string, unknown>) => void };
  }
}

function emit(eventName: string, props: Record<string, unknown>) {
  if (process.env.NODE_ENV === "development") {
    // Structured console output in dev — easy to follow in DevTools
    console.groupCollapsed(`[Carousel] ${eventName}`);
    console.table(props);
    console.groupEnd();
  }

  // Google Analytics 4
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", eventName, props);
  }

  // Segment / Amplitude / Mixpanel
  if (typeof window !== "undefined" && typeof window.analytics?.track === "function") {
    window.analytics.track(eventName, props);
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export type SlideStats = {
  impressions: number;
  /** Total seconds this slide was visible (approximated from autoplay interval) */
  totalViewMs: number;
};

export function useCarouselAnalytics(slideIds: string[]): {
  analyticsHandler: AnalyticsHandler;
  /** Per-slide stats accumulated during this session */
  stats: React.RefObject<Map<string, SlideStats>>;
  /** Returns the slide ID with the most impressions */
  getMostViewed: () => string | null;
} {
  const stats = useRef<Map<string, SlideStats>>(new Map());
  const slideViewStartRef = useRef<number>(Date.now());

  // Initialise entries for every slide ID
  useEffect(() => {
    slideIds.forEach((id) => {
      if (!stats.current.has(id)) {
        stats.current.set(id, { impressions: 0, totalViewMs: 0 });
      }
    });
  }, [slideIds]);

  const getMostViewed = useCallback((): string | null => {
    let maxImpressions = 0;
    let winner: string | null = null;
    stats.current.forEach((s, id) => {
      if (s.impressions > maxImpressions) {
        maxImpressions = s.impressions;
        winner = id;
      }
    });
    return winner;
  }, []);

  const analyticsHandler = useCallback<AnalyticsHandler>(
    (event) => {
      switch (event.type) {
        case "slide_impression": {
          // Track time spent on the previous slide
          const elapsed = Date.now() - slideViewStartRef.current;
          slideViewStartRef.current = Date.now();

          // Accumulate for the new slide
          const entry = stats.current.get(event.slideId) ?? { impressions: 0, totalViewMs: 0 };
          stats.current.set(event.slideId, {
            impressions: entry.impressions + 1,
            totalViewMs: entry.totalViewMs + elapsed,
          });

          emit("carousel_slide_impression", {
            slide_id: event.slideId,
            slide_index: event.index,
            navigation_method: event.method,
          });
          break;
        }

        case "cta_click":
          emit("carousel_cta_click", {
            slide_id: event.slideId,
            slide_index: event.index,
            cta_label: event.ctaLabel,
            cta_href: event.href,
            is_primary: event.isPrimary,
          });
          break;

        case "navigation":
          emit("carousel_navigation", {
            slide_id: event.slideId,
            slide_index: event.index,
            direction: event.direction,
            method: event.method,
          });
          break;

        case "autoplay_toggle":
          emit("carousel_autoplay_toggle", { playing: event.playing });
          break;

        case "swipe":
          emit("carousel_swipe", {
            slide_id: event.slideId,
            slide_index: event.index,
            direction: event.direction,
          });
          break;

        case "dot_click":
          emit("carousel_dot_click", {
            slide_id: event.slideId,
            slide_index: event.index,
          });
          break;
      }
    },
    []
  );

  return { analyticsHandler, stats, getMostViewed };
}
