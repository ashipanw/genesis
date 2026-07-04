import type { Metadata } from "next";
import { api, type ResourceItem } from "@/lib/api";
import ResourceCard from "@/components/ResourceCard";

export const metadata: Metadata = {
  title: "Free Resources | Genesis Coaching Institute",
  description: "Free downloadable study material, formula sheets, and recordings for UPSC, Banking, and SSC prep.",
};

async function getResources(): Promise<ResourceItem[]> {
  try {
    const { resources } = await api.get<{ resources: ResourceItem[] }>("/resources");
    return resources;
  } catch {
    return [];
  }
}

export default async function ResourcesPage() {
  const resources = await getResources();

  return (
    <section className="container-page section-pad">
      <h1 className="text-h1" style={{ fontSize: "48px" }}>Free Resources</h1>
      <p className="text-body-lg text-text-muted mt-3 mb-10 max-w-xl">
        Study material you can download right now — no enrollment required.
      </p>

      {resources.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {resources.map((r) => (
            <ResourceCard key={r.id} resource={r} />
          ))}
        </div>
      ) : (
        <p className="text-text-muted text-sm">No resources published yet. Check back soon.</p>
      )}
    </section>
  );
}
