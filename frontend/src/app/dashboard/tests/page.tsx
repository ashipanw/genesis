"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { getToken, getUser } from "@/lib/auth";
import { ClipboardList, CheckCircle2 } from "lucide-react";

type AvailableTest = {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  total_marks: number;
  passing_marks: number;
  course_title: string;
  attempt_status: "in_progress" | "submitted" | null;
};

export default function TestsPage() {
  const router = useRouter();
  const [tests, setTests] = useState<AvailableTest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token || !getUser()) {
      router.push("/login");
      return;
    }
    api
      .get<{ tests: AvailableTest[] }>("/tests/available", token)
      .then((d) => setTests(d.tests))
      .catch(() => setTests([]))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) return <section className="container-page py-20 text-text-muted">Loading tests…</section>;

  return (
    <section className="container-page py-16">
      <h1 className="font-display text-3xl font-bold mb-2">Mock tests</h1>
      <p className="text-text-muted mb-10">Available for the courses you're enrolled in.</p>

      {tests.length ? (
        <div className="grid sm:grid-cols-2 gap-5">
          {tests.map((t) => (
            <div key={t.id} className="rounded-2xl border border-border-subtle p-6 flex flex-col gap-3">
              <p className="text-xs font-semibold uppercase text-brand-blue">{t.course_title}</p>
              <h2 className="font-display text-lg font-semibold">{t.title}</h2>
              <p className="text-sm text-text-muted">{t.description}</p>
              <div className="flex items-center gap-4 text-xs text-text-muted">
                <span className="flex items-center gap-1"><ClipboardList size={14} /> {t.duration_minutes} min</span>
                <span>{t.total_marks} marks</span>
              </div>

              {t.attempt_status === "submitted" ? (
                <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-green-600">
                  <CheckCircle2 size={16} /> Submitted
                </span>
              ) : (
                <Link
                  href={`/dashboard/tests/${t.id}`}
                  className="mt-2 inline-flex justify-center text-sm font-semibold px-5 py-2.5 rounded-full text-white brand-gradient-bg hover:opacity-90"
                >
                  {t.attempt_status === "in_progress" ? "Resume test" : "Start test"}
                </Link>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-text-muted text-sm">No mock tests available yet for your enrolled courses.</p>
      )}
    </section>
  );
}
