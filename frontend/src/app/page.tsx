import Hero from "@/components/Hero";
import Stats from "@/components/Stats";
import CourseCard from "@/components/CourseCard";
import StoryCarousel from "@/components/StoryCarousel";
import { api, type Course, type Testimonial } from "@/lib/api";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

async function safeGet<T>(path: string, fallback: T): Promise<T> {
  try {
    return await api.get<T>(path);
  } catch {
    return fallback;
  }
}

const FALLBACK_STORIES: Testimonial[] = [
  {
    id: "fallback-1",
    student_name: "Ananya Sharma",
    course_name: "UPSC Civil Services Foundation",
    rating: 5,
    content: "Genesis gave me the structure and mentorship I needed to clear Prelims on my first attempt.",
  },
  {
    id: "fallback-2",
    student_name: "Rohit Verma",
    course_name: "Banking & SSC Exam Mastery",
    rating: 5,
    content: "The weekly mock tests were a game changer for my speed and accuracy.",
  },
];

export default async function HomePage() {
  const [{ courses }, { testimonials }] = await Promise.all([
    safeGet<{ courses: Course[] }>("/courses", { courses: [] }),
    safeGet<{ testimonials: Testimonial[] }>("/testimonials", { testimonials: [] }),
  ]);

  return (
    <>
      <Hero />
      <Stats />

      <section className="container-page py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-3xl font-bold">Popular courses</h2>
            <p className="text-text-muted mt-1">Pick a track and start preparing with structure.</p>
          </div>
          <Link href="/courses" className="hidden md:inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {courses.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.slice(0, 6).map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        ) : (
          <p className="text-text-muted text-sm">
            Courses will appear here once the API is connected and seeded.
          </p>
        )}
      </section>

      <StoryCarousel stories={testimonials.length ? testimonials : FALLBACK_STORIES} />

      <section className="container-page pb-24">
        <div className="rounded-3xl brand-gradient-bg text-white p-10 md:p-16 text-center">
          <h2 className="font-display text-3xl md:text-4xl font-bold mb-3">Ready to begin your preparation?</h2>
          <p className="opacity-90 mb-7 max-w-xl mx-auto">
            Talk to our counsellors and find the right course for your goals.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 bg-white text-brand-blue font-semibold px-6 py-3 rounded-full hover:opacity-90 transition-opacity"
          >
            Get in touch <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
