"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, getUser } from "@/lib/auth";
import CurrentAffairsManager from "@/components/admin/CurrentAffairsManager";
import ToppersManager from "@/components/admin/ToppersManager";
import ResourcesManager from "@/components/admin/ResourcesManager";
import EventsManager from "@/components/admin/EventsManager";

const TABS = [
  { id: "current-affairs", label: "Current Affairs" },
  { id: "toppers", label: "Toppers / Results" },
  { id: "resources", label: "Resources" },
  { id: "events", label: "Events" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AdminContentPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("current-affairs");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getToken();
    const user = getUser();
    if (!token || !user || user.role !== "admin") {
      router.push("/login");
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) return <section className="container-page py-20 text-text-muted">Loading…</section>;

  return (
    <section className="container-page section-pad">
      <h1 className="text-h2 mb-2">Homepage content</h1>
      <p className="text-body-lg text-text-muted mb-8">
        Manage the current affairs, results, resources, and events shown on the homepage.
      </p>

      <div className="flex gap-2 border-b border-border-subtle mb-10 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === t.id ? "border-brand-blue accent-text" : "border-transparent text-text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "current-affairs" && <CurrentAffairsManager />}
      {tab === "toppers" && <ToppersManager />}
      {tab === "resources" && <ResourcesManager />}
      {tab === "events" && <EventsManager />}
    </section>
  );
}
