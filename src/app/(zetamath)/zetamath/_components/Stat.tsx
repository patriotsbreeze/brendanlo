/** One figure of a page's top row, in a <dl className="stats">. */
export function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <b>{value}</b>
        <span className="note">{note}</span>
      </dd>
    </div>
  );
}
