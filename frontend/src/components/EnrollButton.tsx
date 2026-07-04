"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getToken, getUser } from "@/lib/auth";

export default function EnrollButton({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const token = typeof window !== "undefined" ? getToken() : null;
  const user = typeof window !== "undefined" ? getUser() : null;

  if (!token || !user) {
    return (
      <Link
        href="/register"
        className="block text-center text-sm font-semibold px-5 py-3 rounded-full text-white brand-gradient-bg hover:opacity-90 transition-opacity"
      >
        Enroll now
      </Link>
    );
  }

  if (user.role !== "student") {
    return (
      <button
        disabled
        className="block w-full text-center text-sm font-semibold px-5 py-3 rounded-full bg-surface-muted text-text-muted"
      >
        Student accounts only
      </button>
    );
  }

  async function startCheckout() {
    setError("");
    setLoading(true);
    try {
      const data = await api.post<{ checkout_url: string }>("/payments/checkout", { course_id: courseId }, token!);
      window.location.href = data.checkout_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={startCheckout}
        disabled={loading}
        className="block w-full text-center text-sm font-semibold px-5 py-3 rounded-full text-white brand-gradient-bg hover:opacity-90 transition-opacity disabled:opacity-60"
      >
        {loading ? "Redirecting to checkout…" : "Enroll & pay"}
      </button>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
