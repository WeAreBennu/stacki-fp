// Persistent sales rep contact help line shown in the build sheet outline (#217).
export function SalesRepContact() {
  return (
    <aside
      aria-label="Sales rep contact"
      className="mt-6 border-t border-border pt-4 text-xs leading-5 text-muted-foreground"
    >
      <p className="mb-2">Need a non-standard process? Contact your sales rep before you start.</p>
      <p>
        Contact your sales rep if you need help. If you do not know your sales rep, contact{' '}
        <a
          href="mailto:sales@qptechnologies.com"
          className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
        >
          sales@qptechnologies.com
        </a>
      </p>
    </aside>
  );
}
