"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { getToken, getUser, clearSession } from "@/lib/auth";
import { Users, BookOpen, GraduationCap, IndianRupee, LogOut, ImagePlus, LayoutGrid } from "lucide-react";

type Analytics = { total_students: number; total_courses: number; active_enrollments: number; total_revenue: number };

export default function AdminPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Analytics | null>(null);

  useEffect(() => {
    const token = getToken();
    const user = getUser();
    if (!token || !user || user.role !== "admin") {
      router.push("/login");
      return;
    }
    api.get<Analytics>("/admin/analytics", token).then(setStats).catch(() => setStats(null));
  }, [router]);

  function handleLogout() {
    clearSession();
    router.push("/login");
  }

  const cards = stats
    ? [
        { label: "Students", value: stats.total_students, icon: Users },
        { label: "Published courses", value: stats.total_courses, icon: BookOpen },
        { label: "Active enrollments", value: stats.active_enrollments, icon: GraduationCap },
        { label: "Total revenue", value: `₹${stats.total_revenue.toLocaleString("en-IN")}`, icon: IndianRupee },
      ]
    : [];

  return (
    <section className="container-page py-16">
      <div className="flex items-center justify-between mb-10">
        <h1 className="font-display text-3xl font-bold">Admin overview</h1>
        <div className="flex items-center gap-5">
          <Link href="/admin/content" className="flex items-center gap-1.5 text-sm font-semibold text-brand-blue">
            <LayoutGrid size={16} /> Homepage content
          </Link>
          <Link href="/admin/stories" className="flex items-center gap-1.5 text-sm font-semibold text-brand-blue">
            <ImagePlus size={16} /> Manage stories
          </Link>
          <button onClick={handleLogout} className="flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-foreground">
            <LogOut size={16} /> Log out
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-border-subtle p-6">
            <c.icon size={20} className="text-brand-blue mb-3" />
            <p className="font-display text-2xl font-bold">{c.value}</p>
            <p className="text-sm text-text-muted">{c.label}</p>
          </div>
        ))}
      </div>

      <p className="text-sm text-text-muted mt-10">
        Manage courses, students, materials, and announcements via the API at{" "}
        <code className="bg-surface-muted px-1.5 py-0.5 rounded">/api/admin/*</code> and{" "}
        <code className="bg-surface-muted px-1.5 py-0.5 rounded">/api/courses</code>. A full CRUD admin UI can be
        built out incrementally on top of these existing endpoints.
      </p>
    </section>
  );
}
