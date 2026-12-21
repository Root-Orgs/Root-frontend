/**
 * Page title block for dashboard pages.
 *
 * Lives here rather than in `dashboard/layout.tsx`: a layout file may only
 * export its default component and Next's reserved names, and exporting
 * anything else from it fails route type-checking.
 */
export function PageHeading({
  title,
  lead,
  action,
}: {
  title: string;
  lead?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {lead && <p className="mt-1 text-sm text-muted">{lead}</p>}
      </div>
      {action}
    </div>
  );
}
