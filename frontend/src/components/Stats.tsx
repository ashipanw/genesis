const stats = [
  { value: "12,000+", label: "Students enrolled" },
  { value: "87%", label: "Selection success rate" },
  { value: "40+", label: "Expert faculty" },
  { value: "15", label: "Years of mentorship" },
];

export default function Stats() {
  return (
    <section className="container-page py-16">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 rounded-3xl bg-surface-muted p-10">
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <p className="font-display text-3xl md:text-4xl font-extrabold brand-gradient-text">{s.value}</p>
            <p className="text-sm text-text-muted mt-1">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
