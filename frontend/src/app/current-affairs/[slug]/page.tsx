import { api } from "@/lib/api";
import { notFound } from "next/navigation";

type Item = {
  id: string;
  title: string;
  content: string;
  cover_image_url?: string;
  category: string;
  published_at: string;
};

async function getItem(slug: string) {
  try {
    const { item } = await api.get<{ item: Item }>(`/current-affairs/${slug}`);
    return item;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getItem(slug);
  if (!item) return {};
  return { title: `${item.title} | Genesis Coaching Institute` };
}

export default async function CurrentAffairDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getItem(slug);
  if (!item) return notFound();

  const date = new Date(item.published_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <article className="container-page section-pad max-w-3xl">
      <span className="text-xs font-semibold uppercase tracking-wide accent-text">{item.category} · {date}</span>
      <h1 className="text-h2 mt-3 mb-8">{item.title}</h1>
      {item.cover_image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.cover_image_url} alt={item.title} className="w-full aspect-video object-cover card-radius mb-8" />
      )}
      <div className="text-body-lg whitespace-pre-line text-foreground/90">{item.content || "Full coverage coming soon."}</div>
    </article>
  );
}
