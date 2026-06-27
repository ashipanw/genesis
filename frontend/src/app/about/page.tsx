import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us | Genesis Coaching Institute",
  description: "Learn about Genesis Coaching Institute's mission, faculty, and approach to exam preparation.",
};

export default function AboutPage() {
  return (
    <section className="container-page py-16 max-w-3xl">
      <h1 className="font-display text-4xl font-bold mb-6">About Genesis</h1>
      <p className="text-text-muted text-lg mb-4">
        Genesis Coaching Institute was founded to make high-quality, mentor-led exam
        preparation accessible and structured. We focus on UPSC, Banking, SSC, and
        skill-development programs, combining experienced faculty with a disciplined,
        outcomes-driven curriculum.
      </p>
      <p className="text-text-muted text-lg">
        Every course is built around weekly milestones, regular assessments, and direct
        mentorship — because clearing a competitive exam takes more than content, it
        takes a system.
      </p>
    </section>
  );
}
