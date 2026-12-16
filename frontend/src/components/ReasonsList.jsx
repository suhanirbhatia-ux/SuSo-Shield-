export default function ReasonsList({ reasons = [] }) {
  return (
    <section className="rounded-2xl border border-app-border bg-app-surface p-6 space-y-3 forced-border">
      <h3 className="text-base font-semibold text-app-text">Key Reasons</h3>
      {reasons.length === 0 ? (
        <p className="text-xs text-app-muted">
          No specific risk reasons were reported for this email.
        </p>
      ) : (
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-app-text">
          {reasons.map((reason, index) => (
            <li key={index}>{reason}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
