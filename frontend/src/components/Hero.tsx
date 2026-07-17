"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export default function Hero() {
  return (
    <section className="shell-page pt-16 md:pt-20 pb-12">
      <div className="grid md:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <span className="inline-block text-xs font-semibold uppercase tracking-wide accent-text bg-surface-accent px-3 py-1 rounded-full mb-5">
            Admissions open for 2026 batches
          </span>
          <h1 className="text-h1">
            Shape Your Future <br />
            <span className="accent-text">with Genesis</span>
          </h1>
          <p className="text-body-lg text-text-muted mt-5 max-w-md">
            Structured courses, real mentorship, and a track record of results for UPSC,
            Banking, SSC, and skill-development aspirants.
          </p>
          <div className="flex flex-wrap gap-4 mt-8">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 text-sm font-semibold px-6 py-3 rounded-full text-white accent-bg hover:bg-brand-blue-dark transition-colors"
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

        {/* Large photography panel — classroom/students, per spec (no heavy gradient) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
          className="relative aspect-[4/3] card-radius overflow-hidden bg-surface-muted"
        >
          {/* Replace this with a real photo: students/classroom/faculty image */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=1200&auto=format&fit=crop"
            alt="Genesis students in a classroom"
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-5 left-5 right-5 bg-white/95 backdrop-blur rounded-2xl p-4 shadow-lg">
            <p className="text-sm font-medium text-foreground/90">
              "Genesis didn't just teach me the syllabus — it taught me how to think under pressure."
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
