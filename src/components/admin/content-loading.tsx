export function AdminContentLoading() {
  return <div className="cms-loading" role="status" aria-label="Loading section">
    <span className="cms-loading-label">Loading section…</span>
    <div aria-hidden="true" className="cms-loading-heading" />
    <div aria-hidden="true" className="cms-loading-grid">
      <div /><div /><div />
    </div>
    <div aria-hidden="true" className="cms-loading-body" />
  </div>;
}
