// "Used by" for a field in the builder (#123): every condition, calculation,
// link, rule, sum check or flow section that reads it.
import type { FieldReference } from '@/lib/forms/fieldReferences';

const KIND_LABELS: Record<FieldReference['kind'], string> = {
  condition: 'condition',
  calculation: 'calculation',
  link: 'linked value',
  rule: 'rule',
  sum: 'sum check',
  flow: 'build sheet flow',
};

export function UsedByList({ id, usages }: { id: string; usages: readonly FieldReference[] }) {
  if (usages.length === 0) {
    return <p id={id} className="text-xs text-muted-foreground">Not used by other fields.</p>;
  }
  return (
    <div id={id} className="text-xs">
      <p className="font-semibold">Used by</p>
      <ul className="list-disc pl-5 text-muted-foreground">
        {usages.map((usage, i) => (
          <li key={i}>{usage.by} ({KIND_LABELS[usage.kind]})</li>
        ))}
      </ul>
    </div>
  );
}

// Shown when a delete is refused: what still reads the field or step.
export function DeleteBlocked({ what, usages }: { what: string; usages: readonly FieldReference[] }) {
  return (
    <div role="alert" className="rounded-md border border-destructive p-2 text-xs text-destructive">
      <p className="font-semibold">This {what} cannot be deleted while it is used:</p>
      <ul className="list-disc pl-5">
        {usages.map((usage, i) => <li key={i}>{usage.by}</li>)}
      </ul>
      <p>Remove those references first, or switch the {what} off instead.</p>
    </div>
  );
}
