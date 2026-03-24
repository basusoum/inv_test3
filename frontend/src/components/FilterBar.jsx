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
    <section className="filter-shell">
      <div className="filter-heading">
        <p className="panel-title">Filters</p>
        <p className="panel-subtitle">
          Use the same planning context across all three tabs.
        </p>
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
