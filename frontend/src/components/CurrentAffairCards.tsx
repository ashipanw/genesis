import Link from "next/link";
import type { CurrentAffair } from "@/lib/api";

export function FeaturedCurrentAffairCard({ item }: { item: CurrentAffair }) {
  const date = new Date(item.published_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <Link
      href={`/current-affairs/${item.slug}`}
      className="group card-radius border border-border-subtle bg-white overflow-hidden grid md:grid-cols-2 hover:shadow-xl transition-shadow"
    >
      <div className="aspect-[16/10] md:aspect-auto bg-surface-muted overflow-hidden">
        {item.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.cover_image_url} alt={item.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-muted text-sm">{item.category}</div>
        )}
      </div>
      <div className="p-8 md:p-10 flex flex-col gap-4 justify-center">
        <span className="text-xs font-semibold uppercase tracking-wide accent-text">{item.category} · {date}</span>
        <h3 className="text-h3 group-hover:accent-text transition-colors">{item.title}</h3>
        {item.summary && <p className="text-body-lg text-text-muted line-clamp-3">{item.summary}</p>}
      </div>
    </Link>
  );
}

export function CurrentAffairMiniCard({ item }: { item: CurrentAffair }) {
  const date = new Date(item.published_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <Link
      href={`/current-affairs/${item.slug}`}
      className="group card-radius border border-border-subtle bg-white p-5 flex flex-col gap-2 hover:shadow-md transition-shadow"
    >
      <span className="text-xs font-medium text-text-muted">{item.category} · {date}</span>
      <h4 className="font-semibold leading-snug group-hover:accent-text transition-colors line-clamp-2">{item.title}</h4>
      {item.summary && <p className="text-sm text-text-muted line-clamp-2">{item.summary}</p>}
    </Link>
  );
}
