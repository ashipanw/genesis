"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getToken, getUser } from "@/lib/auth";
import { Trash2, UploadCloud, Image as ImageIcon } from "lucide-react";

type Story = {
  id: string;
  student_name: string;
  student_photo_url: string | null;
  course_name: string | null;
  rating: number;
  content: string;
  is_published: boolean;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export default function AdminStoriesPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    student_name: "",
    course_name: "",
    rating: 5,
    content: "",
    student_photo_url: "",
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function loadStories(token: string) {
    api
      .get<{ testimonials: Story[] }>("/admin/testimonials", token)
      .then((d) => setStories(d.testimonials))
      .catch(() => setStories([]))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    const token = getToken();
    const user = getUser();
    if (!token || !user || user.role !== "admin") {
      router.push("/login");
      return;
    }
    loadStories(token);
  }, [router]);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const token = getToken();
    if (!token) return;

    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API_BASE_URL}/admin/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      update("student_photo_url", data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    setError("");
    try {
      await api.post("/admin/testimonials", { ...form, is_published: true }, token);
      setForm({ student_name: "", course_name: "", rating: 5, content: "", student_photo_url: "" });
      if (fileInputRef.current) fileInputRef.current.value = "";
      loadStories(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save story");
    }
  }

  async function handleDelete(id: string) {
    const token = getToken();
    if (!token) return;
    await api.del(`/admin/testimonials/${id}`, token);
    setStories((s) => s.filter((story) => story.id !== id));
  }

  async function togglePublish(story: Story) {
    const token = getToken();
    if (!token) return;
    const updated = await api.put<{ testimonial: Story }>(
      `/admin/testimonials/${story.id}`,
      { is_published: !story.is_published },
      token
    );
    setStories((s) => s.map((x) => (x.id === story.id ? updated.testimonial : x)));
  }

  if (loading) return <section className="container-page py-20 text-text-muted">Loading…</section>;

  return (
    <section className="container-page py-16">
      <h1 className="font-display text-3xl font-bold mb-2">Homepage success stories</h1>
      <p className="text-text-muted mb-10">
        These appear in the rotating carousel on the homepage. Upload a photo and write the story below.
      </p>

      <div className="grid md:grid-cols-[380px_1fr] gap-10">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border-subtle p-6 h-fit">
          <h2 className="font-display text-lg font-semibold mb-2">Add a new story</h2>

          <div>
            <label className="text-sm font-medium block mb-1.5">Student photo</label>
            <div className="flex items-center gap-3">
              {form.student_photo_url ? (
                <img src={form.student_photo_url} alt="Preview" className="w-14 h-14 rounded-full object-cover" />
              ) : (
                <div className="w-14 h-14 rounded-full bg-surface-muted flex items-center justify-center text-text-muted">
                  <ImageIcon size={20} />
                </div>
              )}
              <label className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-full border border-border-subtle cursor-pointer hover:bg-surface-muted">
                <UploadCloud size={16} />
                {uploading ? "Uploading…" : "Upload image"}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} disabled={uploading} />
              </label>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1.5">Student name</label>
            <input
              required
              value={form.student_name}
              onChange={(e) => update("student_name", e.target.value)}
              className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-1.5">Course name (optional)</label>
            <input
              value={form.course_name}
              onChange={(e) => update("course_name", e.target.value)}
              className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-1.5">Rating</label>
            <select
              value={form.rating}
              onChange={(e) => update("rating", Number(e.target.value))}
              className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>{r} stars</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1.5">Story</label>
            <textarea
              required
              rows={4}
              value={form.content}
              onChange={(e) => update("content", e.target.value)}
              className="w-full rounded-lg border border-border-subtle px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={uploading}
            className="w-full text-sm font-semibold px-5 py-3 rounded-full text-white brand-gradient-bg hover:opacity-90 disabled:opacity-60"
          >
            Add to homepage carousel
          </button>
        </form>

        <div className="space-y-4">
          {stories.length ? (
            stories.map((s) => (
              <div key={s.id} className="rounded-2xl border border-border-subtle p-5 flex items-start gap-4">
                {s.student_photo_url ? (
                  <img src={s.student_photo_url} alt={s.student_name} className="w-12 h-12 rounded-full object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-full brand-gradient-bg flex items-center justify-center text-white font-semibold">
                    {s.student_name.charAt(0)}
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{s.student_name}</p>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => togglePublish(s)}
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          s.is_published ? "bg-green-100 text-green-700" : "bg-surface-muted text-text-muted"
                        }`}
                      >
                        {s.is_published ? "Published" : "Hidden"}
                      </button>
                      <button onClick={() => handleDelete(s.id)} className="text-text-muted hover:text-red-600">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  {s.course_name && <p className="text-xs text-text-muted">{s.course_name}</p>}
                  <p className="text-sm text-foreground/90 mt-1">{s.content}</p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-text-muted">No stories yet — add the first one.</p>
          )}
        </div>
      </div>
    </section>
  );
}
