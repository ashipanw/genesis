import Link from "next/link";
import type { BlogPost } from "@/lib/api";

export default function NewsCard({ post }: { post: BlogPost }) {
  const date = new Date(post.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group card-radius border border-border-subtle bg-white overflow-hidden flex flex-col hover:shadow-lg transition-shadow"
    >
      <div className="aspect-[16/9] bg-surface-muted overflow-hidden">
        {post.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover_image_url} alt={post.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-muted text-sm">News</div>
        )}
      </div>
      <div className="p-5 flex flex-col gap-2">
        <span className="text-xs font-medium text-text-muted">{date}</span>
        <h4 className="font-semibold leading-snug group-hover:accent-text transition-colors line-clamp-2">{post.title}</h4>
        {post.excerpt && <p className="text-sm text-text-muted line-clamp-2">{post.excerpt}</p>}
      </div>
    </Link>
  );
}
