export default function Header({ summary, filters }) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="brand-title">Dashboard Overview</div>
      </div>

      <div className="topbar-meta">
        <div className="meta-block">
          <span>Snapshot</span>
          <strong>{summary?.snapshotDate || 'Loading'}</strong>
        </div>
        <div className="meta-block">
          <span>Window</span>
          <strong>
            {summary?.weekRange?.[0] || '--'} to {summary?.weekRange?.[1] || '--'}
          </strong>
        </div>
      </div>
    </header>
  )
}
