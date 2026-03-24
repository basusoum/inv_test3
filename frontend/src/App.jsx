import { useEffect, useMemo, useState } from 'react'
import Header from './components/Header'
import FilterBar from './components/FilterBar'
import TabNav from './components/TabNav'
import AllocationView from './components/AllocationView'
import AlertView from './components/AlertView'
import MetricsView from './components/MetricsView'

const TABS = [
  { id: 'allocation', label: 'Allocation Table' },
  { id: 'alerts', label: 'Alert Table' },
  { id: 'metrics', label: 'Metric Visualization' },
]

const DEFAULT_FILTERS = {
  sku: 'All',
  site: 'All',
  view: 'Network',
}

function matchesFilter(row, filters) {
  const skuValue = row.SKU || row['Material / SKU ID'] || row['SKU']
  const siteValue = row.Site || row.Location || row['Site ID'] || row.Site
  const skuMatch = filters.sku === 'All' || skuValue === filters.sku
  const siteMatch = filters.site === 'All' || siteValue === filters.site
  return skuMatch && siteMatch
}

export default function App() {
  const [tab, setTab] = useState('allocation')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [allocationRows, setAllocationRows] = useState([])
  const [alertRows, setAlertRows] = useState([])
  const [metricRows, setMetricRows] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadData() {
      const [allocation, alerts, metrics, summaryPayload] = await Promise.all([
        fetch('/data/allocation.json').then((res) => res.json()),
        fetch('/data/alerts.json').then((res) => res.json()),
        fetch('/data/metrics.json').then((res) => res.json()),
        fetch('/data/summary.json').then((res) => res.json()),
      ])

      if (!active) return

      setAllocationRows(allocation)
      setAlertRows(alerts)
      setMetricRows(metrics)
      setSummary(summaryPayload)
      setLoading(false)
    }

    loadData().catch(() => setLoading(false))

    return () => {
      active = false
    }
  }, [])

  const filteredAllocationRows = useMemo(
    () => allocationRows.filter((row) => matchesFilter(row, filters)),
    [allocationRows, filters],
  )

  const filteredAlertRows = useMemo(
    () => alertRows.filter((row) => matchesFilter(row, filters)),
    [alertRows, filters],
  )

  const filteredMetricRows = useMemo(
    () => metricRows.filter((row) => matchesFilter(row, filters)),
    [metricRows, filters],
  )

  const alertStats = useMemo(() => {
    const priorities = filteredMetricRows.reduce(
      (acc, row) => {
        const priority = row.Priority || 'None'
        acc.total += priority !== 'None' ? 1 : 0
        acc.p1 += priority === 'P1' ? 1 : 0
        acc.p2 += priority === 'P2' ? 1 : 0
        acc.p3 += priority === 'P3' ? 1 : 0
        return acc
      },
      { total: 0, p1: 0, p2: 0, p3: 0 },
    )

    return {
      ...priorities,
      accepted: Math.floor(priorities.total * 0.68),
      communicated: Math.floor(priorities.total * 0.44),
    }
  }, [filteredMetricRows])

  return (
    <div className="app-shell">
      <div className="page-glow page-glow-a" />
      <div className="page-glow page-glow-b" />
      <Header summary={summary} filters={filters} alertStats={alertStats} />
      <main className="page-content">
        <FilterBar
          filters={filters}
          setFilters={setFilters}
          summary={summary}
        />
        <TabNav tabs={TABS} activeTab={tab} onChange={setTab} />

        {tab === 'allocation' && (
          <AllocationView
            rows={filteredAllocationRows}
            weekColumns={summary?.weekColumns ?? []}
            loading={loading}
          />
        )}

        {tab === 'alerts' && (
          <AlertView
            rows={filteredAlertRows}
            stats={alertStats}
            loading={loading}
          />
        )}

        {tab === 'metrics' && (
          <MetricsView
            rows={filteredMetricRows}
            stats={alertStats}
            filters={filters}
            loading={loading}
          />
        )}
      </main>
    </div>
  )
}
