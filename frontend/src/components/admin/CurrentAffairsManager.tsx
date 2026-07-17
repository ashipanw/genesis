"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { Trash2 } from "lucide-react";
import ImageUploadField from "./ImageUploadField";

type Item = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  cover_image_url: string | null;
  category: string;
  is_featured: boolean;
  is_published: boolean;
};

const empty = { title: "", slug: "", summary: "", content: "", category: "National", cover_image_url: "", is_featured: false };

function slugify(text: string) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export default function CurrentAffairsManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function load(token: string) {
    api.get<{ items: Item[] }>("/admin/current-affairs", token).then((d) => setItems(d.items)).catch(() => setItems([])).finally(() => setLoading(false));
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
      await api.post("/admin/current-affairs", { ...form, slug: form.slug || slugify(form.title) }, token);
      setForm(empty);
      load(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  async function handleDelete(id: string) {
    const token = getToken();
    if (!token) return;
    await api.del(`/admin/current-affairs/${id}`, token);
    setItems((s) => s.filter((i) => i.id !== id));
  }

  async function toggleFeatured(item: Item) {
    const token = getToken();
    if (!token) return;
    const updated = await api.put<{ item: Item }>(`/admin/current-affairs/${item.id}`, { is_featured: !item.is_featured }, token);
    setItems((s) => s.map((i) => (i.id === item.id ? updated.item : i)));
  }

  if (loading) return <p className="text-text-muted text-sm">Loading…</p>;

  return (
    <div className="grid md:grid-cols-[380px_1fr] gap-10">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border-subtle p-6 h-fit">
        <h3 className="font-display text-lg font-semibold">Add current affairs item</h3>
        <ImageUploadField label="Cover image" value={form.cover_image_url} onChange={(url) => update("cover_image_url", url)} />
        <div>
          <label className="text-sm font-medium block mb-1.5">Title</label>
          <input required value={form.title} onChange={(e) => update("title", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1.5">Category</label>
          <input value={form.category} onChange={(e) => update("category", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1.5">Summary (shown on cards)</label>
          <textarea rows={2} value={form.summary} onChange={(e) => update("summary", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1.5">Full content (detail page)</label>
          <textarea rows={4} value={form.content} onChange={(e) => update("content", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_featured} onChange={(e) => update("is_featured", e.target.checked)} />
          Feature this on the homepage
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="w-full text-sm font-semibold px-5 py-3 rounded-full text-white accent-bg">Add</button>
      </form>

      <div className="space-y-3">
        {items.length ? items.map((i) => (
          <div key={i.id} className="rounded-2xl border border-border-subtle p-5 flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold">{i.title}</p>
              <p className="text-xs text-text-muted">{i.category}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button onClick={() => toggleFeatured(i)} className={`text-xs font-semibold px-3 py-1 rounded-full ${i.is_featured ? "bg-amber-100 text-amber-700" : "bg-surface-muted text-text-muted"}`}>
                {i.is_featured ? "Featured" : "Feature"}
              </button>
              <button onClick={() => handleDelete(i.id)} className="text-text-muted hover:text-red-600"><Trash2 size={16} /></button>
            </div>
          </div>
        )) : <p className="text-sm text-text-muted">No current affairs items yet.</p>}
      </div>
    </div>
  );
}
