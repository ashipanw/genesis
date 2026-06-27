"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { getToken, getUser, clearSession } from "@/lib/auth";
import { BookOpen, FileText, LogOut, ClipboardList } from "lucide-react";

type EnrolledCourse = { id: string; title: string; slug: string; duration_weeks: number; status: string };
type Material = { id: string; title: string; file_url: string; course_title: string };

export default function DashboardPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    const user = getUser();
    if (!token || !user) {
      router.push("/login");
      return;
    }
    setName(user.full_name);

    Promise.all([
      api.get<{ courses: EnrolledCourse[] }>("/student/courses", token).catch(() => ({ courses: [] })),
      api.get<{ materials: Material[] }>("/student/materials", token).catch(() => ({ materials: [] })),
    ]).then(([c, m]) => {
      setCourses(c.courses);
      setMaterials(m.materials);
      setLoading(false);
    });
  }, [router]);

  function handleLogout() {
    clearSession();
    router.push("/login");
  }

  if (loading) return <section className="container-page py-20 text-text-muted">Loading your dashboard…</section>;

  return (
    <section className="container-page py-16">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="font-display text-3xl font-bold">Welcome back, {name.split(" ")[0]} 👋</h1>
          <p className="text-text-muted mt-1">Here's what's happening with your preparation.</p>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/dashboard/tests" className="flex items-center gap-1.5 text-sm font-semibold text-brand-blue">
            <ClipboardList size={16} /> Mock tests
          </Link>
          <button onClick={handleLogout} className="flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-foreground">
            <LogOut size={16} /> Log out
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-10">
        <div>
          <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
            <BookOpen size={18} /> Enrolled courses
          </h2>
          {courses.length ? (
            <ul className="space-y-3">
              {courses.map((c) => (
                <li key={c.id} className="rounded-xl border border-border-subtle p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">{c.title}</p>
                    <p className="text-xs text-text-muted">{c.duration_weeks} weeks · {c.status}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-muted">You're not enrolled in any course yet.</p>
          )}
        </div>

        <div>
          <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
            <FileText size={18} /> Study materials
          </h2>
          {materials.length ? (
            <ul className="space-y-3">
              {materials.map((m) => (
                <li key={m.id} className="rounded-xl border border-border-subtle p-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium">{m.title}</p>
                    <p className="text-xs text-text-muted">{m.course_title}</p>
                  </div>
                  <a href={m.file_url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand-blue">
                    Download
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-muted">No materials uploaded yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
