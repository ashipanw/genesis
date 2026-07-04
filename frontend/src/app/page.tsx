import HeroCarousel from "@/components/carousel/HeroCarousel";
import { HERO_SLIDES } from "@/data/carouselSlides";
import ProgramCard from "@/components/ProgramCard";
import NewsCard from "@/components/NewsCard";
import { FeaturedCurrentAffairCard, CurrentAffairMiniCard } from "@/components/CurrentAffairCards";
import { FeaturedTopperCard, SmallTopperCard } from "@/components/TopperCards";
import ResourceCard from "@/components/ResourceCard";
import FacultyCard from "@/components/FacultyCard";
import EventCard from "@/components/EventCard";
import StoryCarousel from "@/components/StoryCarousel";
import {
  api,
  type Course,
  type Testimonial,
  type BlogPost,
  type CurrentAffair,
  type Topper,
  type ResourceItem,
  type Faculty,
  type EventItem,
} from "@/lib/api";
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

function SectionHeader({ kicker, title, href, linkLabel }: { kicker: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex items-end justify-between mb-10">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wide accent-text">{kicker}</span>
        <h2 className="text-h2 mt-2">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="hidden md:inline-flex items-center gap-1 text-sm font-semibold accent-text shrink-0">
          {linkLabel || "View all"} <ArrowRight size={15} />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [
    { courses },
    { testimonials },
    { posts },
    { items: currentAffairs },
    { toppers },
    { resources },
    { faculty },
    { events },
  ] = await Promise.all([
    safeGet<{ courses: Course[] }>("/courses", { courses: [] }),
    safeGet<{ testimonials: Testimonial[] }>("/testimonials", { testimonials: [] }),
    safeGet<{ posts: BlogPost[] }>("/blog", { posts: [] }),
    safeGet<{ items: CurrentAffair[] }>("/current-affairs", { items: [] }),
    safeGet<{ toppers: Topper[] }>("/toppers", { toppers: [] }),
    safeGet<{ resources: ResourceItem[] }>("/resources", { resources: [] }),
    safeGet<{ faculty: Faculty[] }>("/faculty", { faculty: [] }),
    safeGet<{ events: EventItem[] }>("/events", { events: [] }),
  ]);

  const programCourses = courses.slice(0, 3);
  const newsPosts = posts.slice(0, 4);
  const featuredAffair = currentAffairs.find((a) => a.is_featured) || currentAffairs[0];
  const miniAffairs = currentAffairs.filter((a) => a.id !== featuredAffair?.id).slice(0, 4);
  const featuredTopper = toppers.find((t) => t.is_featured) || toppers[0];
  const smallToppers = toppers.filter((t) => t.id !== featuredTopper?.id).slice(0, 3);
  const featuredResources = resources.slice(0, 4);
  const featuredFaculty = faculty.slice(0, 3);
  const upcomingEvents = events.slice(0, 3);

  return (
    <>
      {/* Hero Carousel */}
      <HeroCarousel slides={HERO_SLIDES} />

      {/* 3 Program Cards */}
      {programCourses.length > 0 && (
        <section className="container-page section-pad">
          <SectionHeader kicker="Programs" title="Choose your track" href="/courses" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {programCourses.map((c) => (
              <ProgramCard key={c.id} course={c} />
            ))}
          </div>
        </section>
      )}

      {/* 4 Latest UPSC News Cards */}
      {newsPosts.length > 0 && (
        <section className="container-page section-pad !pt-0">
          <SectionHeader kicker="Stay informed" title="Latest UPSC news" href="/blog" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {newsPosts.map((p) => (
              <NewsCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      {/* Featured Current Affairs + 4 Mini Cards */}
      {featuredAffair && (
        <section className="container-page section-pad !pt-0">
          <SectionHeader kicker="Current affairs" title="What's shaping today's news" href="/current-affairs" />
          <div className="mb-8">
            <FeaturedCurrentAffairCard item={featuredAffair} />
          </div>
          {miniAffairs.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {miniAffairs.map((a) => (
                <CurrentAffairMiniCard key={a.id} item={a} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Featured Topper + 3 Small Topper Cards */}
      {featuredTopper && (
        <section className="container-page section-pad !pt-0">
          <SectionHeader kicker="Results" title="Our toppers" href="/results" />
          <div className="mb-8">
            <FeaturedTopperCard topper={featuredTopper} />
          </div>
          {smallToppers.length > 0 && (
            <div className="grid sm:grid-cols-3 gap-8">
              {smallToppers.map((t) => (
                <SmallTopperCard key={t.id} topper={t} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4 Resource Cards */}
      {featuredResources.length > 0 && (
        <section className="container-page section-pad !pt-0">
          <SectionHeader kicker="Free resources" title="Study material to get you started" href="/resources" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {featuredResources.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </section>
      )}

      {/* 3 Faculty Cards */}
      {featuredFaculty.length > 0 && (
        <section className="container-page section-pad !pt-0">
          <SectionHeader kicker="Meet the mentors" title="Faculty who've been there" href="/about" />
          <div className="grid sm:grid-cols-3 gap-8">
            {featuredFaculty.map((f) => (
              <FacultyCard key={f.id} faculty={f} />
            ))}
          </div>
        </section>
      )}

      {/* Events */}
      {upcomingEvents.length > 0 && (
        <section className="container-page section-pad !pt-0">
          <SectionHeader kicker="What's on" title="Upcoming events" />
          <div className="grid md:grid-cols-3 gap-8">
            {upcomingEvents.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        </section>
      )}

      {/* Success stories carousel */}
      <StoryCarousel stories={testimonials.length ? testimonials : FALLBACK_STORIES} />

      <section className="container-page pb-24">
        <div className="card-radius border border-border-subtle bg-surface-accent p-10 md:p-16 text-center">
          <h2 className="text-h2 mb-3">Ready to begin your preparation?</h2>
          <p className="text-body-lg text-text-muted mb-7 max-w-xl mx-auto">
            Talk to our counsellors and find the right course for your goals.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 text-white font-semibold px-6 py-3 rounded-full accent-bg hover:bg-brand-blue-dark transition-colors"
          >
            Get in touch <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
