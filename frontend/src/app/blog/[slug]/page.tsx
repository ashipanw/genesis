import { api } from "@/lib/api";
import { notFound } from "next/navigation";

type Post = {
  id: string;
  title: string;
  content: string;
  cover_image_url?: string;
  author_name?: string;
  created_at: string;
};

async function getPost(slug: string) {
  try {
    const { post } = await api.get<{ post: Post }>(`/blog/${slug}`);
    return post;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  return { title: `${post.title} | Genesis Coaching Institute` };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return notFound();

  const date = new Date(post.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <article className="container-page section-pad max-w-3xl">
      <span className="text-sm text-text-muted">{date}{post.author_name ? ` · ${post.author_name}` : ""}</span>
      <h1 className="text-h2 mt-2 mb-8">{post.title}</h1>
      {post.cover_image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_image_url} alt={post.title} className="w-full aspect-video object-cover card-radius mb-8" />
      )}
      <div className="text-body-lg whitespace-pre-line text-foreground/90">{post.content}</div>
    </article>
  );
}
