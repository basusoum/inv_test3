function StatChip({ label, value, tone = 'default', sublabel }) {
  return (
    <div className={`stat-chip stat-chip-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {sublabel ? <small>{sublabel}</small> : null}
    </div>
  )
}

export default function Header({ summary, filters, alertStats }) {
  return (
    <>
      <header className="topbar">
        <div className="topbar-brand">
          <div className="brand-mark">BD</div>
          <div className="brand-copy">
            <div className="brand-title">PULSE Inventory Command Center</div>
            <div className="brand-subtitle">Supply chain planning demo · workbook-backed static UI</div>
          </div>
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
          <div className="live-dot" />
        </div>
      </header>

      <section className="overview">
        <div className="overview-copy">
          <p className="eyebrow">Operational View</p>
          <h1>Allocation, alerting, and metric review in one planning workspace.</h1>
          <p className="hero-text">
            The frontend is reading the Excel-derived dataset directly. Filters keep allocation rows,
            alert review, and dashboard metrics aligned to the same SKU and site context.
          </p>
          <div className="context-strip">
            <span>View: {filters.view}</span>
            <span>SKU: {filters.sku}</span>
            <span>Site: {filters.site}</span>
          </div>
        </div>

        <div className="hero-stats">
          <StatChip label="Active Alerts" value={alertStats.total} tone="warm" sublabel="Current filter scope" />
          <StatChip label="P1 Critical" value={alertStats.p1} tone="critical" sublabel="Immediate action" />
          <StatChip label="Accepted" value={alertStats.accepted} tone="cool" sublabel="Planner accepted" />
          <StatChip label="Communicated" value={alertStats.communicated} tone="neutral" sublabel="Dummy workflow KPI" />
        </div>
      </section>
    </>
  )
}
