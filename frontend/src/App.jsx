import { useEffect, useMemo, useState } from 'react'
import Header from './components/Header'
import FilterBar from './components/FilterBar'
import AllocationView from './components/AllocationView'
import AlertView from './components/AlertView'
import MetricsView from './components/MetricsView'
import Sidebar from './components/Sidebar'

function StatCard({ label, value, trend, isPositive, iconColor }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: iconColor }}></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className={`stat-trend ${isPositive ? 'positive' : 'negative'}`}>
        {isPositive ? '↗' : '↘'} {trend}
      </div>
    </div>
  )
}

const TABS = [
  { id: 'allocation', label: 'Allocation Table' },
  { id: 'alerts', label: 'Alert Table' },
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
  const [tab, setTab] = useState('dashboard')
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
      <Sidebar tabs={TABS} activeTab={tab} onChange={setTab} />
      
      <div className="main-content-area">
        
        {tab === 'dashboard' && (
          <Header summary={summary} filters={filters} alertStats={alertStats} />
        )}

        <div className="page-content" style={{ paddingTop: '24px' }}>
          <FilterBar
            filters={filters}
            setFilters={setFilters}
            summary={summary}
          />
        </div>
        {tab === 'dashboard' && (
          <div className="dashboard-stats-row">
            <StatCard label="P1 Critical" value={alertStats.p1} trend="Immediate Action" isPositive={false} iconColor="#FFE2E5" />
            <StatCard label="Accepted" value={alertStats.accepted} trend="8% from baseline" isPositive={true} iconColor="#CFF6E9" />
            <StatCard label="Communicated" value={alertStats.communicated} trend="Stable" isPositive={true} iconColor="#E1F1FF" />
          </div>
        )}
        
        <main className="page-content">
          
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

          {tab === 'dashboard' && (
            <MetricsView
              rows={filteredMetricRows}
              stats={alertStats}
              filters={filters}
              loading={loading}
            />
          )}
        </main>
      </div>
    </div>
  )
}
