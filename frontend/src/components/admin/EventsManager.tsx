"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { Trash2 } from "lucide-react";
import ImageUploadField from "./ImageUploadField";

type Item = {
  id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  event_date: string;
  location: string | null;
};

const empty = { title: "", description: "", cover_image_url: "", event_date: "", location: "" };

export default function EventsManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function load(token: string) {
    api.get<{ events: Item[] }>("/admin/events", token).then((d) => setItems(d.events)).catch(() => setItems([])).finally(() => setLoading(false));
  }

  useEffect(() => {
    const token = getToken();
    if (token) load(token);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    setError("");
    try {
      await api.post("/admin/events", form, token);
      setForm(empty);
      load(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  async function handleDelete(id: string) {
    const token = getToken();
    if (!token) return;
    await api.del(`/admin/events/${id}`, token);
    setItems((s) => s.filter((i) => i.id !== id));
  }

  if (loading) return <p className="text-text-muted text-sm">Loading…</p>;

  return (
    <div className="grid md:grid-cols-[380px_1fr] gap-10">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border-subtle p-6 h-fit">
        <h3 className="font-display text-lg font-semibold">Add an event</h3>
        <ImageUploadField label="Cover image" value={form.cover_image_url} onChange={(url) => update("cover_image_url", url)} />
        <div>
          <label className="text-sm font-medium block mb-1.5">Title</label>
          <input required value={form.title} onChange={(e) => update("title", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1.5">Description</label>
          <textarea rows={2} value={form.description} onChange={(e) => update("description", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1.5">Date & time</label>
            <input required type="datetime-local" value={form.event_date} onChange={(e) => update("event_date", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Location</label>
            <input value={form.location} onChange={(e) => update("location", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="w-full text-sm font-semibold px-5 py-3 rounded-full text-white accent-bg">Add</button>
      </form>

      <div className="space-y-3">
        {items.length ? items.map((i) => (
          <div key={i.id} className="rounded-2xl border border-border-subtle p-5 flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold">{i.title}</p>
              <p className="text-xs text-text-muted">
                {new Date(i.event_date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                {i.location ? ` · ${i.location}` : ""}
              </p>
            </div>
            <button onClick={() => handleDelete(i.id)} className="text-text-muted hover:text-red-600 shrink-0"><Trash2 size={16} /></button>
          </div>
        )) : <p className="text-sm text-text-muted">No events added yet.</p>}
      </div>
    </div>
  );
}
