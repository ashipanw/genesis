"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { Trash2 } from "lucide-react";
import ImageUploadField from "./ImageUploadField";

type Item = {
  id: string;
  student_name: string;
  photo_url: string | null;
  exam_name: string;
  rank: string | null;
  year: number | null;
  quote: string | null;
  course_name: string | null;
  is_featured: boolean;
};

const empty = { student_name: "", photo_url: "", exam_name: "", rank: "", year: new Date().getFullYear(), quote: "", course_name: "", is_featured: false };

export default function ToppersManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function load(token: string) {
    api.get<{ toppers: Item[] }>("/admin/toppers", token).then((d) => setItems(d.toppers)).catch(() => setItems([])).finally(() => setLoading(false));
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
      await api.post("/admin/toppers", form, token);
      setForm(empty);
      load(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  async function handleDelete(id: string) {
    const token = getToken();
    if (!token) return;
    await api.del(`/admin/toppers/${id}`, token);
    setItems((s) => s.filter((i) => i.id !== id));
  }

  async function toggleFeatured(item: Item) {
    const token = getToken();
    if (!token) return;
    const updated = await api.put<{ topper: Item }>(`/admin/toppers/${item.id}`, { is_featured: !item.is_featured }, token);
    setItems((s) => s.map((i) => (i.id === item.id ? updated.topper : i)));
  }

  if (loading) return <p className="text-text-muted text-sm">Loading…</p>;

  return (
    <div className="grid md:grid-cols-[380px_1fr] gap-10">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border-subtle p-6 h-fit">
        <h3 className="font-display text-lg font-semibold">Add a topper</h3>
        <ImageUploadField label="Photo" value={form.photo_url} onChange={(url) => update("photo_url", url)} />
        <div>
          <label className="text-sm font-medium block mb-1.5">Student name</label>
          <input required value={form.student_name} onChange={(e) => update("student_name", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1.5">Exam</label>
            <input required value={form.exam_name} onChange={(e) => update("exam_name", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Rank</label>
            <input value={form.rank} onChange={(e) => update("rank", e.target.value)} placeholder="AIR 14" className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1.5">Year</label>
            <input type="number" value={form.year} onChange={(e) => update("year", Number(e.target.value))} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Course (optional)</label>
            <input value={form.course_name} onChange={(e) => update("course_name", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium block mb-1.5">Quote</label>
          <textarea rows={3} value={form.quote} onChange={(e) => update("quote", e.target.value)} className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm" />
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
              <p className="font-semibold">{i.student_name}</p>
              <p className="text-xs text-text-muted">{i.exam_name} {i.rank ? `· ${i.rank}` : ""} {i.year ? `· ${i.year}` : ""}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button onClick={() => toggleFeatured(i)} className={`text-xs font-semibold px-3 py-1 rounded-full ${i.is_featured ? "bg-amber-100 text-amber-700" : "bg-surface-muted text-text-muted"}`}>
                {i.is_featured ? "Featured" : "Feature"}
              </button>
              <button onClick={() => handleDelete(i.id)} className="text-text-muted hover:text-red-600"><Trash2 size={16} /></button>
            </div>
          </div>
        )) : <p className="text-sm text-text-muted">No toppers added yet.</p>}
      </div>
    </div>
  );
}
