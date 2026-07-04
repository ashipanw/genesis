"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CarouselSlide.tsx
// Renders a single slide. Handles:
//   • LQIP (low-quality image placeholder) → full image swap
//   • Dark/light theme overlay
//   • Lazy-load for off-screen slides, eager for the active one
//   • CTA click analytics
//   • No layout shift: aspect-ratio shell set on the parent
// ─────────────────────────────────────────────────────────────────────────────

import Link from "next/link";
import { memo } from "react";
import type { CarouselSlide as SlideType } from "@/types/carousel";
import type { AnalyticsHandler } from "@/types/carousel";

type Props = {
  slide: SlideType;
  index: number;
  isActive: boolean;
  isNext: boolean;
  onAnalytics?: AnalyticsHandler;
};

// Memoised — only re-renders when `isActive` or `isNext` change,
// which prevents 5–8 full slide trees re-rendering on every tick.
const CarouselSlide = memo(function CarouselSlide({ slide, index, isActive, isNext, onAnalytics }: Props) {
  const isDark = slide.theme !== "light";

  function trackCta(label: string, href: string, isPrimary: boolean) {
    onAnalytics?.({
      type: "cta_click",
      slideId: slide.id,
      index,
      ctaLabel: label,
      href,
      isPrimary,
    });
  }

  return (
    <div
      className="absolute inset-0 will-change-transform"
      aria-hidden={!isActive}
    >
      {/* ── Background image ───────────────────────────────────────────── */}
      {/*
        We use a plain <img> here (not next/image) because:
        1. Slides may point at arbitrary external URLs (S3, Unsplash, uploaded)
        2. We control loading/fetchpriority ourselves for the carousel strategy
        3. We need the LQIP placeholder technique that next/image replaces
      */}
      {/* Low-quality placeholder (solid color or tiny base64) — shown instantly */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-opacity duration-700"
        style={{
          backgroundColor: slide.image.color ?? "#1e1b4b",
          backgroundImage: slide.image.placeholder ? `url('${slide.image.placeholder}')` : undefined,
        }}
      />

      {/* Full-resolution image — loads progressively on top */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={slide.image.src}
        alt={slide.image.alt}
        // Only the active slide loads eagerly; the next slide preloads;
        // everything else is lazy (browser decides when to fetch)
        loading={isActive ? "eager" : isNext ? "lazy" : "lazy"}
        fetchPriority={isActive ? "high" : isNext ? "low" : "auto"}
        decoding={isActive ? "sync" : "async"}
        className="absolute inset-0 w-full h-full object-cover object-center"
        // CSS blend on top of the placeholder — fades in once decoded
        onLoad={(e) => {
          (e.currentTarget as HTMLImageElement).style.opacity = "1";
        }}
        style={{ opacity: 0, transition: "opacity 600ms ease" }}
      />

      {/* ── Gradient overlay (dark slides only) ────────────────────────── */}
      {isDark ? (
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/50 to-transparent" />
      )}

      {/* ── Slide content ───────────────────────────────────────────────── */}
      <div className="absolute inset-0 flex items-center">
        <div className="shell-page w-full">
          <div className="max-w-xl lg:max-w-2xl">
            {/* Badge */}
            {slide.badge && (
              <span
                className={`inline-block text-xs font-semibold uppercase tracking-widest px-3 py-1 rounded-full mb-5 ${
                  isDark ? "bg-white/20 text-white" : "bg-brand-blue/10 text-brand-blue"
                }`}
              >
                {slide.badge}
              </span>
            )}

            {/* Headline */}
            <h2
              className={`text-h1 mb-5 ${
                isDark ? "text-white" : "text-foreground"
              }`}
            >
              {slide.headline}
            </h2>

            {/* Description */}
            <p
              className={`text-body-lg mb-8 max-w-lg ${
                isDark ? "text-white/85" : "text-text-muted"
              }`}
            >
              {slide.description}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap gap-4">
              <Link
                href={slide.cta.href}
                onClick={() => trackCta(slide.cta.label, slide.cta.href, true)}
                className={`inline-flex items-center gap-2 text-sm font-semibold px-7 py-3.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isDark
                    ? "bg-white text-foreground hover:bg-white/90"
                    : "bg-brand-blue text-white hover:bg-brand-blue-dark"
                }`}
              >
                {slide.cta.label}
              </Link>

              {slide.ctaSecondary && (
                <Link
                  href={slide.ctaSecondary.href}
                  onClick={() => trackCta(slide.ctaSecondary!.label, slide.ctaSecondary!.href, false)}
                  className={`inline-flex items-center gap-2 text-sm font-semibold px-7 py-3.5 rounded-full border-2 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isDark
                      ? "border-white/60 text-white hover:bg-white/10 focus-visible:outline-white"
                      : "border-brand-blue/40 text-brand-blue hover:bg-brand-blue/5 focus-visible:outline-brand-blue"
                  }`}
                >
                  {slide.ctaSecondary.label}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default CarouselSlide;
