import type { CarouselSlide } from "@/types/carousel";

// ─────────────────────────────────────────────────────────────────────────────
// carouselSlides.ts
//
// Production slide data for the Genesis Hero Carousel.
// Images: Unsplash placeholder URLs are used here so the site runs out of the
// box. In production, replace each `src` with:
//   • Your own WebP/AVIF images uploaded to S3 + served through CloudFront CDN
//   • Or the Genesis admin upload endpoint (/api/admin/upload)
//
// Image spec (for photographers / designers):
//   • Aspect ratio: 16:7  (e.g. 1920×840px)
//   • Format: WebP primary, AVIF for browsers that support it
//   • Size: ≤ 200KB after optimisation (use Squoosh / ImageOptim)
//   • Subject: students, classroom, celebration, faculty — high-resolution
//   • `color`: dominant background colour — prevents white flash during load
// ─────────────────────────────────────────────────────────────────────────────

export const HERO_SLIDES: CarouselSlide[] = [
  // ── Slide 1 · Admissions open ───────────────────────────────────────────
  {
    id: "admissions-2026",
    badge: "Admissions open — 2026 batches",
    headline: "Your Journey to the Civil Services Starts Here",
    description:
      "Join India's most structured UPSC preparation programme. Limited seats available for the July 2026 Foundation Batch.",
    cta: { label: "Apply now", href: "/register" },
    ctaSecondary: { label: "View all courses", href: "/courses" },
    image: {
      src: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=85&w=1920&auto=format&fit=crop",
      alt: "Students celebrating at a university campus",
      color: "#1e1b4b",
    },
    theme: "dark",
  },

  // ── Slide 2 · Topper showcase ───────────────────────────────────────────
  {
    id: "topper-2025-priya",
    badge: "UPSC CSE 2025 results",
    headline: "Priya Raghavan — AIR 14, UPSC Civil Services 2025",
    description:
      "Genesis alumni continue to lead the merit list year after year. Structured mentorship, weekly tests, and answer-writing practice make the difference.",
    cta: { label: "Meet our toppers", href: "/results" },
    ctaSecondary: { label: "Enrol in her batch", href: "/courses/upsc-civil-services-foundation" },
    image: {
      src: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?q=85&w=1920&auto=format&fit=crop",
      alt: "Student receiving an award on stage",
      color: "#14141f",
    },
    theme: "dark",
  },

  // ── Slide 3 · Scholarship ───────────────────────────────────────────────
  {
    id: "scholarship-2026",
    badge: "Genesis Merit Scholarship",
    headline: "Up to 80% Scholarship for Meritorious Students",
    description:
      "We believe financial constraints should never come in the way of your preparation. Apply before 30 June 2026 to be considered.",
    cta: { label: "Apply for scholarship", href: "/contact" },
    ctaSecondary: { label: "Eligibility criteria", href: "/courses" },
    image: {
      src: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=85&w=1920&auto=format&fit=crop",
      alt: "Student studying with books open on a desk",
      color: "#0f172a",
    },
    theme: "dark",
  },

  // ── Slide 4 · Upcoming batch ────────────────────────────────────────────
  {
    id: "banking-batch-july",
    badge: "New batch — 7 July 2026",
    headline: "Banking & SSC July Batch — Registration Closing Soon",
    description:
      "Weekday and weekend slots available for SBI PO, IBPS PO, and SSC CGL. Get access to 500+ mock tests from day one.",
    cta: { label: "Reserve your seat", href: "/courses/banking-ssc-exam-mastery" },
    ctaSecondary: { label: "Download schedule", href: "/resources" },
    image: {
      src: "https://images.unsplash.com/photo-1552664730-d307ca884978?q=85&w=1920&auto=format&fit=crop",
      alt: "Students in a modern classroom listening to a lecture",
      color: "#1e3a5f",
    },
    theme: "dark",
  },

  // ── Slide 5 · Success story ──────────────────────────────────────────────
  {
    id: "success-karan-2025",
    badge: "Student success story",
    headline: "Karan Mehta — SBI PO AIR 9 in His Very First Attempt",
    description:
      "\"The quant drills and timed mock tests at Genesis built a level of speed and accuracy I couldn't have developed on my own.\"",
    cta: { label: "Read Karan's story", href: "/results" },
    ctaSecondary: { label: "Start your prep", href: "/register" },
    image: {
      src: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=85&w=1920&auto=format&fit=crop",
      alt: "Young professional smiling confidently",
      color: "#14532d",
    },
    theme: "dark",
  },

  // ── Slide 6 · Free resources ─────────────────────────────────────────────
  {
    id: "free-resources-2026",
    badge: "Free for all aspirants",
    headline: "Download Our UPSC Prelims Syllabus Map — Free",
    description:
      "A single-page visual map of the complete GS Prelims syllabus, topic weights, and revision priority. No signup required.",
    cta: { label: "Download free resources", href: "/resources" },
    ctaSecondary: { label: "Explore test series", href: "/dashboard/tests" },
    image: {
      src: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?q=85&w=1920&auto=format&fit=crop",
      alt: "Open books and study notes on a table",
      color: "#1a1a2e",
    },
    theme: "dark",
  },

  // ── Slide 7 · Announcement ──────────────────────────────────────────────
  {
    id: "mock-test-marathon",
    badge: "Upcoming event · 12 July 2026",
    headline: "Free Mock Test Marathon — Open to All Aspirants",
    description:
      "Join 2000+ students for a full-day UPSC Prelims simulation. Detailed performance analytics provided free to every participant.",
    cta: { label: "Register for the event", href: "/contact" },
    ctaSecondary: { label: "See all events", href: "/#events" },
    image: {
      src: "https://images.unsplash.com/photo-1606761568499-6d2451b23c66?q=85&w=1920&auto=format&fit=crop",
      alt: "Large group of students writing an examination",
      color: "#3b0764",
    },
    theme: "dark",
  },
];
