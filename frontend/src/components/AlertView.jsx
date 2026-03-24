import { useMemo, useState } from 'react'

const ALERT_COLUMNS = [
  'Alert_ID',
  'SKU',
  'Location',
  'Week_No',
  'MST_Category',
  'MSTN_Priority',
  'ESTN_Category',
  'ESTN_Priority',
  'RCA',
]

function AlertCard({ label, value, tone = 'default' }) {
  return (
    <div className={`mini-card mini-card-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function renderAlertCell(column, row) {
  if (column === 'MSTN_Priority' || column === 'ESTN_Priority') {
    const value = row[column]
    if (!value) return '-'
    return <span className={`priority-pill ${value.toLowerCase()}`}>{value}</span>
  }

  if (column === 'MST_Category' || column === 'ESTN_Category') {
    const value = row[column]
    return value ? <span className="category-pill">{value}</span> : '-'
  }

  return row[column] || '-'
}

export default function AlertView({ rows, stats, loading }) {
  const [mode, setMode] = useState('automatic')
  const [message, setMessage] = useState('')

  const selectedSummary = useMemo(() => {
    if (mode === 'automatic') {
      return `Send all ${stats.total} filtered alerts through the communication workflow.`
    }
    return `Send only the filtered alert selection. ${rows.length} alert rows are currently in scope.`
  }, [mode, rows.length, stats.total])

  return (
    <div className="split-layout">
      <section className="panel">
        <div className="section-heading">
          <div>
            <p className="panel-title">Alert Table</p>
            <p className="panel-subtitle">
              Priority-focused review with RCA, alert category, and communication context.
            </p>
          </div>
          <span className="row-count">{loading ? 'Loading...' : `${rows.length} alerts`}</span>
        </div>

        <div className="alert-card-row">
          <AlertCard label="Total Alerts" value={stats.total} tone="warm" />
          <AlertCard label="P1" value={stats.p1} tone="critical" />
          <AlertCard label="P2" value={stats.p2} tone="warn" />
          <AlertCard label="P3" value={stats.p3} tone="safe" />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {ALERT_COLUMNS.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.Alert_ID}-${index}`}>
                  {ALERT_COLUMNS.map((column) => (
                    <td key={column}>{renderAlertCell(column, row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <aside className="panel send-panel">
        <p className="panel-title">Dummy Send Communication</p>
        <p className="panel-subtitle">
          Demo-only workflow to show how alerts could be pushed to Power Automate or email.
        </p>

        <div className="mode-stack">
          <label className={mode === 'automatic' ? 'mode-card active' : 'mode-card'}>
            <input
              type="radio"
              name="send-mode"
              checked={mode === 'automatic'}
              onChange={() => setMode('automatic')}
            />
            <div>
              <strong>Automatic</strong>
              <span>Trigger communication for all filtered alerts.</span>
            </div>
          </label>

          <label className={mode === 'manual' ? 'mode-card active' : 'mode-card'}>
            <input
              type="radio"
              name="send-mode"
              checked={mode === 'manual'}
              onChange={() => setMode('manual')}
            />
            <div>
              <strong>Manual selection</strong>
              <span>Use current filters as the selection criteria for a targeted send.</span>
            </div>
          </label>
        </div>

        <label className="field">
          <span>Communication note</span>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Planner note or escalation message"
            rows={6}
          />
        </label>

        <div className="send-summary">
          <p>{selectedSummary}</p>
          <p>Accepted alerts in current context: {stats.accepted}</p>
          <p>Already communicated: {stats.communicated}</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => window.alert('Demo only: communication trigger is intentionally not connected.')}
        >
          Send Communication
        </button>
      </aside>
    </div>
  )
}
