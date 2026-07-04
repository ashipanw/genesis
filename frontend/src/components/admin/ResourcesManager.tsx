"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { Trash2 } from "lucide-react";

type Item = {
  id: string;
  title: string;
  description: string | null;
  file_url: string;
  resource_type: "pdf" | "doc" | "video" | "link";
  category: string | null;
  download_count: number;
};

const empty = { title: "", description: "", file_url: "", resource_type: "pdf" as Item["resource_type"], category: "" };

export default function ResourcesManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function load(token: string) {
    api.get<{ resources: Item[] }>("/admin/resources", token).then((d) => setItems(d.resources)).catch(() => setItems([])).finally(() => setLoading(false));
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
      await api.post("/admin/resources", form, token);
      setForm(empty);
      load(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  async function handleDelete(id: string) {
    const token = getToken();
    if (!token) return;
    await api.del(`/admin/resources/${id}`, token);
    setItems((s) => s.filter((i) => i.id !== id));
  }

  if (loading) return <p className="text-text-muted text-sm">Loading…</p>;

  return (
    <div className="grid md:grid-cols-[380px_1fr] gap-10">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border-subtle p-6 h-fit">
        <h3 className="font-display text-lg font-semibold">Add a resource</h3>
        <p className="text-xs text-text-muted -mt-2">
          File URL should point to a hosted PDF/doc/video (e.g. an S3 link or YouTube URL) —
          this form doesn&apos;t upload the file itself, only links to it.
        </p>
        <div>
          <label className="text-sm font-medium block mb-1.5">Title</label>
          <input required value={form.title} onChange={(e) => update("title", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1.5">Description</label>
          <textarea rows={2} value={form.description} onChange={(e) => update("description", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1.5">File URL</label>
          <input required type="url" value={form.file_url} onChange={(e) => update("file_url", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1.5">Type</label>
            <select value={form.resource_type} onChange={(e) => update("resource_type", e.target.value as Item["resource_type"])} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm">
              <option value="pdf">PDF</option>
              <option value="doc">Doc</option>
              <option value="video">Video</option>
              <option value="link">Link</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Category</label>
            <input value={form.category} onChange={(e) => update("category", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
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
              <p className="text-xs text-text-muted">{i.resource_type.toUpperCase()} · {i.download_count} downloads</p>
            </div>
            <button onClick={() => handleDelete(i.id)} className="text-text-muted hover:text-red-600 shrink-0"><Trash2 size={16} /></button>
          </div>
        )) : <p className="text-sm text-text-muted">No resources added yet.</p>}
      </div>
    </div>
  );
}
