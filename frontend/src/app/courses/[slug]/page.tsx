import { api } from "@/lib/api";
import { notFound } from "next/navigation";
import { Clock, BarChart3, Users } from "lucide-react";
import EnrollButton from "@/components/EnrollButton";

type CourseDetail = {
  id: string;
  title: string;
  description: string;
  short_description: string;
  category: string;
  duration_weeks: number;
  price: number;
  level: string;
};

type Faculty = { id: string; full_name: string; designation: string; bio: string };

async function getCourse(slug: string) {
  try {
    return await api.get<{ course: CourseDetail; faculty: Faculty[] }>(`/courses/${slug}`);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCourse(slug);
  if (!data) return {};
  return {
    title: `${data.course.title} | Genesis Coaching Institute`,
    description: data.course.short_description,
  };
}

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCourse(slug);
  if (!data) return notFound();

  const { course, faculty } = data;

  return (
    <section className="container-page py-16 grid md:grid-cols-3 gap-12">
      <div className="md:col-span-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand-blue bg-brand-blue/10 px-3 py-1 rounded-full">
          {course.category}
        </span>
        <h1 className="font-display text-4xl font-bold mt-4 mb-4">{course.title}</h1>
        <p className="text-text-muted text-lg mb-8">{course.short_description}</p>
        <div className="prose prose-sm max-w-none text-foreground/90 whitespace-pre-line">
          {course.description}
        </div>

        {faculty.length > 0 && (
          <div className="mt-12">
            <h2 className="font-display text-2xl font-bold mb-5">Meet your mentors</h2>
            <div className="grid sm:grid-cols-2 gap-5">
              {faculty.map((f) => (
                <div key={f.id} className="rounded-2xl border border-border-subtle p-5">
                  <p className="font-semibold">{f.full_name}</p>
                  <p className="text-xs text-text-muted mb-2">{f.designation}</p>
                  <p className="text-sm text-foreground/80">{f.bio}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <aside className="rounded-2xl border border-border-subtle p-6 h-fit sticky top-24">
        <p className="font-display text-3xl font-extrabold mb-4">
          ₹{course.price.toLocaleString("en-IN")}
        </p>
        <ul className="space-y-3 text-sm text-text-muted mb-6">
          <li className="flex items-center gap-2"><Clock size={16} /> {course.duration_weeks} weeks</li>
          <li className="flex items-center gap-2"><BarChart3 size={16} /> {course.level} level</li>
          <li className="flex items-center gap-2"><Users size={16} /> Live + recorded sessions</li>
        </ul>
        <EnrollButton courseId={course.id} />
      </aside>
    </section>
  );
}
