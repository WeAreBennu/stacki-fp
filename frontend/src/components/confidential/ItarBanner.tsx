// Export-control marking shown at the top of every ITAR controlled form and
// submission. The wording comes from the admin setting (itar_marking).

interface ItarBannerProps {
  marking: string;
}

export function ItarBanner({ marking }: ItarBannerProps) {
  return (
    <div
      role="note"
      aria-label="Export control notice"
      className="rounded-md border-2 border-red-700 bg-red-50 p-4 text-red-900"
    >
      <p className="text-sm font-bold uppercase tracking-wide">ITAR controlled</p>
      <p className="mt-1 whitespace-pre-line text-sm">{marking}</p>
    </div>
  );
}

// Marks a single confidential field. Visible text, not colour alone.
export function ConfidentialBadge() {
  return (
    <span className="ml-2 inline-block rounded border border-red-700 bg-red-50 px-1.5 py-0.5 align-middle text-xs font-semibold text-red-800">
      Confidential
    </span>
  );
}
