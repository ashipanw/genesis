"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export default function Hero() {
  return (
    <section className="container-page pt-16 md:pt-24 pb-12">
      <div className="grid md:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <span className="inline-block text-xs font-semibold uppercase tracking-wide text-brand-purple bg-brand-purple/10 px-3 py-1 rounded-full mb-5">
            Admissions open for 2026 batches
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-extrabold leading-tight">
            Shape Your Future <br />
            <span className="brand-gradient-text">with Genesis</span>
          </h1>
          <p className="text-text-muted text-lg mt-5 max-w-md">
            Structured courses, real mentorship, and a track record of results for UPSC,
            Banking, SSC, and skill-development aspirants.
          </p>
          <div className="flex flex-wrap gap-4 mt-8">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 text-sm font-semibold px-6 py-3 rounded-full text-white brand-gradient-bg hover:opacity-90 transition-opacity"
            >
              Explore courses <ArrowRight size={16} />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 text-sm font-semibold px-6 py-3 rounded-full border border-border-subtle hover:bg-surface-muted transition-colors"
            >
              Talk to a counsellor
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
          className="relative aspect-[4/3] rounded-3xl brand-gradient-bg overflow-hidden flex items-center justify-center"
        >
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_20%,white,transparent_45%)]" />
          <p className="font-display text-white text-2xl font-bold text-center px-10 relative z-10">
            “Genesis didn&apos;t just teach me the syllabus — it taught me how to think under pressure.”
          </p>
        </motion.div>
      </div>
    </section>
  );
}
