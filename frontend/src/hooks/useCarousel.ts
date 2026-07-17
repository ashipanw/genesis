"use client";

// ─────────────────────────────────────────────────────────────────────────────
// useCarousel.ts
// Encapsulates every piece of carousel logic so the UI component is pure view.
// All timers/listeners are cleaned up on unmount; the hook is safe to use with
// React 18 Strict Mode (double-invoke in dev has no side effects).
// ─────────────────────────────────────────────────────────────────────────────

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
} from "react";
import type {
  CarouselConfig,
  CarouselSlide,
  AnalyticsHandler,
  CarouselState,
  CarouselActions,
} from "@/types/carousel";
import { DEFAULT_CONFIG } from "@/types/carousel";

// ─── Reducer ──────────────────────────────────────────────────────────────────

type Action =
  | { type: "GO_TO"; index: number }
  | { type: "TRANSITION_END" }
  | { type: "SET_PLAYING"; playing: boolean }
  | { type: "TOGGLE_PLAY" };

function reducer(state: CarouselState, action: Action): CarouselState {
  switch (action.type) {
    case "GO_TO":
      if (action.index === state.current) return state;
      return { ...state, current: action.index, transitioning: true };
    case "TRANSITION_END":
      return { ...state, transitioning: false };
    case "SET_PLAYING":
      return { ...state, playing: action.playing };
    case "TOGGLE_PLAY":
      return { ...state, playing: !state.playing };
    default:
      return state;
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useCarousel(
  slides: CarouselSlide[],
  config: CarouselConfig = DEFAULT_CONFIG,
  onAnalytics?: AnalyticsHandler
): CarouselState & CarouselActions & {
  containerProps: React.HTMLAttributes<HTMLElement>;
  trackRef: React.RefObject<HTMLDivElement | null>;
} {
  const count = slides.length;

  const [state, dispatch] = useReducer(reducer, {
    current: 0,
    playing: true,
    transitioning: false,
  });

  // ── Refs ──────────────────────────────────────────────────────────────────

  const trackRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Whether any user interaction is actively suppressing autoplay */
  const userPausedRef = useRef(false);
  /** Touch start X position for swipe detection */
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  /** Timestamp of the last slide change — used to prevent rapid fire */
  const lastChangeRef = useRef(0);

  // ── Helpers ───────────────────────────────────────────────────────────────

  const clamp = useCallback(
    (index: number): number => {
      if (config.loop) return ((index % count) + count) % count;
      return Math.max(0, Math.min(count - 1, index));
    },
    [count, config.loop]
  );

  // ── Navigation ────────────────────────────────────────────────────────────

  const goTo = useCallback(
    (index: number, method: "autoplay" | "arrow" | "dot" | "swipe" | "keyboard" = "autoplay") => {
      const now = Date.now();
      // Debounce rapid navigation: ignore clicks < 200ms apart
      if (now - lastChangeRef.current < 200) return;
      lastChangeRef.current = now;

      const next = clamp(index);
      if (next === state.current) return;

      dispatch({ type: "GO_TO", index: next });
      onAnalytics?.({ type: "slide_impression", slideId: slides[next].id, index: next, method });
    },
    [clamp, state.current, slides, onAnalytics]
  );

  const next = useCallback(
    (method: "arrow" | "swipe" | "keyboard" = "arrow") => {
      const nextIdx = clamp(state.current + 1);
      onAnalytics?.({ type: "navigation", slideId: slides[state.current].id, index: state.current, direction: "next", method });
      goTo(nextIdx, method);
    },
    [clamp, state.current, slides, goTo, onAnalytics]
  );

  const prev = useCallback(
    (method: "arrow" | "swipe" | "keyboard" = "arrow") => {
      const prevIdx = clamp(state.current - 1);
      onAnalytics?.({ type: "navigation", slideId: slides[state.current].id, index: state.current, direction: "prev", method });
      goTo(prevIdx, method);
    },
    [clamp, state.current, slides, goTo, onAnalytics]
  );

  const pause = useCallback(() => {
    userPausedRef.current = true;
    dispatch({ type: "SET_PLAYING", playing: false });
  }, []);

  const resume = useCallback(() => {
    userPausedRef.current = false;
    dispatch({ type: "SET_PLAYING", playing: true });
  }, []);

  const togglePlay = useCallback(() => {
    const next = !state.playing;
    userPausedRef.current = !next;
    dispatch({ type: "TOGGLE_PLAY" });
    onAnalytics?.({ type: "autoplay_toggle", playing: next });
  }, [state.playing, onAnalytics]);

  // ── Mark transition complete after CSS duration ────────────────────────────

  useEffect(() => {
    if (!state.transitioning) return;
    const id = setTimeout(
      () => dispatch({ type: "TRANSITION_END" }),
      config.transitionMs + 50 // small buffer over CSS duration
    );
    return () => clearTimeout(id);
  }, [state.transitioning, config.transitionMs]);

  // ── Autoplay ──────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!state.playing) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }
    timerRef.current = setTimeout(() => {
      goTo(clamp(state.current + 1), "autoplay");
    }, config.autoplayMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [state.playing, state.current, config.autoplayMs, clamp, goTo]);

  // ── Keyboard navigation ───────────────────────────────────────────────────

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Only handle when the carousel container (or a child) has focus
      if (!trackRef.current?.closest("[data-carousel]")?.contains(document.activeElement)) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev("keyboard");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next("keyboard");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [next, prev]);

  // ── Image preloading ──────────────────────────────────────────────────────

  useEffect(() => {
    // Preload the next slide's image so it's already decoded when it appears
    const nextIdx = clamp(state.current + 1);
    const src = slides[nextIdx]?.image.src;
    if (!src || typeof window === "undefined") return;
    const img = new window.Image();
    img.src = src;
    img.fetchPriority = "low";
  }, [state.current, slides, clamp]);

  // ── Touch / swipe handlers (attached via containerProps) ──────────────────

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!config.swipe) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }, [config.swipe]);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!config.swipe || touchStartX.current === null || touchStartY.current === null) return;

      const dx = e.changedTouches[0].clientX - touchStartX.current;
      const dy = e.changedTouches[0].clientY - touchStartY.current;

      // Ignore mostly-vertical swipes (user is scrolling, not swiping the carousel)
      if (Math.abs(dy) > Math.abs(dx)) {
        touchStartX.current = null;
        touchStartY.current = null;
        return;
      }

      if (Math.abs(dx) >= config.swipeThreshold) {
        const direction = dx < 0 ? "left" : "right";
        onAnalytics?.({ type: "swipe", slideId: slides[state.current].id, index: state.current, direction });
        if (direction === "left") next("swipe");
        else prev("swipe");
      }

      touchStartX.current = null;
      touchStartY.current = null;
    },
    [config.swipe, config.swipeThreshold, next, prev, onAnalytics, slides, state.current]
  );

  // ── Hover pause/resume ────────────────────────────────────────────────────

  const handleMouseEnter = useCallback(() => {
    if (config.pauseOnHover && !userPausedRef.current) {
      dispatch({ type: "SET_PLAYING", playing: false });
    }
  }, [config.pauseOnHover]);

  const handleMouseLeave = useCallback(() => {
    if (config.pauseOnHover && !userPausedRef.current) {
      dispatch({ type: "SET_PLAYING", playing: true });
    }
  }, [config.pauseOnHover]);

  // ── Focus pause/resume ────────────────────────────────────────────────────

  const handleFocusIn = useCallback(() => {
    if (config.pauseOnFocus && !userPausedRef.current) {
      dispatch({ type: "SET_PLAYING", playing: false });
    }
  }, [config.pauseOnFocus]);

  const handleFocusOut = useCallback(
    (e: React.FocusEvent) => {
      // Only resume when focus leaves the carousel entirely
      const carousel = trackRef.current?.closest("[data-carousel]");
      if (carousel && !carousel.contains(e.relatedTarget as Node)) {
        if (config.pauseOnFocus && !userPausedRef.current) {
          dispatch({ type: "SET_PLAYING", playing: true });
        }
      }
    },
    [config.pauseOnFocus]
  );

  // ── Props bundle for the carousel container ───────────────────────────────

  const containerProps: React.HTMLAttributes<HTMLElement> = {
    onMouseEnter: handleMouseEnter,
    onMouseLeave: handleMouseLeave,
    onFocusCapture: handleFocusIn,
    onBlurCapture: handleFocusOut,
    onTouchStart: handleTouchStart as unknown as React.TouchEventHandler,
    onTouchEnd: handleTouchEnd as unknown as React.TouchEventHandler,
  };

  return {
    ...state,
    goTo,
    next,
    prev,
    togglePlay,
    pause,
    resume,
    containerProps,
    trackRef,
  };
}
