export default function Limitations({ limitations = [] }) {
  return (
    <section className="rounded-2xl border border-level-medium bg-chip-medium-bg p-6 space-y-3 forced-border">
      <h3 className="text-base font-semibold text-level-medium">
        Analysis Limitations &amp; Caveats
      </h3>
      {limitations.length === 0 ? (
        <p className="text-xs text-app-text">
          No additional analysis limitations were reported.
        </p>
      ) : (
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-app-text">
          {limitations.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
