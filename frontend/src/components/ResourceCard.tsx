"use client";

import { FileText, Video, Link as LinkIcon, FileBox, Download } from "lucide-react";
import type { ResourceItem } from "@/lib/api";

const ICONS: Record<ResourceItem["resource_type"], typeof FileText> = {
  pdf: FileText,
  doc: FileBox,
  video: Video,
  link: LinkIcon,
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export default function ResourceCard({ resource }: { resource: ResourceItem }) {
  const Icon = ICONS[resource.resource_type] || FileText;

  async function handleDownload() {
    try {
      const res = await fetch(`${API_BASE_URL}/resources/${resource.id}/download`, { method: "POST" });
      const data = await res.json();
      window.open(data.file_url || resource.file_url, "_blank");
    } catch {
      window.open(resource.file_url, "_blank");
    }
  }

  return (
    <button
      onClick={handleDownload}
      className="text-left card-radius border border-border-subtle bg-white p-6 flex flex-col gap-3 hover:shadow-md hover:-translate-y-0.5 transition-all"
    >
      <div className="w-11 h-11 rounded-xl bg-surface-accent flex items-center justify-center accent-text">
        <Icon size={20} />
      </div>
      <h4 className="font-semibold leading-snug">{resource.title}</h4>
      {resource.description && <p className="text-sm text-text-muted line-clamp-2">{resource.description}</p>}
      <span className="mt-auto flex items-center gap-1.5 text-sm font-semibold accent-text">
        <Download size={14} /> {resource.resource_type === "video" ? "Watch" : "Download"}
      </span>
    </button>
  );
}
