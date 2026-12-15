export default function Limitations({ limitations = [] }) {
  return (
    <section className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-6 space-y-3">
      <h3 className="text-base font-semibold text-amber-200">
        Analysis Limitations &amp; Caveats
      </h3>
      {limitations.length === 0 ? (
        <p className="text-xs text-amber-200/70">
          No additional analysis limitations were reported.
        </p>
      ) : (
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-amber-100/90">
          {limitations.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
