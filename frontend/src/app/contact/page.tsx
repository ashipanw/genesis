"use client";

import { useState } from "react";
import { api } from "@/lib/api";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      await api.post("/contact", form);
      setStatus("sent");
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="container-page py-16 max-w-2xl">
      <h1 className="font-display text-4xl font-bold mb-2">Get in touch</h1>
      <p className="text-text-muted mb-10">Questions about a course or admission? We usually reply within a day.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            placeholder="Your name"
            required
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            className="rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
          <input
            type="email"
            placeholder="Email address"
            required
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            className="rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>
        <input
          placeholder="Phone (optional)"
          value={form.phone}
          onChange={(e) => update("phone", e.target.value)}
          className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
        />
        <input
          placeholder="Subject"
          value={form.subject}
          onChange={(e) => update("subject", e.target.value)}
          className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
        />
        <textarea
          placeholder="How can we help?"
          required
          rows={5}
          value={form.message}
          onChange={(e) => update("message", e.target.value)}
          className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
        />

        <button
          type="submit"
          disabled={status === "loading"}
          className="text-sm font-semibold px-6 py-3 rounded-full text-white brand-gradient-bg hover:opacity-90 transition-opacity disabled:opacity-60"
        >
          {status === "loading" ? "Sending…" : "Send message"}
        </button>

        {status === "sent" && <p className="text-sm text-green-600">Message sent — we'll be in touch shortly.</p>}
        {status === "error" && <p className="text-sm text-red-600">Something went wrong. Please try again.</p>}
      </form>
    </section>
  );
}
