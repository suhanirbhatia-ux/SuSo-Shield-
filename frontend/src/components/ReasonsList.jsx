export default function ReasonsList({ reasons = [] }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-3">
      <h3 className="text-base font-semibold text-white">Key Reasons</h3>
      {reasons.length === 0 ? (
        <p className="text-xs text-slate-400">
          No specific risk reasons were reported for this email.
        </p>
      ) : (
        <ul className="min-w-0 list-disc pl-5 space-y-1.5 text-sm text-slate-200">
          {reasons.map((reason, index) => (
            <li
              key={index}
              className="break-all"
              style={{ overflowWrap: 'anywhere', maxWidth: '100%' }}
            >
              {reason}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
