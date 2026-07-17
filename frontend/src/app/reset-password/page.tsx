"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setError("");
    try {
      await api.post("/auth/reset-password", { token, newPassword });
      setStatus("done");
      setTimeout(() => router.push("/login"), 1500);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Could not reset password");
    }
  }

  if (!token) {
    return <p className="text-sm text-red-600">Missing or invalid reset link. Please request a new one.</p>;
  }

  return (
    <>
      <h1 className="font-display text-3xl font-bold mb-2">Set a new password</h1>
      <p className="text-text-muted mb-8">Choose a strong password for your account.</p>

      {status === "done" ? (
        <p className="text-sm text-green-600">Password updated — redirecting to login…</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1.5">New password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full text-sm font-semibold px-5 py-3 rounded-full text-white brand-gradient-bg hover:opacity-90 disabled:opacity-60"
          >
            {status === "loading" ? "Updating…" : "Update password"}
          </button>
        </form>
      )}
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <section className="container-page py-20 max-w-md">
      <Suspense fallback={<p className="text-text-muted text-sm">Loading…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </section>
  );
}
