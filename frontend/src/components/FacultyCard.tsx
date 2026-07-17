import type { Faculty } from "@/lib/api";

export default function FacultyCard({ faculty }: { faculty: Faculty }) {
  return (
    <div className="card-radius border border-border-subtle bg-white overflow-hidden flex flex-col">
      <div className="aspect-[4/3] bg-surface-muted overflow-hidden">
        {faculty.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={faculty.avatar_url} alt={faculty.full_name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center accent-bg text-white font-display text-4xl font-bold">
            {faculty.full_name.charAt(0)}
          </div>
        )}
      </div>
      <div className="p-6 flex flex-col gap-1">
        <h4 className="text-h3" style={{ fontSize: "20px" }}>{faculty.full_name}</h4>
        {faculty.designation && <p className="text-sm accent-text font-medium">{faculty.designation}</p>}
        {faculty.years_experience ? (
          <p className="text-sm text-text-muted mt-1">{faculty.years_experience}+ years experience</p>
        ) : null}
        {faculty.subjects && faculty.subjects.length > 0 && (
          <p className="text-sm text-text-muted mt-1">{faculty.subjects.join(", ")}</p>
        )}
      </div>
    </div>
  );
}
