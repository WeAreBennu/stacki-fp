import { emptyBlock, mono, table, td, th, tr } from '@/components/admin/adminStyles';
import { eyebrow } from '@/components/ui/traveler';
import type { FieldErrorStat, ValidationErrorStat } from '@/lib/analytics/types';
import { cn } from '@/lib/utils';

interface ValidationErrorsSectionProps {
  topErrors: ValidationErrorStat[];
  fieldErrors: FieldErrorStat[];
}

export function ValidationErrorsSection({ topErrors, fieldErrors }: ValidationErrorsSectionProps) {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section aria-labelledby="common-errors-heading" className="min-w-0 space-y-3">
        <h2 id="common-errors-heading" className={eyebrow}>Most common validation errors</h2>
        {topErrors.length === 0 ? (
          <p className={cn(emptyBlock, 'py-6 text-sm')}>
            No validation errors recorded in this period. Server-side submission errors will appear here automatically.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className={table}>
              <thead>
                <tr>
                  <th scope="col" className={th}>Field</th>
                  <th scope="col" className={th}>Error</th>
                  <th scope="col" className={cn(th, 'text-right')}>Count</th>
                </tr>
              </thead>
              <tbody>
                {topErrors.map((row) => (
                  <tr key={`${row.fieldKey}\0${row.errorMessage}`} className={tr}>
                    <td className={cn(td, mono, 'break-all')}>{row.fieldKey}</td>
                    <td className={cn(td, 'text-sm text-foreground')}>{row.errorMessage}</td>
                    <td className={cn(td, mono, 'text-right')}>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="field-errors-heading" className="min-w-0 space-y-3">
        <h2 id="field-errors-heading" className={eyebrow}>Errors by field</h2>
        {fieldErrors.length === 0 ? (
          <p className={cn(emptyBlock, 'py-6 text-sm')}>
            No field-level errors recorded in this period. Try a wider date range or check back after new submissions.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className={table}>
              <thead>
                <tr>
                  <th scope="col" className={th}>Field</th>
                  <th scope="col" className={th}>Most frequent issue</th>
                  <th scope="col" className={cn(th, 'text-right')}>Errors</th>
                </tr>
              </thead>
              <tbody>
                {fieldErrors.map((row) => (
                  <tr key={row.fieldKey} className={tr}>
                    <td className={cn(td, mono, 'break-all')}>{row.fieldKey}</td>
                    <td className={cn(td, 'text-sm text-foreground')}>{row.topMessage}</td>
                    <td className={cn(td, mono, 'text-right')}>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
