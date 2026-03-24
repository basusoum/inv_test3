function StatCard({ label, value, caption, tone = 'default' }) {
  return (
    <div className={`summary-card summary-card-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{caption}</small>
    </div>
  )
}

function buildTrendData(rows) {
  const bucket = new Map()

  rows.forEach((row) => {
    const week = row.Week
    if (!bucket.has(week)) {
      bucket.set(week, {
        week,
        forecast: 0,
        endingInventory: 0,
        shortage: 0,
        excess: 0,
      })
    }

    const item = bucket.get(week)
    item.forecast += Number(row['Total Forecast/Order'] || 0)
    item.endingInventory += Number(row['End. Inventory'] || 0)
    item.shortage += Number(row.Shortage || 0)
    item.excess += Number(row.Excess || 0)
  })

  return Array.from(bucket.values()).sort((a, b) => a.week.localeCompare(b.week))
}

function buildPriorityData(stats) {
  return [
    { name: 'P1', value: stats.p1 },
    { name: 'P2', value: stats.p2 },
    { name: 'P3', value: stats.p3 },
  ]
}

function buildLinePoints(data, key, width, height, padding) {
  if (!data.length) return ''

  const values = data.map((item) => Number(item[key] || 0))
  const max = Math.max(...values, 1)
  const stepX = data.length > 1 ? (width - padding * 2) / (data.length - 1) : 0

  return data
    .map((item, index) => {
      const x = padding + stepX * index
      const y = height - padding - (Number(item[key] || 0) / max) * (height - padding * 2)
      return `${x},${y}`
    })
    .join(' ')
}

function TrendChart({ data }) {
  const width = 760
  const height = 260
  const padding = 26
  const forecastPoints = buildLinePoints(data, 'forecast', width, height, padding)
  const inventoryPoints = buildLinePoints(data, 'endingInventory', width, height, padding)

  return (
    <div className="native-chart">
      <svg viewBox={`0 0 ${width} ${height}`} className="line-svg" role="img" aria-label="Forecast and ending inventory trend">
        <rect x="0" y="0" width={width} height={height} rx="20" fill="#fcfbf8" />
        <polyline
          fill="none"
          stroke="#0f766e"
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={forecastPoints}
        />
        <polyline
          fill="none"
          stroke="#c2410c"
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={inventoryPoints}
        />
      </svg>
      <div className="chart-legend">
        <span><i className="legend-swatch legend-forecast" /> Forecast</span>
        <span><i className="legend-swatch legend-inventory" /> Ending Inventory</span>
      </div>
    </div>
  )
}

function PressureChart({ data }) {
  const max = Math.max(
    ...data.flatMap((item) => [Number(item.shortage || 0), Number(item.excess || 0)]),
    1,
  )

  return (
    <div className="stacked-bars">
      {data.map((item) => (
        <div key={item.week} className="bar-row">
          <div className="bar-label">{item.week}</div>
          <div className="bar-track">
            <div
              className="bar-fill shortage-bar"
              style={{ width: `${(Number(item.shortage || 0) / max) * 100}%` }}
              title={`Shortage: ${item.shortage}`}
            />
            <div
              className="bar-fill excess-bar"
              style={{ width: `${(Number(item.excess || 0) / max) * 100}%` }}
              title={`Excess: ${item.excess}`}
            />
          </div>
          <div className="bar-meta">
            <span>S {item.shortage}</span>
            <span>E {item.excess}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function PriorityChart({ data }) {
  const max = Math.max(...data.map((item) => Number(item.value || 0)), 1)

  return (
    <div className="priority-bars">
      {data.map((item) => (
        <div key={item.name} className="priority-row">
          <div className="priority-label">{item.name}</div>
          <div className="priority-track">
            <div
              className="priority-fill"
              style={{ width: `${(Number(item.value || 0) / max) * 100}%` }}
            />
          </div>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  )
}

export default function MetricsView({ rows, stats, filters, loading }) {
  const trendData = buildTrendData(rows)
  const priorityData = buildPriorityData(stats)
  const inventoryRows = rows.filter((row) => row['Site Type'] === 'DC')
  const avgClosingInventory =
    inventoryRows.length > 0
      ? Math.round(
          inventoryRows.reduce((sum, row) => sum + Number(row['End. Inventory'] || 0), 0) /
            inventoryRows.length,
        )
      : 0

  return (
    <section className="metrics-stack">
      <div className="card-grid">
        <StatCard
          label="Total Alerts"
          value={stats.total}
          caption="Filtered alert footprint"
          tone="warm"
        />
        <StatCard
          label="Critical P1"
          value={stats.p1}
          caption="Immediate action required"
          tone="critical"
        />
        <StatCard
          label="Accepted Alerts"
          value={stats.accepted}
          caption="Demo acceptance KPI"
          tone="cool"
        />
        <StatCard
          label="Avg Closing Inventory"
          value={avgClosingInventory}
          caption={`${filters.sku} / ${filters.site}`}
          tone="neutral"
        />
      </div>

      <section className="metrics-banner">
        <div>
          <p className="panel-title">Selected Operating Context</p>
          <p className="panel-subtitle">
            Dashboard metrics are scoped to the exact SKU and site filters shown below.
          </p>
        </div>
        <div className="context-strip metrics-context">
          <span>{filters.view}</span>
          <span>{filters.sku}</span>
          <span>{filters.site}</span>
          <span>{loading ? 'Loading' : `${trendData.length} weeks`}</span>
        </div>
      </section>

      <div className="chart-grid">
        <section className="panel chart-panel">
          <div className="section-heading">
            <div>
              <p className="panel-title">Forecast vs Ending Inventory</p>
              <p className="panel-subtitle">
                Trend line for the currently selected SKU and site context.
              </p>
            </div>
            <span className="row-count">{loading ? 'Loading...' : `${trendData.length} weeks`}</span>
          </div>

          <div className="chart-box">
            <TrendChart data={trendData} />
          </div>
        </section>

        <section className="panel chart-panel">
          <div className="section-heading">
            <div>
              <p className="panel-title">Shortage vs Excess</p>
              <p className="panel-subtitle">
                Weekly pressure view derived from the same projection data.
              </p>
            </div>
          </div>

          <div className="chart-box">
            <PressureChart data={trendData} />
          </div>
        </section>

        <section className="panel chart-panel narrow-panel">
          <div className="section-heading">
            <div>
              <p className="panel-title">Priority Mix</p>
              <p className="panel-subtitle">
                Quick split of active alert severity for the selected filter context.
              </p>
            </div>
          </div>

          <div className="chart-box">
            <PriorityChart data={priorityData} />
          </div>
        </section>
      </div>
    </section>
  )
}
