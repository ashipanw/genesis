// ─────────────────────────────────────────────────────────────────────────────
// carousel.ts  —  All types for the Hero Carousel system
// ─────────────────────────────────────────────────────────────────────────────

export type CarouselSlide = {
  /** Unique stable identifier — used as React key + analytics ID */
  id: string;

  /** Primary large heading shown in the slide */
  headline: string;

  /** One or two sentence description below the heading */
  description: string;

  /** Primary call-to-action */
  cta: {
    label: string;
    href: string;
    /** Defaults to accent solid button */
    variant?: "primary" | "outline" | "ghost";
  };

  /** Optional secondary CTA (e.g. "Learn more") */
  ctaSecondary?: {
    label: string;
    href: string;
  };

  /** Background image — provide src + optional low-res placeholder for LQIP */
  image: {
    src: string;
    /** Used while the full image loads — a tiny base64 or a solid color */
    placeholder?: string;
    /** Alt text for screen readers */
    alt: string;
    /** Dominant background color while image loads — prevents CLS flash */
    color?: string;
  };

  /** Small badge / kicker above the headline */
  badge?: string;

  /** Slide accent theme — controls overlay + text colour treatment */
  theme?: "dark" | "light";
};

// ─── Carousel configuration ───────────────────────────────────────────────────

export type CarouselConfig = {
  /** Milliseconds between auto-advances. Default 5000 */
  autoplayMs: number;
  /** Transition duration in ms. Default 450 */
  transitionMs: number;
  /** Whether to loop infinitely. Default true */
  loop: boolean;
  /** Pause autoplay when the user hovers. Default true */
  pauseOnHover: boolean;
  /** Pause autoplay when a CTA receives keyboard focus. Default true */
  pauseOnFocus: boolean;
  /** Enable touch/swipe. Default true */
  swipe: boolean;
  /** Minimum px swipe distance to register as intentional. Default 50 */
  swipeThreshold: number;
};

export const DEFAULT_CONFIG: CarouselConfig = {
  autoplayMs: 5000,
  transitionMs: 450,
  loop: true,
  pauseOnHover: true,
  pauseOnFocus: true,
  swipe: true,
  swipeThreshold: 50,
};

// ─── Analytics event types ────────────────────────────────────────────────────

export type CarouselAnalyticsEvent =
  | { type: "slide_impression";  slideId: string; index: number; method: "autoplay" | "arrow" | "dot" | "swipe" | "keyboard" }
  | { type: "cta_click";         slideId: string; index: number; ctaLabel: string; href: string; isPrimary: boolean }
  | { type: "navigation";        slideId: string; index: number; direction: "next" | "prev"; method: "arrow" | "swipe" | "keyboard" }
  | { type: "autoplay_toggle";   playing: boolean }
  | { type: "swipe";             slideId: string; index: number; direction: "left" | "right" }
  | { type: "dot_click";         slideId: string; index: number };

export type AnalyticsHandler = (event: CarouselAnalyticsEvent) => void;

// ─── Hook return type ─────────────────────────────────────────────────────────

export type CarouselState = {
  /** 0-based index of the currently visible slide */
  current: number;
  /** Whether autoplay is running */
  playing: boolean;
  /** Whether a slide transition is in progress (used to block rapid clicks) */
  transitioning: boolean;
};

export type CarouselActions = {
  goTo: (index: number, method?: "autoplay" | "arrow" | "dot" | "swipe" | "keyboard") => void;
  next: (method?: "arrow" | "swipe" | "keyboard") => void;
  prev: (method?: "arrow" | "swipe" | "keyboard") => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
};
