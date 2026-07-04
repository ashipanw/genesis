import type { Metadata } from "next";
import { api, type CurrentAffair } from "@/lib/api";
import { FeaturedCurrentAffairCard, CurrentAffairMiniCard } from "@/components/CurrentAffairCards";

export const metadata: Metadata = {
  title: "Current Affairs | Genesis Coaching Institute",
  description: "Daily current affairs coverage for UPSC, Banking and SSC exam preparation.",
};

async function getAffairs(): Promise<CurrentAffair[]> {
  try {
    const { items } = await api.get<{ items: CurrentAffair[] }>("/current-affairs");
    return items;
  } catch {
    return [];
  }
}

export default async function CurrentAffairsPage() {
  const items = await getAffairs();
  const featured = items.find((a) => a.is_featured) || items[0];
  const rest = items.filter((a) => a.id !== featured?.id);

  return (
    <section className="container-page section-pad">
      <h1 className="text-h1" style={{ fontSize: "48px" }}>Current Affairs</h1>
      <p className="text-body-lg text-text-muted mt-3 mb-10 max-w-xl">
        Daily updates mapped to UPSC, Banking and SSC syllabi.
      </p>

      {featured ? (
        <>
          <div className="mb-8">
            <FeaturedCurrentAffairCard item={featured} />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {rest.map((a) => (
              <CurrentAffairMiniCard key={a.id} item={a} />
            ))}
          </div>
        </>
      ) : (
        <p className="text-text-muted text-sm">No current affairs published yet. Check back soon.</p>
      )}
    </section>
  );
}
