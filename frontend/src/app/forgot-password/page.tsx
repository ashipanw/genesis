"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      await api.post("/auth/forgot-password", { email });
    } finally {
      setStatus("sent"); // always show the same message, regardless of outcome
    }
  }

  return (
    <section className="container-page py-20 max-w-md">
      <h1 className="font-display text-3xl font-bold mb-2">Reset your password</h1>
      <p className="text-text-muted mb-8">Enter your email and we'll send you a reset link.</p>

      {status === "sent" ? (
        <p className="text-sm text-green-600">If that email exists, a reset link has been sent.</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full text-sm font-semibold px-5 py-3 rounded-full text-white brand-gradient-bg hover:opacity-90 disabled:opacity-60"
          >
            {status === "loading" ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}

      <p className="text-sm text-text-muted mt-6">
        <Link href="/login" className="text-brand-blue font-medium">Back to login</Link>
      </p>
    </section>
  );
}
