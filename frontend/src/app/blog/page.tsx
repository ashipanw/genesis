import type { Metadata } from "next";
import { api, type BlogPost } from "@/lib/api";
import NewsCard from "@/components/NewsCard";

export const metadata: Metadata = {
  title: "News & Blog | Genesis Coaching Institute",
  description: "Latest UPSC, Banking and SSC exam news, announcements, and articles from Genesis.",
};

async function getPosts(): Promise<BlogPost[]> {
  try {
    const { posts } = await api.get<{ posts: BlogPost[] }>("/blog");
    return posts;
  } catch {
    return [];
  }
}

export default async function BlogPage() {
  const posts = await getPosts();

  return (
    <section className="container-page section-pad">
      <h1 className="text-h1" style={{ fontSize: "48px" }}>News &amp; Blog</h1>
      <p className="text-body-lg text-text-muted mt-3 mb-10 max-w-xl">
        Exam updates, announcements, and articles from the Genesis team.
      </p>

      {posts.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts.map((p) => (
            <NewsCard key={p.id} post={p} />
          ))}
        </div>
      ) : (
        <p className="text-text-muted text-sm">No posts published yet. Check back soon.</p>
      )}
    </section>
  );
}
