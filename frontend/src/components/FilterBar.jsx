const SELECTS = [
  { key: 'sku', label: 'Material / SKU' },
  { key: 'site', label: 'Site' },
  { key: 'view', label: 'View' },
]

export default function FilterBar({ filters, setFilters, summary }) {
  const options = {
    sku: ['All', ...(summary?.skuOptions ?? [])],
    site: ['All', ...(summary?.siteOptions ?? [])],
    view: summary?.viewOptions ?? ['Network', 'SKU', 'Site'],
  }

  return (
    <section className="filter-shell" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
      <div className="filter-heading" style={{ marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p className="panel-title">Selected Operating Context</p>
          <p className="panel-subtitle">
            Dashboard metrics are scoped to the exact SKU and site filters shown below.
          </p>
        </div>
        <button 
          className="clear-filters-btn"
          title="Reset to Network Default"
          onClick={() => setFilters({ sku: 'All', site: 'All', view: 'Network' })}
        >
          ⟲ Clear
        </button>
      </div>

      <div className="filter-grid">
        {SELECTS.map((item) => (
          <label key={item.key} className="field">
            <span>{item.label}</span>
            <select
              value={filters[item.key]}
              onChange={(event) =>
                setFilters((current) => ({ ...current, [item.key]: event.target.value }))
              }
            >
              {options[item.key].map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </section>
  )
}
