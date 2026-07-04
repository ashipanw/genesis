import CourseCard from "@/components/CourseCard";
import { api, type Course } from "@/lib/api";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Courses | Genesis Coaching Institute",
  description: "Browse UPSC, Banking, SSC, and skill-development courses at Genesis Coaching Institute.",
};

async function getCourses(): Promise<Course[]> {
  try {
    const { courses } = await api.get<{ courses: Course[] }>("/courses");
    return courses;
  } catch {
    return [];
  }
}

export default async function CoursesPage() {
  const courses = await getCourses();

  return (
    <section className="container-page py-16">
      <h1 className="font-display text-4xl font-bold mb-2">Our courses</h1>
      <p className="text-text-muted mb-10 max-w-xl">
        Structured, mentor-led programs designed around real exam patterns and timelines.
      </p>

      {courses.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      ) : (
        <p className="text-text-muted text-sm">No courses published yet. Check back soon.</p>
      )}
    </section>
  );
}
