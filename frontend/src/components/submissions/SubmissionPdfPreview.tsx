// A CSS mock of the real generated PDF (issue #13 follow-up), shown inline
// on the submission detail page instead of raw form_data. It fetches the
// same section/field data the PDF renderer prints (/pdf route's #11
// pipeline) from a JSON sibling route, so the preview carries the same
// information and grouping as the real document without rendering or
// storing a file just to look at it. Colors/labels mirror src/lib/pdf/theme.ts.

import { useEffect, useState } from 'react';
import { stringifyFieldValue } from '@/lib/pdf/fieldValue';
import { isoDate } from '@/lib/format/isoDate';
import { authFetch } from '@/lib/db/authFetch';
import type { CustomerSubmission } from '@/lib/submissions/types';

interface PreviewSection {
  title: string;
  group?: string;
  fields: Array<{ label: string; value: unknown }>;
}

interface PreviewData {
  documentNumber: string | null;
  documentRevision: string | null;
  submittedAt: string;
  sections: PreviewSection[];
}

interface Props {
  submission: CustomerSubmission;
}

export function SubmissionPdfPreview({ submission }: Props) {
  const [data, setData] = useState<PreviewData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    authFetch(`/api/submissions/mine/${submission.reference}/sections`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((body) => {
        if (cancelled) return;
        if (!Array.isArray(body?.sections)) throw new Error('Malformed preview data');
        setData(body);
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [submission.reference]);

  const docLine = [
    data?.documentNumber ? `Doc ${data.documentNumber}` : null,
    data?.documentRevision ? `Rev ${data.documentRevision}` : null,
    `Submitted ${isoDate(data?.submittedAt ?? submission.created_at)}`,
  ].filter(Boolean).join('   ');

  return (
    <article className="mx-auto w-full max-w-xl overflow-hidden rounded-sm bg-white font-serif text-black shadow-md">
      <header className="flex items-start justify-between bg-[#991a2f] px-6 py-4 text-white">
        <h2 className="text-lg font-bold">Build Sheet</h2>
        <div className="text-right">
          <p className="text-xs font-bold tracking-wide">CUSTOMER COPY</p>
          <p className="font-mono text-[11px]">{docLine}</p>
        </div>
      </header>

      <div className="space-y-6 p-6">
        {error && (
          <p className="text-sm text-[#595959]">
            Couldn&rsquo;t load the full preview. The downloaded PDF still has everything.
          </p>
        )}

        {!data && !error && <p className="text-sm text-[#595959]">Loading preview...</p>}

        {data?.sections.length === 0 && <p className="text-sm text-[#595959]">No fields on this submission.</p>}

        {data?.sections.map((section, i) => (
          <section key={i}>
            <h3 className="border-b-2 border-[#333] pb-1 text-sm font-bold uppercase tracking-wide text-[#333]">
              {section.group ? `${section.group}: ${section.title}` : section.title}
            </h3>
            <dl className="mt-2 space-y-2">
              {section.fields.map((field, j) => (
                <div key={j}>
                  <dt className="text-[9px] font-bold uppercase tracking-wide text-[#595959]">{field.label}</dt>
                  <dd className="text-sm text-[#333]">{stringifyFieldValue(field.value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </article>
  );
}
