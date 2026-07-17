import type { Metadata } from "next";
import { api, type Topper } from "@/lib/api";
import { FeaturedTopperCard, SmallTopperCard } from "@/components/TopperCards";

export const metadata: Metadata = {
  title: "Results | Genesis Coaching Institute",
  description: "Meet Genesis students who cleared UPSC, Banking and SSC exams.",
};

async function getToppers(): Promise<Topper[]> {
  try {
    const { toppers } = await api.get<{ toppers: Topper[] }>("/toppers");
    return toppers;
  } catch {
    return [];
  }
}

export default async function ResultsPage() {
  const toppers = await getToppers();
  const featured = toppers.find((t) => t.is_featured) || toppers[0];
  const rest = toppers.filter((t) => t.id !== featured?.id);

  return (
    <section className="container-page section-pad">
      <h1 className="text-h1" style={{ fontSize: "48px" }}>Results</h1>
      <p className="text-body-lg text-text-muted mt-3 mb-10 max-w-xl">
        Real outcomes from Genesis students across UPSC, Banking, and SSC exams.
      </p>

      {featured ? (
        <>
          <div className="mb-8">
            <FeaturedTopperCard topper={featured} />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {rest.map((t) => (
              <SmallTopperCard key={t.id} topper={t} />
            ))}
          </div>
        </>
      ) : (
        <p className="text-text-muted text-sm">Results will be published here soon.</p>
      )}
    </section>
  );
}
