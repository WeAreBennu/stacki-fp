// A repeatable group's stored rows as a small table: one column per child
// field, one row per stored row. Empty rows are never shown. Confidential
// cells carry the badge; the server has already decrypted or redacted them.
// Recorded row toggles are listed above the table as "<toggle label>: Yes/No".

import { ConfidentialBadge } from '@/components/confidential/ItarBanner';
import { isRowEmpty } from '@/lib/forms/groupValidation';

type Row = Record<string, unknown>;

function columnsOf(rows: Row[]): string[] {
  const seen = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) seen.add(key);
  }
  return [...seen];
}

const cellText = (value: unknown) =>
  value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');

export function GroupRowsTable({
  label,
  fieldKey,
  rows,
  confidential,
  toggles,
  toggleLabels,
}: {
  label: string;
  fieldKey: string;
  rows: unknown[];
  confidential: Set<string>;
  toggles?: Record<string, unknown>;
  // Toggle labels from the form schema; a toggle without one shows its id.
  toggleLabels?: Record<string, string>;
}) {
  const stored = rows
    .map((row, index) => ({ row: (row ?? {}) as Row, index }))
    .filter(({ row }) => !isRowEmpty(row));
  const columns = columnsOf(stored.map(({ row }) => row));

  return (
    <>
      {Object.entries(toggles ?? {}).map(([id, on]) => (
        <p key={id} className="text-sm">{`${toggleLabels?.[id] ?? id}: ${on === true ? 'Yes' : 'No'}`}</p>
      ))}
      <table aria-label={label} className="w-full text-sm border-collapse">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="text-left text-xs uppercase text-gray-600 p-1 border-b">
                {column.replace(/_/g, ' ')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {stored.map(({ row, index }) => (
            <tr key={index}>
              {columns.map((column) => {
                const cellKey = `${fieldKey}[${index}].${column}`;
                return (
                  <td key={column} className="p-1 border-b align-top break-all">
                    {cellText(row[column])}
                    {confidential.has(cellKey) && <ConfidentialBadge />}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
