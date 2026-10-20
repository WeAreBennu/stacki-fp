// Shared nav tabs for every /admin page. Wraps at narrow viewports
// instead of forcing the page to scroll sideways (issue #101).

export type AdminPage = 'dashboard' | 'users' | 'submissions' | 'audit';

const LINKS: Array<{ page: AdminPage; href: string; label: string }> = [
  { page: 'dashboard', href: '/admin', label: 'Dashboard' },
  { page: 'users', href: '/admin/users', label: 'Users' },
  { page: 'submissions', href: '/admin/submissions', label: 'Submissions' },
  { page: 'audit', href: '/admin/audit', label: 'Audit Log' },
];

export function AdminNav({ current }: { current: AdminPage }) {
  return (
    <nav className="flex flex-wrap gap-x-4 gap-y-2 border-b pb-4">
      {LINKS.map(({ page, href, label }) => (
        <a
          key={page}
          href={href}
          aria-current={page === current ? 'page' : undefined}
          className={
            page === current
              ? 'px-4 py-2 font-medium border-b-2 border-blue-500 text-blue-600'
              : 'px-4 py-2 font-medium text-gray-600 hover:text-gray-900'
          }
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
